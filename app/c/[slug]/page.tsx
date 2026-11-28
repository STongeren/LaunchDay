import { getLanguage } from "@/lib/language-server";
import { translator } from "@/lib/language";
import { formatDeliveryDate, formatEventStart } from "@/lib/campaign-schedule";
import { eventTypeLabel } from "@/lib/event-types";
import Link from "next/link";
import { notFound } from "next/navigation";
import QRCode from "qrcode";
import { db } from "@/lib/db";
import { analyse } from "@/lib/signals";
import { baseUrl, hasEventTestPayments, mollieMode } from "@/lib/mollie";
import LiveCounter from "@/components/LiveCounter";
import PledgeForm from "@/components/PledgeForm";
import BackedBanner from "@/components/BackedBanner";
import CampaignBrandingImage from "@/components/CampaignBrandingImage";

export const dynamic = "force-dynamic";

export default async function CampaignPage({ params, searchParams }: { params: Promise<{ slug: string }>; searchParams: Promise<{ src?: string }> }) {
  const language = await getLanguage();
  const t = translator(language);
  const { slug } = await params;
  const { src } = await searchParams;
  const c = await db.campaign.update({
    where: { slug },
    data: { visits: { increment: 1 } },
    include: {
      backers: true,
      snapshots: { orderBy: { createdAt: "desc" }, take: 1 },
      branding: { select: { style: true } },
      event: true,
    },
  }).catch(() => null);
  if (!c) notFound();
  const closed = c.event && c.event.startAt.getTime() <= Date.now();
  const checkInDeposit = c.event?.refundOnCheckIn === true;
  const hackathon = c.event?.eventType === "hackathon";
  const eventTestPayments = hasEventTestPayments();
  const simulation = mollieMode() === "simulation";
  const confirmed = hackathon ? (await db.backer.findMany({
    where: {
      campaignId: c.id, mode: { in: ["simulation", "mollie-test"] }, molliePaymentId: { not: null },
      OR: [
        { status: "paid", reservation: { is: { cancelledAt: null } } },
        { status: { in: ["refunding", "refunded"] }, reservation: { is: { checkedInAt: { not: null }, cancelledAt: null } } },
      ],
    },
    select: { emailKey: true },
    distinct: ["emailKey"],
  })).length : 0;
  const a = analyse(c, c.backers);
  const qr = await QRCode.toDataURL(`${baseUrl()}/c/${c.slug}?src=room`, { margin: 1, width: 240 });
  const cert = c.snapshots[0];

  return (
    <div className="pb-16 md:pb-0">
      <BackedBanner slug={c.slug} />
      <div className="grid gap-10 md:grid-cols-[1.25fr_1fr]">
        <section>
          {c.branding && (
            <div className="mb-6">
              <CampaignBrandingImage src={`/c/${c.slug}/branding`} style={c.branding.style} />
            </div>
          )}
          <p className="label break-words">{c.event ? eventTypeLabel(c.event, t) : <>{t("Pre-order / ")}{a.uniqueBackers} {t(a.uniqueBackers === 1 ? "backer" : "backers")}</>}{t(" / by ")}{c.slug === "proof" ? t(c.sellerName) : c.sellerName}</p>
          <h1 className="font-display mt-3 text-5xl leading-[0.95] md:text-7xl">{c.slug === "proof" ? t(c.title) : c.title}</h1>
          {c.blurb && <p className="mt-4 max-w-lg text-lg">{c.slug === "proof" ? t(c.blurb) : c.blurb}</p>}

          {!c.event && <div className="mt-8 border-t border-ink pt-5">
            {a.uniqueBackers === 0
              ? <p className="font-display text-3xl">{t("Be the first backer.")}</p>
              : null}
            <div className={a.uniqueBackers === 0 ? "mt-4" : ""}>
              <LiveCounter slug={c.slug} initial={{ raw: a.rawPayments, unique: a.uniqueBackers, score: a.score, outsideShare: a.outsideShare }} />
            </div>
          </div>}

          <div className="mt-8 hidden items-center gap-5 md:flex">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={qr} alt={t("QR code to this page")} className="h-32 w-32 border border-line bg-white p-1" />
            <p className="text-sm text-muted">{c.event ? t("Scan to open registration on your phone.") : <>{t("Scan to back this on your phone.")}<br />{t("Counted once per person.")}</>}</p>
          </div>
          {cert && <Link href={`/verify/${cert.id}`} className="label mt-6 inline-block underline">{t("Verified by Proof: see certificate")}</Link>}
        </section>

        <section className="md:pt-8">
          <div className="panel p-5">
            <div className="flex items-baseline justify-between gap-3">
              <span className="num text-4xl font-semibold">{t.money(c.depositCents)}</span>
              <span className="text-right text-sm text-muted">{c.event
                ? t(checkInDeposit ? "Refundable test deposit" : "Test deposit")
                : t("Deducted from the full price of {price}", { price: t.money(c.priceCents) })}</span>
            </div>
            <p className="mt-3 text-sm">{c.event
              ? t(hackathon ? "Free entry. Your full test deposit is returned when the organizer checks you in."
                : checkInDeposit ? "Free event. The host checks you in and your full test deposit is returned. No money moves." : "Test checkout only. No real charge or 1% fee applies.")
              : <>{t("Paid to ")}<b className="font-medium">{c.slug === "proof" ? t(c.sellerName) : c.sellerName}</b>{t(" through Mollie.")}</>}</p>
            <dl className="mt-4 divide-y divide-line border-y border-line text-sm">
              <div className="flex justify-between gap-4 py-2">
                <dt className="text-muted">{t(c.event ? "Event starts" : "Expected delivery")}</dt>
                <dd className="text-right">{c.event
                  ? <><time dateTime={c.event.startAt.toISOString()}>{formatEventStart(c.event.startAt, c.event.timeZone, language)}</time><span className="block text-muted">{c.event.timeZone}</span></>
                  : formatDeliveryDate(c.slug === "proof" ? t(c.deliveryEstimate) : c.deliveryEstimate, language)}</dd>
              </div>
              {c.event ? (
                <div className="flex justify-between gap-4 py-2"><dt className="text-muted">{t("Cancellations")}</dt><dd className="text-right">{t(checkInDeposit ? "Contact the host to cancel. No automatic no-show charges apply." : "Contact the host to cancel. Automatic event refunds and no-show charges are disabled in this test.")}</dd></div>
              ) : <>
                <div className="flex justify-between gap-4 py-2"><dt className="text-muted">{t("Changed your mind?")}</dt><dd className="text-right">{t("Full refund any time before shipping")}</dd></div>
                <div className="flex justify-between gap-4 py-2"><dt className="text-muted">{t("After delivery")}</dt><dd className="text-right">{t("14-day right of withdrawal")}</dd></div>
              </>}
            </dl>
            {hackathon && (
              <div className="mt-5 rounded-lg border border-line bg-tint p-4 text-sm">
                <p className="font-semibold text-brand">{t("Proof never holds your money.")}</p>
                <p className="mt-1 text-muted">{t("For supported cards, Mollie handles the temporary hold with your card issuer.")}</p>
                <p className="mt-1 text-muted">{t(simulation ? "This is a simulation. No money is reserved or charged." : "Mollie test checkout. No money is reserved or charged.")}</p>
              </div>
            )}
            {hackathon && <div className={`mt-5 rounded-lg border p-4 ${confirmed > 0 ? "border-green-line bg-green-soft" : "border-line bg-tint"}`}>
              <p className={`font-semibold ${confirmed > 0 ? "text-green" : "text-brand"}`}>{t(
                confirmed === 0 ? "No confirmed test registrations yet"
                  : confirmed === 1 ? "{count} registration with a confirmed test deposit" : "{count} registrations with confirmed test deposits",
                { count: confirmed },
              )}</p>
              <p className="hint mt-1">{t("Counted once per email address. Participant names stay private.")}</p>
            </div>}
            <div className="mt-5">
              {closed ? <p className="text-sm">{t("Reservations are closed for this event.")}</p>
                : c.event && !eventTestPayments ? <p className="text-sm">{t("Event deposits are only available in test mode.")}</p>
                  : <PledgeForm slug={c.slug} source={src ?? "direct"} deposit={t.money(c.depositCents)} event={Boolean(c.event)} testMode={mollieMode() === "mollie-test"} />}
            </div>
          </div>
          <p className="hint mt-3">{!hackathon && t("Payments by Mollie. Proof never holds your money. ")}<Link href="/how" className="underline">{t("How registration works")}</Link></p>
        </section>
      </div>
    </div>
  );
}
