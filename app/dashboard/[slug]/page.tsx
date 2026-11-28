import { getLanguage } from "@/lib/language-server";
import { translator } from "@/lib/language";
import { formatEventStart } from "@/lib/campaign-schedule";
import Link from "next/link";
import { db } from "@/lib/db";
import { campaignForAdmin } from "@/lib/admin";
import { analyse, FLAG_TEXT, type Flag } from "@/lib/signals";
import { baseUrl, hasEventTestPayments } from "@/lib/mollie";
import { checkIn } from "./check-in";
import { claimEvent } from "./claim";
import { currentOrganizer, organizerAccountsEnabled } from "@/lib/organizer-auth";
import CopyButton from "@/components/CopyButton";
import SnapshotButton from "@/components/SnapshotButton";
import ProofStrip from "@/components/ProofStrip";
import BoardRefresh from "@/components/BoardRefresh";
import InvestorSummary, { SummarySkeleton } from "@/components/InvestorSummary";
import { Suspense } from "react";
import { mollieMode } from "@/lib/mollie";

export const dynamic = "force-dynamic";

const CHANNELS: [string, string][] = [["room", "In the room (QR)"], ["linkedin", "LinkedIn"], ["instagram", "Instagram"], ["email", "Email / DM"]];

function Stat({ value, label, help }: { value: string | number; label: string; help: string }) {
  return (
    <div className="bg-white p-4">
      <div className="num text-4xl font-semibold leading-none">{value}</div>
      <div className="label mt-2">{label}</div>
      <p className="hint">{help}</p>
    </div>
  );
}

export default async function Dashboard({ params, searchParams }: { params: Promise<{ slug: string }>; searchParams: Promise<{ "check-in"?: string }> }) {
  const language = await getLanguage();
  const t = translator(language);
  const { slug } = await params;
  const owner = await campaignForAdmin(slug);
  if (!owner) {
    return (
      <div className="max-w-lg pt-10">
        <p className="label">{t("Founder dashboard")}</p>
        <h1 className="font-display mt-3 text-5xl leading-none">{t("Open your saved dashboard link.")}</h1>
        <p className="mt-4">{t("This dashboard opens with the private link you saved when you published your page. Open that link on this device and you'll land here.")}</p>
        {organizerAccountsEnabled() && <Link href="/organizer" className="mt-4 block underline">{t("Organizer sign-in")}</Link>}
        <Link href={`/c/${slug}`} className="mt-6 inline-block underline">{t("See the public page instead")}</Link>
      </div>
    );
  }
  const c = (await db.campaign.findUnique({ where: { slug }, include: { event: true, backers: true, snapshots: { orderBy: { createdAt: "desc" }, take: 5 } } }))!;
  if (c.event) {
    const canClaim = !c.event.organizerId && organizerAccountsEnabled() && Boolean(await currentOrganizer());
    const showCheckIn = c.event.refundOnCheckIn && hasEventTestPayments();
    const checkInFailed = (await searchParams)["check-in"] === "unavailable";
    const guests = await db.eventReservation.findMany({
      where: { backer: { campaignId: c.id }, OR: [{ backer: { status: "paid" } }, { checkedInAt: { not: null } }] },
      select: { code: true, guestName: true, checkedInAt: true, refundStatus: true, backer: { select: { id: true, mode: true } } },
      orderBy: { guestName: "asc" },
    });
    return (
      <div className="space-y-6 pt-2">
        <p className="label">{t("Event dashboard / private")}</p>
        <h1 className="font-display text-4xl leading-tight">{c.title}</h1>
        {c.event.organizerId && <Link href="/organizer" className="underline">{t("My events")}</Link>}
        {canClaim && <form action={claimEvent.bind(null, slug)}>
          <button className="btn-ghost">{t("Add to my events")}</button>
          <p className="hint mt-2">{t("Once added, this event is managed through your organizer account.")}</p>
        </form>}
        <dl className="panel grid gap-5 p-5 sm:grid-cols-2">
          <div>
            <dt className="label">{t("Event starts")}</dt>
            <dd className="mt-2"><time dateTime={c.event.startAt.toISOString()}>{formatEventStart(c.event.startAt, c.event.timeZone, language)}</time></dd>
            <dd className="hint">{c.event.timeZone}</dd>
          </div>
          <div>
            <dt className="label">{t("Paid reservations")}</dt>
            <dd className="num mt-2 text-2xl">{guests.length}</dd>
          </div>
        </dl>
        <section className="panel p-5">
          <h2 className="font-display text-xl font-semibold">{t("Private guest list")}</h2>
          {checkInFailed && <p role="alert" className="mt-2 text-sm text-red">{t("Check-in was unavailable. Check the current reservation status before trying again.")}</p>}
          {guests.length ? (
            <ul className="mt-3 divide-y divide-line">
              {guests.map((guest) => (
                <li key={guest.code} className="flex flex-wrap items-baseline justify-between gap-x-4 gap-y-1 py-3">
                  <span className="break-all">{guest.guestName}</span>
                  <span className="num text-sm">{guest.code}</span>
                  <span className="text-sm text-muted">{t(guest.checkedInAt ? "Checked in" : "Not checked in")}</span>
                  {guest.refundStatus === "refunded" && <span className="text-sm">{t("Test deposit fully refunded")}</span>}
                  {guest.refundStatus === "requested" && <span className="text-sm">{t("Refund requested")}</span>}
                  {guest.refundStatus === "review" && <span className="text-sm">{t("Refund needs review")}</span>}
                  {showCheckIn && !guest.checkedInAt && guest.backer.mode === mollieMode() && (
                    <form action={checkIn.bind(null, slug, guest.backer.id)}>
                      <button className="btn-ghost" type="submit">{t("Check in and refund test deposit")}</button>
                    </form>
                  )}
                </li>
              ))}
            </ul>
          ) : <p className="hint mt-2">{t("No paid event reservations yet.")}</p>}
        </section>
        <div className="flex flex-wrap gap-2">
          <Link href={`/c/${c.slug}`} className="btn-ghost">{t("Public page")}</Link>
          <CopyButton text={`${baseUrl()}/c/${c.slug}`} />
        </div>
      </div>
    );
  }
  const a = analyse(c, c.backers);
  const flagged = a.groups.filter((g) => g.flags.length);
  const scoreColor = a.score >= 80 ? "text-green" : a.score >= 50 ? "text-amber" : "text-red";
  const link = (s: string) => `${baseUrl()}/c/${c.slug}?src=${s}`;
  const maxSource = Math.max(1, ...Object.values(a.sources));

  return (
    <div className="space-y-12 pt-2">
      <BoardRefresh every={4000} />
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="label">{t("Founder dashboard / private")}</p>
          <h1 className="font-display mt-2 text-5xl leading-none">{slug === "proof" ? t(c.title) : c.title}</h1>
        </div>
        <div className="flex gap-2">
          <Link href={`/c/${c.slug}`} className="btn-ghost">{t("Public page")}</Link>
          <Link href={`/board?focus=${c.slug}`} className="btn">{t("Open Stage view")}</Link>
        </div>
      </div>

      <ProofStrip unique={a.uniqueBackers} />

      <Suspense fallback={<SummarySkeleton />}>
        <InvestorSummary input={{ title: c.title, unique: a.uniqueBackers, raw: a.rawPayments, outsideShare: a.outsideShare, score: a.score, conversion: a.conversion, visits: a.visits, refunds: a.refunds, sources: a.sources, breakdown: a.breakdown, mode: mollieMode() }} />
      </Suspense>

      <section className="grid gap-px border border-line bg-line sm:grid-cols-2 lg:grid-cols-4">
        <Stat value={a.uniqueBackers} label={t("Unique backers")} help="Different people who paid. Repeat payers count once." />
        <Stat value={a.rawPayments} label={t("Payments")} help="Every paid deposit, before merging duplicates." />
        <Stat value={t.percent(a.outsideShare)} label={t("Outside your network")} help={t("Backers not linked to you by domain or connection.")} />
        <Stat value={t.percent(a.conversion)} label={t("Visitors who backed")} help={t("{count} page visits. Above 3% is a strong signal.", { count: a.visits })} />
      </section>

      {a.uniqueBackers === 0 && (
        <section className="border border-ink bg-white p-5">
          <p className="label">{t("Next step")}</p>
          <h2 className="font-display mt-2 text-3xl">{t("Get your first backer.")}</h2>
          <p className="mt-2 text-sm">{t("Put the Stage view on a screen, or send one of the links below to five people who have the problem you solve.")}</p>
        </section>
      )}

      <section className="grid gap-10 md:grid-cols-2">
        <div>
          <h2 className="font-display text-3xl">{t("Credibility ")}<span className={`num ${scoreColor}`}>{a.score}</span><span className="text-muted">/100</span></h2>
          <p className="hint">{t("How much an investor can trust these numbers. It starts at 100 and drops for each kind of doubt.")}</p>
          <ul className="mt-3 divide-y divide-line border-y border-line text-sm">
            {a.breakdown.map((b) => <li key={b.reason} className="flex justify-between gap-4 py-2"><span>{t.reason(b.reason)}</span><span className="num text-red">{b.points}</span></li>)}
            {!a.breakdown.length && <li className="py-2 text-muted">{t("Nothing lowers your score right now.")}</li>}
          </ul>
          <p className="hint mt-3">{t("Committed in counted deposits: ")}{t.money(a.committedCents)}{t(". Refunds: ")}{a.refunds}.</p>

          <h3 className="label mt-8">{t("Where backers came from")}</h3>
          <ul className="mt-2 space-y-2 text-sm">
            {Object.entries(a.sources).sort((x, y) => y[1] - x[1]).map(([s, n]) => (
              <li key={s}>
                <div className="flex justify-between"><span>{t(s)}</span><span className="num">{n}</span></div>
                <div className="mt-1 h-[3px] bg-line"><div className="h-full bg-ink" style={{ width: `${(n / maxSource) * 100}%` }} /></div>
              </li>
            ))}
            {!Object.keys(a.sources).length && <li className="text-muted">{t("No backers yet.")}</li>}
          </ul>
        </div>

        <div>
          <h3 className="label">{t("Share links (each one tracks where backers come from)")}</h3>
          <ul className="mt-2 divide-y divide-line border-y border-line">
            {CHANNELS.map(([s, name]) => (
              <li key={s} className="flex items-center justify-between gap-3 py-2 text-sm">
                <span>{t(name)}</span><CopyButton text={link(s)} />
              </li>
            ))}
          </ul>

          <h3 className="label mt-8">{t("Flags (")}{flagged.length})</h3>
          <p className="hint">{t("Payments that look less than independent. Flagged payments still show here so you can see why.")}</p>
          <ul className="mt-2 space-y-2 text-sm">
            {flagged.map((g) => (
              <li key={g.ids[0]} className="border border-line bg-white p-3">
                <div className="flex items-center justify-between">
                  <span><span className="num">{g.payments}</span>{t(" payment")}{g.payments > 1 ? "s" : ""}{t(" via ")}{t(g.source)}</span>
                  {g.counted ? <span className="label">{t("counted once")}</span> : <span className="label !text-red">{t("not counted")}</span>}
                </div>
                <ul className="mt-1 text-xs text-red">{g.flags.map((f: Flag) => <li key={f}>{t(FLAG_TEXT[f])}</li>)}</ul>
              </li>
            ))}
            {!flagged.length && <li className="text-muted">{t("Nothing suspicious yet.")}</li>}
          </ul>
        </div>
      </section>

      <section className="border-t border-ink pt-6">
        <h2 className="font-display text-3xl">{t("Signed certificate")}</h2>
        <p className="mt-1 max-w-xl text-sm">{t("Freezes the numbers above and signs them. Send the link to an investor: they can check it wasn't edited.")}</p>
        <div className="mt-4"><SnapshotButton slug={c.slug} /></div>
        <ul className="mt-4 space-y-1 text-sm">
          {c.snapshots.map((s) => <li key={s.id}><Link className="underline" href={`/verify/${s.id}`}>{t("Certificate ")}{s.id.slice(-8)}</Link> <span className="text-muted">{s.createdAt.toISOString().slice(0, 16).replace("T", " ")} UTC</span></li>)}
        </ul>
      </section>
    </div>
  );
}
