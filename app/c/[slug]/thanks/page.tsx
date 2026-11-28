import { getTranslator } from "@/lib/language-server";
import Link from "next/link";
import { notFound } from "next/navigation";
import { db } from "@/lib/db";
import { syncBacker } from "@/lib/sync";
import { baseUrl } from "@/lib/mollie";
import { sameToken } from "@/lib/admin";
import RefundButton from "@/components/RefundButton";
import ThanksLive, { ShareButton } from "@/components/ThanksLive";

export const dynamic = "force-dynamic";

const COPY: Record<string, { title: string; body: string }> = {
  paid: { title: "You're in.", body: "Your deposit is confirmed and you count as a backer." },
  open: { title: "Confirming your payment...", body: "Your bank is confirming with Mollie. This page updates by itself." },
  failed: { title: "The payment didn't go through.", body: "Nothing was charged." },
  canceled: { title: "You canceled.", body: "Nothing was charged." },
  expired: { title: "The payment expired.", body: "Nothing was charged." },
  refunding: { title: "Refund on its way.", body: "Back on your account in 1–3 working days." },
  refunded: { title: "Refunded.", body: "Back on your account in 1–3 working days. You no longer count as a backer." },
};

export default async function Thanks({ params, searchParams }: { params: Promise<{ slug: string }>; searchParams: Promise<{ b?: string; t?: string }> }) {
  const t = await getTranslator();
  const { slug } = await params;
  const { b, t: refundToken } = await searchParams;
  const details = { campaign: { include: { event: true } }, reservation: { select: { code: true } } } as const;
  if (typeof b !== "string" || typeof refundToken !== "string") notFound();
  let backer = await db.backer.findUnique({ where: { id: b }, include: details });
  if (!backer || backer.campaign.slug !== slug || !sameToken(refundToken, backer.refundToken)) notFound();
  if (backer.molliePaymentId && backer.status === "open") {
    try { await syncBacker(backer.id); } catch (e) { console.error(e); }
    backer = await db.backer.findUnique({ where: { id: backer.id }, include: details });
    if (!backer) notFound();
  }
  const s = backer.status;
  const c = backer.campaign;
  const copy = s === "refunded" && c.event?.refundOnCheckIn && backer.mode !== "mollie-live"
    ? { title: "Test deposit fully refunded", body: "The host checked you in. Your total cost was €0." }
    : s === "refunding" && c.event?.refundOnCheckIn
    ? { title: "Refund requested", body: "Your organizer has checked you in. No real money was charged." }
    : s === "paid" && c.event
    ? { title: "Reservation confirmed.", body: "Your test deposit is confirmed." }
    : COPY[s] ?? { title: s, body: "" };
  const failed = ["failed", "canceled", "expired"].includes(s);

  return (
    <div className="max-w-lg pt-6">
      <p className="label">{c.slug === "proof" ? t(c.title) : c.title}{t(" / by ")}{c.slug === "proof" ? t(c.sellerName) : c.sellerName}</p>
      <h1 className="font-display mt-3 text-5xl leading-none">{t(copy.title)}</h1>
      <p className="mt-4 text-lg">{t(copy.body)}</p>
      <ThanksLive status={s} slug={slug} />

      {s === "paid" && c.event && (
        <div className="mt-8 space-y-3">
          {backer.reservation && <p><span className="block text-muted">{t("Booking code")}</span><strong className="num">{backer.reservation.code}</strong></p>}
          <p className="hint">{t("Keep this link and show your booking code to the host. Contact the host if you need to cancel.")}</p>
        </div>
      )}
      {s === "paid" && !c.event && (
        <div className="mt-8 space-y-3">
          <ShareButton url={`${baseUrl()}/c/${slug}?src=friend`} title={c.slug === "proof" ? t(c.title) : c.title} />
          <p className="hint">{t("Every person who backs it makes the proof stronger.")}</p>
          <div className="pt-6">
            <p className="label mb-2">{t("Changed your mind?")}</p>
            <RefundButton id={backer.id} token={backer.refundToken} amount={t.money(c.depositCents)} />
            <p className="hint mt-2">{t("Keep this page: its link is your refund link. This browser also remembers it.")}</p>
          </div>
        </div>
      )}
      {failed && <Link href={`/c/${slug}`} className="btn mt-8 w-full">{t("Try again")}</Link>}
      <Link href={`/c/${slug}`} className="mt-8 block text-sm underline">{t("Back to the page")}</Link>
    </div>
  );
}
