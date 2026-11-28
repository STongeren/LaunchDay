import { NextResponse } from "next/server";
import { db } from "@/lib/db";
import { mollie, mollieAmount } from "@/lib/mollie";
import { sameToken } from "@/lib/admin";

// One-click refund for a backer. Authorised by the secret token in their confirmation link.
export async function POST(req: Request, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const body = await req.json().catch(() => null);
  const token = typeof body?.token === "string" ? body.token : undefined;
  const b = await db.backer.findUnique({ where: { id }, include: { campaign: { include: { event: true } } } });
  if (!b || !sameToken(token, b.refundToken)) return NextResponse.json({ error: "Not found" }, { status: 404 });
  if (b.campaign.event) {
    return NextResponse.json({ error: "Event refunds must follow the event's cancellation and check-in terms." }, { status: 409 });
  }
  if (!b.molliePaymentId) return NextResponse.json({ error: "Nothing to refund" }, { status: 409 });

  // Claim first so double clicks or parallel requests can't refund twice
  const claimed = await db.backer.updateMany({ where: { id, status: "paid" }, data: { status: "refunding" } });
  if (!claimed.count) return NextResponse.json({ error: "This deposit can't be refunded (already refunded or not paid)" }, { status: 409 });

  try {
    await mollie().paymentRefunds.create({ paymentId: b.molliePaymentId, amount: mollieAmount(b.campaign.depositCents) });
  } catch {
    console.error("Pre-order refund request failed");
    await db.backer.update({ where: { id }, data: { status: "paid" } });
    return NextResponse.json({ error: "Refund failed, try again" }, { status: 502 });
  }
  await db.backer.update({ where: { id }, data: { status: "refunded" } });
  return NextResponse.json({ ok: true });
}
