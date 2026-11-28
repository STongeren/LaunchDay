import Link from "next/link";
import { notFound } from "next/navigation";
import QRCode from "qrcode";
import { db } from "@/lib/db";
import { analyse } from "@/lib/signals";
import { baseUrl, eur, mollieMode } from "@/lib/mollie";
import LiveCounter from "@/components/LiveCounter";
import PledgeForm from "@/components/PledgeForm";
import BackedBanner from "@/components/BackedBanner";

export const dynamic = "force-dynamic";

export default async function CampaignPage({ params, searchParams }: { params: Promise<{ slug: string }>; searchParams: Promise<{ src?: string }> }) {
  const { slug } = await params;
  const { src } = await searchParams;
  const c = await db.campaign.update({ where: { slug }, data: { visits: { increment: 1 } }, include: { backers: true, snapshots: { orderBy: { createdAt: "desc" }, take: 1 } } }).catch(() => null);
  if (!c) notFound();
  const a = analyse(c, c.backers);
  const qr = await QRCode.toDataURL(`${baseUrl()}/c/${c.slug}?src=room`, { margin: 1, width: 240 });
  const cert = c.snapshots[0];

  return (
    <div className="pb-16 md:pb-0">
      <BackedBanner slug={c.slug} />
      <div className="grid gap-10 md:grid-cols-[1.25fr_1fr]">
        <section>
          <p className="label">Pre-order / {a.uniqueBackers} {a.uniqueBackers === 1 ? "backer" : "backers"} / by {c.sellerName}</p>
          <h1 className="font-display mt-3 text-5xl leading-[0.95] md:text-7xl">{c.title}</h1>
          {c.blurb && <p className="mt-4 max-w-lg text-lg">{c.blurb}</p>}

          <div className="mt-8 border-t border-ink pt-5">
            {a.uniqueBackers === 0
              ? <p className="font-display text-3xl">Be the first backer.</p>
              : null}
            <div className={a.uniqueBackers === 0 ? "mt-4" : ""}>
              <LiveCounter slug={c.slug} initial={{ raw: a.rawPayments, unique: a.uniqueBackers, score: a.score, outsideShare: a.outsideShare }} />
            </div>
          </div>

          <div className="mt-8 hidden items-center gap-5 md:flex">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={qr} alt="QR code to this page" className="h-32 w-32 border border-line bg-white p-1" />
            <p className="text-sm text-muted">Scan to back this on your phone.<br />Counted once per person.</p>
          </div>
          {cert && <Link href={`/verify/${cert.id}`} className="label mt-6 inline-block underline">Verified by Proof: see certificate</Link>}
        </section>

        <section className="md:pt-8">
          <div className="border border-ink bg-white p-5">
            <div className="flex items-baseline justify-between gap-3">
              <span className="num text-4xl font-semibold">{eur(c.depositCents)}</span>
              <span className="text-right text-sm text-muted">deposit, counts toward<br />the full price of {eur(c.priceCents)}</span>
            </div>
            <p className="mt-3 text-sm">Paid to <b className="font-medium">{c.sellerName}</b> through Mollie.</p>
            <dl className="mt-4 divide-y divide-line border-y border-line text-sm">
              <div className="flex justify-between py-2"><dt className="text-muted">Expected delivery</dt><dd>{c.deliveryEstimate} (estimate)</dd></div>
              <div className="flex justify-between gap-4 py-2"><dt className="text-muted">Changed your mind?</dt><dd className="text-right">Full refund any time before shipping</dd></div>
              <div className="flex justify-between gap-4 py-2"><dt className="text-muted">After delivery</dt><dd className="text-right">14-day right of withdrawal</dd></div>
            </dl>
            <div className="mt-5"><PledgeForm slug={c.slug} source={src ?? "direct"} deposit={eur(c.depositCents)} testMode={mollieMode() === "mollie-test"} /></div>
          </div>
          <p className="hint mt-3">Payments by Mollie. Proof never holds your money. <Link href="/how" className="underline">How we count</Link></p>
        </section>
      </div>
    </div>
  );
}
