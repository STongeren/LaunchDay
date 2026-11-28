"use server";

import { campaignForAdmin } from "@/lib/admin";
import { db } from "@/lib/db";
import { hasEventTestPayments, mollie, mollieAmount, mollieMode } from "@/lib/mollie";
import { simId } from "@/lib/simulator";
import { notFound, redirect } from "next/navigation";

export async function checkIn(slug: string, backerId: string) {
  if (!hasEventTestPayments()) notFound();
  const mode = mollieMode();
  const campaign = await campaignForAdmin(slug);
  if (!campaign) notFound();
  const back = `/dashboard/${campaign.slug}`;
  const backer = await db.backer.findFirst({
    where: { id: backerId, campaignId: campaign.id, mode, status: "paid", campaign: { event: { refundOnCheckIn: true } } },
  });
  if (!backer?.molliePaymentId) redirect(`${back}?check-in=unavailable`);
  const paymentId = backer.molliePaymentId;
  const amount = mollieAmount(campaign.depositCents);

  if (mode === "mollie-test") {
    const provider = mollie();
    const payment = await provider.payments.get(paymentId).catch(() => null);
    const metadata = payment?.metadata as { backerId?: string; campaignId?: string } | null;
    if (!payment || payment.id !== paymentId || payment.mode !== "test" || payment.status !== "paid"
        || payment.amount.currency !== amount.currency || payment.amount.value !== amount.value
        || metadata?.backerId !== backerId || metadata.campaignId !== campaign.id) redirect(`${back}?check-in=unavailable`);

    const claimed = await db.$transaction(async (tx) => {
      const now = new Date();
      const claim = await tx.eventReservation.updateMany({
        where: { backerId, checkedInAt: null, cancelledAt: null, refundStatus: null },
        data: { checkedInAt: now, refundStatus: "requested", refundAttemptedAt: now },
      });
      if (!claim.count) return false;
      await tx.backer.update({ where: { id: backerId }, data: { status: "refunding" } });
      return true;
    }).catch(() => false);
    if (!claimed) redirect(`${back}?check-in=unavailable`);

    // An ambiguous provider response needs review. The reservation is already claimed.
    const refund = await provider.paymentRefunds.create({ paymentId, amount }).catch(() => null);
    const status = refund?.status === "refunded" ? "refunded"
      : refund && !["failed", "canceled"].includes(refund.status) ? "requested" : "review";
    await db.$transaction([
      db.eventReservation.update({ where: { backerId }, data: { refundId: refund?.id, refundStatus: status } }),
      db.backer.update({ where: { id: backerId }, data: { status: status === "refunded" ? "refunded" : "refunding" } }),
    ]);
    redirect(back);
  }

  const payment = await db.simPayment.findUnique({
    where: { id: paymentId },
    include: { refunds: { select: { id: true }, take: 1 } },
  });
  const valid = payment && payment.status === "paid" && !payment.refunds.length
    && payment.amountValue === amount.value && payment.currency === amount.currency;
  if (!valid || !payment) redirect(`${back}?check-in=unavailable`);

  const completed = await db.$transaction(async (tx) => {
    const now = new Date();
    const refundId = simId("re");
    const claim = await tx.eventReservation.updateMany({
      where: { backerId, checkedInAt: null, cancelledAt: null, refundStatus: null },
      data: { checkedInAt: now, refundId, refundStatus: "refunded", refundAttemptedAt: now },
    });
    if (!claim.count) return false;
    await tx.simRefund.create({
      data: { id: refundId, paymentId: payment.id, amountValue: amount.value, currency: amount.currency, status: "refunded" },
    });
    await tx.backer.update({ where: { id: backerId }, data: { status: "refunded" } });
    return true;
  }).catch(() => false);
  redirect(completed ? back : `${back}?check-in=unavailable`);
}
