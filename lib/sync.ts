import { db } from "./db";
import { hmac, normIban, normName } from "./crypto";
import { mollie, mollieAmount, mollieMode } from "./mollie";

type Details = { consumerName?: string; consumerAccount?: string; cardHolder?: string; cardFingerprint?: string };

/** Ask Mollie (or the simulator) for the real status and payer details; never trust the redirect or webhook body. */
export async function syncBacker(backerId: string) {
  const b = await db.backer.findUnique({ where: { id: backerId }, include: { campaign: { select: { depositCents: true } } } });
  if (!b?.molliePaymentId || b.status !== "open") return b;
  if (mollieMode() !== b.mode) return b;

  const p = await mollie().payments.get(b.molliePaymentId);
  const metadata = p.metadata as { backerId?: string; campaignId?: string } | null;
  const expected = mollieAmount(b.campaign.depositCents);
  if (p.id !== b.molliePaymentId || metadata?.backerId !== b.id || metadata.campaignId !== b.campaignId
      || p.mode !== (b.mode === "mollie-live" ? "live" : "test")
      || p.amount.currency !== expected.currency || p.amount.value !== expected.value) return b;

  const d = (p.details ?? {}) as Details;
  const name = d.consumerName ?? d.cardHolder;
  // Real Mollie test mode returns the same canned payer ("T. TEST") for everyone, so there we keep
  // the stand-in the buyer typed. Live mode and the simulator return per-payer data, which wins.
  const trustDetails = p.mode === "live" || b.mode === "simulation";
  const data: Record<string, string | null> = { status: String(p.status) };
  // Never take test-mode details: they are the same canned payer for everyone and would merge all backers into one
  if (trustDetails && name) data.nameKey = hmac(normName(name));
  if (trustDetails && d.consumerAccount) data.accountKey = hmac(normIban(d.consumerAccount));
  if (trustDetails && d.cardFingerprint) data.cardKey = hmac(d.cardFingerprint);

  if (["paid", "failed", "canceled", "expired"].includes(data.status!)) {
    await db.backer.updateMany({ where: { id: b.id, status: "open" }, data });
  }
  return db.backer.findUnique({ where: { id: b.id } });
}
