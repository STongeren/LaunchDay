import { NextResponse } from "next/server";
import { db } from "@/lib/db";
import { mollie, mollieAmount } from "@/lib/mollie";

// One-click refund for a backer. Authorised by the secret token in their confirmation link.
export async function POST(req: Request, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const { token } = await req.json().catch(() => ({}));
  const b = await db.backer.findUnique({ where: { id }, include: { campaign: true } });
  if (!b || typeof token !== "string" || token !== b.refundToken) return NextResponse.json({ error: "Not found" }, { status: 404 });
  if (!b.molliePaymentId) return NextResponse.json({ error: "Nothing to refund" }, { status: 409 });

  // Claim first so double clicks or parallel requests can't refund twice
  const claimed = await db.backer.updateMany({ where: { id, status: "paid" }, data: { status: "refunding" } });
  if (!claimed.count) return NextResponse.json({ error: "This deposit can't be refunded (already refunded or not paid)" }, { status: 409 });

  try {
    await mollie().paymentRefunds.create({ paymentId: b.molliePaymentId, amount: mollieAmount(b.campaign.depositCents) });
  } catch (e) {
    console.error("refund failed", e);
    await db.backer.update({ where: { id }, data: { status: "paid" } });
    return NextResponse.json({ error: "Refund failed, try again" }, { status: 502 });
  }
  await db.backer.update({ where: { id }, data: { status: "refunded" } });
  return NextResponse.json({ ok: true });
}
