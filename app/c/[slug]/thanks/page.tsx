import Link from "next/link";
import { notFound } from "next/navigation";
import { db } from "@/lib/db";
import { syncBacker } from "@/lib/sync";
import { baseUrl, eur } from "@/lib/mollie";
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
  const { slug } = await params;
  const { b, t } = await searchParams;
  let backer = b ? await db.backer.findUnique({ where: { id: b }, include: { campaign: true } }) : null;
  if (!backer || backer.campaign.slug !== slug || t !== backer.refundToken) notFound();
  if (backer.molliePaymentId && backer.status === "open") {
    try { await syncBacker(backer.id); } catch (e) { console.error(e); }
    backer = await db.backer.findUnique({ where: { id: backer.id }, include: { campaign: true } });
  }
  const s = backer!.status;
  const c = backer!.campaign;
  const copy = COPY[s] ?? { title: s, body: "" };
  const failed = ["failed", "canceled", "expired"].includes(s);

  return (
    <div className="max-w-lg pt-6">
      <p className="label">{c.title} / by {c.sellerName}</p>
      <h1 className="font-display mt-3 text-5xl leading-none">{copy.title}</h1>
      <p className="mt-4 text-lg">{copy.body}</p>
      <ThanksLive status={s} slug={slug} />

      {s === "paid" && (
        <div className="mt-8 space-y-3">
          <ShareButton url={`${baseUrl()}/c/${slug}?src=friend`} title={c.title} />
          <p className="hint">Every person who backs it makes the proof stronger.</p>
          <div className="pt-6">
            <p className="label mb-2">Changed your mind?</p>
            <RefundButton id={backer!.id} token={backer!.refundToken} amount={eur(c.depositCents)} />
            <p className="hint mt-2">Keep this page: its link is your refund link. This browser also remembers it.</p>
          </div>
        </div>
      )}
      {failed && <Link href={`/c/${slug}`} className="btn mt-8 w-full">Try again</Link>}
      <Link href={`/c/${slug}`} className="mt-8 block text-sm underline">Back to the page</Link>
    </div>
  );
}
