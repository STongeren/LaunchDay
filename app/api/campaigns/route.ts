import { NextResponse } from "next/server";
import { randomBytes } from "crypto";
import { db } from "@/lib/db";
import { hmac, normIban, normName } from "@/lib/crypto";
import { adminCookie, cookieOptions } from "@/lib/admin";
import { baseUrl } from "@/lib/mollie";

const slugify = (s: string) => s.toLowerCase().normalize("NFD").replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "").slice(0, 40) || "campaign";
const RESERVED = new Set(["proof", "new", "board", "how", "admin", "api"]);

export async function POST(req: Request) {
  const b = await req.json().catch(() => null);
  if (!b) return NextResponse.json({ error: "Bad request" }, { status: 400 });

  const title = String(b.title ?? "").trim().slice(0, 80);
  const blurb = String(b.blurb ?? "").trim().slice(0, 400);
  const sellerName = String(b.sellerName ?? "").trim().slice(0, 80);
  const price = Math.round(Number(String(b.price).replace(",", ".")) * 100);
  const deposit = Math.round(Number(String(b.deposit).replace(",", ".")) * 100);
  const deliveryEstimate = String(b.deliveryEstimate ?? "").trim().slice(0, 40);
  const founderEmail = String(b.founderEmail ?? "").trim().toLowerCase();
  const founderIban = String(b.founderIban ?? "").trim();

  const errors: Record<string, string> = {};
  if (!title) errors.title = "Give your product a name";
  if (!sellerName) errors.sellerName = "Your name is shown to backers";
  if (!deliveryEstimate) errors.deliveryEstimate = "Give an honest estimate, like 'March 2027'";
  if (!Number.isInteger(price) || price < 100 || price > 1_000_000) errors.price = "Price between €1 and €10,000";
  if (!Number.isInteger(deposit) || deposit < 100) errors.deposit = "Deposit of at least €1";
  else if (Number.isInteger(price) && deposit > price) errors.deposit = "Deposit can't be more than the price";
  if (Object.keys(errors).length) return NextResponse.json({ error: "Check the highlighted fields", errors }, { status: 400 });

  let slug = slugify(title);
  if (RESERVED.has(slug)) slug = `${slug}-${randomBytes(2).toString("hex")}`; // /c/proof is seeded, never claimable
  if (await db.campaign.findUnique({ where: { slug } })) slug = `${slug}-${randomBytes(2).toString("hex")}`;

  const c = await db.campaign.create({
    data: {
      slug, title, blurb, sellerName, priceCents: price, depositCents: deposit, deliveryEstimate,
      founderNameKey: hmac(normName(sellerName)),
      founderAccountKey: founderIban ? hmac(normIban(founderIban)) : null,
      founderEmailDomain: founderEmail.includes("@") ? founderEmail.split("@")[1] : null,
      adminToken: randomBytes(18).toString("base64url"),
      onBoard: b.onBoard !== false,
    },
  });
  const res = NextResponse.json({ slug: c.slug, dashboardLink: `${baseUrl()}/dashboard/${c.slug}/open?key=${c.adminToken}` });
  res.cookies.set(adminCookie(c.slug), c.adminToken, cookieOptions);
  return res;
}
