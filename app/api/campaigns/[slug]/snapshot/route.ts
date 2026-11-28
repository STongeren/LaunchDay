import { NextResponse } from "next/server";
import { db } from "@/lib/db";
import { analyse } from "@/lib/signals";
import { canonical, keyId, sha256, signHash } from "@/lib/crypto";
import { campaignForAdmin } from "@/lib/admin";

// Only the founder (dashboard cookie) can freeze and sign the current numbers
export async function POST(_req: Request, { params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const owner = await campaignForAdmin(slug);
  if (!owner) return NextResponse.json({ error: "Open your dashboard link first" }, { status: 404 });
  const c = await db.campaign.findUnique({ where: { slug }, include: { backers: true, event: true } });
  if (!c) return NextResponse.json({ error: "Not found" }, { status: 404 });
  if (c.event) return NextResponse.json({ error: "Investor certificates are for startup pre-orders." }, { status: 409 });

  const a = analyse(c, c.backers);
  const modes = [...new Set(c.backers.filter((b) => b.status === "paid").map((b) => b.mode))];
  // De-identified: no emails, names or accounts, only counts and timing
  const payload = canonical({
    campaign: { slug: c.slug, title: c.title, seller: c.sellerName, depositEUR: c.depositCents / 100, priceEUR: c.priceCents / 100 },
    generatedAt: new Date().toISOString(),
    keyId: keyId(),
    dataSource: modes.length ? modes : ["none"],
    rawPayments: a.rawPayments,
    uniqueBackers: a.uniqueBackers,
    outsideNetworkShare: a.outsideShare,
    visitToBackerConversion: a.conversion,
    sources: a.sources,
    credibilityScore: a.score,
    scoreBreakdown: a.breakdown,
    refunds: a.refunds,
    flags: a.groups.flatMap((g) => g.flags).reduce<Record<string, number>>((m, f) => ((m[f] = (m[f] ?? 0) + 1), m), {}),
    timeline: a.groups.filter((g) => g.counted).map((g) => g.firstAt.toISOString()).sort(),
    method: "Unique = payments merged when they share email, bank account, card or payer name. Founder self-payments and throwaway emails are not counted.",
  });
  const hash = sha256(payload);
  const s = await db.snapshot.create({ data: { campaignId: c.id, payload, hash, signature: signHash(hash) } });
  return NextResponse.json({ id: s.id });
}
