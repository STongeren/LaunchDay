"use server";

import { campaignForAdmin } from "@/lib/admin";
import { db } from "@/lib/db";
import { isSimulator, mollieAmount } from "@/lib/mollie";
import { simId } from "@/lib/simulator";
import { notFound, redirect } from "next/navigation";

export async function checkIn(slug: string, backerId: string) {
  if (!isSimulator()) notFound();
  const campaign = await campaignForAdmin(slug);
  if (!campaign) notFound();
  const backer = await db.backer.findFirst({
    where: { id: backerId, campaignId: campaign.id, mode: "simulation", status: "paid", campaign: { event: { refundOnCheckIn: true } } },
  });
  const payment = backer?.molliePaymentId && await db.simPayment.findUnique({
    where: { id: backer.molliePaymentId },
    include: { refunds: { select: { id: true }, take: 1 } },
  });
  const amount = mollieAmount(campaign.depositCents);
  const valid = payment && payment.status === "paid" && !payment.refunds.length
    && payment.amountValue === amount.value && payment.currency === amount.currency;
  const back = `/dashboard/${campaign.slug}`;
  if (!backer || !valid || !payment) redirect(`${back}?check-in=unavailable`);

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
