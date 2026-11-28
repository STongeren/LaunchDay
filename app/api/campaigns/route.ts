import { NextResponse } from "next/server";
import { randomBytes } from "crypto";
import sharp from "sharp";
import { db } from "@/lib/db";
import { MAX_BRANDING_BYTES } from "@/lib/campaign-branding";
import { eventStart } from "@/lib/campaign-schedule";
import { hmac, normName } from "@/lib/crypto";
import { adminCookie, cookieOptions } from "@/lib/admin";
import { currentOrganizer } from "@/lib/organizer-auth";
import { baseUrl } from "@/lib/mollie";

const slugify = (s: string) => s.toLowerCase().normalize("NFD").replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "").slice(0, 40) || "campaign";
const RESERVED = new Set(["proof", "new", "board", "how", "admin", "api"]);
const MAX_BODY_BYTES = Math.ceil(MAX_BRANDING_BYTES / 3) * 4 + 16 * 1024;
const BRANDING_ERROR = "Choose a valid PNG, JPG, or WebP image up to 1 MB.";

function cents(value: unknown) {
  const amount = String(value ?? "").trim();
  return /^\d+(?:[.,]\d{1,2})?$/.test(amount) ? Math.round(Number(amount.replace(",", ".")) * 100) : NaN;
}

async function readBody(req: Request) {
  const reader = req.body?.getReader();
  if (!reader) return null;
  const chunks: Uint8Array[] = [];
  let size = 0;
  while (true) {
    const { value, done } = await reader.read();
    if (done) break;
    size += value.byteLength;
    if (size > MAX_BODY_BYTES) {
      await reader.cancel().catch(() => {});
      return null;
    }
    chunks.push(value);
  }
  return JSON.parse(Buffer.concat(chunks, size).toString("utf8"));
}

async function prepareBranding(value: unknown, style: unknown) {
  if (typeof value !== "string" || (style !== "logo" && style !== "banner")) return null;
  const match = /^data:image\/(png|jpeg|webp);base64,([A-Za-z0-9+/]+={0,2})$/.exec(value);
  if (!match) return null;

  const bytes = Buffer.from(match[2], "base64");
  if (bytes.length > MAX_BRANDING_BYTES) return null;
  const format = match[1];
  const validHeader = format === "png"
    ? bytes.subarray(0, 8).equals(Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]))
    : format === "jpeg"
      ? bytes[0] === 255 && bytes[1] === 216 && bytes[2] === 255
      : bytes.toString("ascii", 0, 4) === "RIFF" && bytes.toString("ascii", 8, 12) === "WEBP";
  if (!validHeader) return null;

  try {
    const image = await sharp(bytes, { limitInputPixels: 16_000_000 })
      .autoOrient()
      .resize({ width: 1200, height: 600, fit: "inside", withoutEnlargement: true })
      .webp({ quality: 85 })
      .toBuffer();
    return { style, image: new Uint8Array(image) };
  } catch {
    return null;
  }
}

export async function POST(req: Request) {
  const b = await readBody(req).catch(() => null);
  if (!b || typeof b !== "object" || Array.isArray(b)) return NextResponse.json({ error: "Bad request" }, { status: 400 });
  if (b.kind !== "event" || b.eventType !== "hackathon") {
    return NextResponse.json({ error: "Proof only creates hackathon registrations." }, { status: 400 });
  }

  const title = String(b.title ?? "").trim().slice(0, 80);
  const blurb = String(b.blurb ?? "").trim().slice(0, 400);
  const sellerName = String(b.sellerName ?? "").trim().slice(0, 80);
  const deposit = cents(b.deposit);
  const startAt = eventStart(b.eventDate, b.eventTime, b.timeZone);

  const errors: Record<string, string> = {};
  if (!title) errors.title = "Enter a hackathon name.";
  if (!sellerName) errors.sellerName = "Enter the public organizer name.";
  if (!startAt || startAt.getTime() <= Date.now()) errors.eventDate = "Choose a future date and a valid local time for your event.";
  if (!Number.isInteger(deposit) || deposit < 100 || deposit > 500) errors.deposit = "Choose a deposit between €1 and €5.";
  if (!startAt || Object.keys(errors).length) return NextResponse.json({ error: "Check the highlighted fields", errors }, { status: 400 });

  const branding = b.brandingImage == null ? null : await prepareBranding(b.brandingImage, b.brandingStyle);
  if (b.brandingImage != null && !branding) {
    return NextResponse.json({ error: "Check the highlighted fields", errors: { branding: BRANDING_ERROR } }, { status: 400 });
  }

  let slug = slugify(title);
  if (RESERVED.has(slug)) slug = `${slug}-${randomBytes(2).toString("hex")}`; // /c/proof is seeded, never claimable
  if (await db.campaign.findUnique({ where: { slug } })) slug = `${slug}-${randomBytes(2).toString("hex")}`;

  const organizer = await currentOrganizer();
  const c = await db.campaign.create({
    data: {
      slug, title, blurb, sellerName, priceCents: 0, depositCents: deposit, deliveryEstimate: b.eventDate,
      founderNameKey: hmac(normName(sellerName)),
      adminToken: randomBytes(18).toString("base64url"),
      onBoard: false,
      event: { create: {
        startAt, timeZone: b.timeZone, eventType: "hackathon",
        refundOnCheckIn: true,
        organizerId: organizer?.id,
      } },
      ...(branding && { branding: { create: branding } }),
    },
  });
  if (organizer) return NextResponse.json({ slug: c.slug, organizerOwned: true });
  const res = NextResponse.json({ slug: c.slug, dashboardLink: `${baseUrl()}/dashboard/${c.slug}/open?key=${c.adminToken}` });
  res.cookies.set(adminCookie(c.slug), c.adminToken, cookieOptions);
  return res;
}
