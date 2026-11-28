import Link from "next/link";
import { db } from "@/lib/db";
import { campaignForAdmin } from "@/lib/admin";
import { analyse, FLAG_TEXT, type Flag } from "@/lib/signals";
import { baseUrl, eur } from "@/lib/mollie";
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

export default async function Dashboard({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const owner = await campaignForAdmin(slug);
  if (!owner) {
    return (
      <div className="max-w-lg pt-10">
        <p className="label">Founder dashboard</p>
        <h1 className="font-display mt-3 text-5xl leading-none">Open your saved dashboard link.</h1>
        <p className="mt-4">This dashboard opens with the private link you saved when you published your page. Open that link on this device and you&apos;ll land here.</p>
        <Link href={`/c/${slug}`} className="mt-6 inline-block underline">See the public page instead</Link>
      </div>
    );
  }
  const c = (await db.campaign.findUnique({ where: { slug }, include: { backers: true, snapshots: { orderBy: { createdAt: "desc" }, take: 5 } } }))!;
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
          <p className="label">Founder dashboard / private</p>
          <h1 className="font-display mt-2 text-5xl leading-none">{c.title}</h1>
        </div>
        <div className="flex gap-2">
          <Link href={`/c/${c.slug}`} className="btn-ghost">Public page</Link>
          <Link href={`/board?focus=${c.slug}`} className="btn">Open Stage view</Link>
        </div>
      </div>

      <ProofStrip unique={a.uniqueBackers} />

      <Suspense fallback={<SummarySkeleton />}>
        <InvestorSummary input={{ title: c.title, unique: a.uniqueBackers, raw: a.rawPayments, outsideShare: a.outsideShare, score: a.score, conversion: a.conversion, visits: a.visits, refunds: a.refunds, sources: a.sources, breakdown: a.breakdown, mode: mollieMode() }} />
      </Suspense>

      <section className="grid gap-px border border-line bg-line sm:grid-cols-2 lg:grid-cols-4">
        <Stat value={a.uniqueBackers} label="Unique backers" help="Different people who paid. Repeat payers count once." />
        <Stat value={a.rawPayments} label="Payments" help="Every paid deposit, before merging duplicates." />
        <Stat value={`${a.outsideShare}%`} label="Outside your network" help="Backers not linked to you by domain or connection." />
        <Stat value={`${a.conversion}%`} label="Visitors who backed" help={`${a.visits} page visits. Above 3% is a strong signal.`} />
      </section>

      {a.uniqueBackers === 0 && (
        <section className="border border-ink bg-white p-5">
          <p className="label">Next step</p>
          <h2 className="font-display mt-2 text-3xl">Get your first backer.</h2>
          <p className="mt-2 text-sm">Put the Stage view on a screen, or send one of the links below to five people who have the problem you solve.</p>
        </section>
      )}

      <section className="grid gap-10 md:grid-cols-2">
        <div>
          <h2 className="font-display text-3xl">Credibility <span className={`num ${scoreColor}`}>{a.score}</span><span className="text-muted">/100</span></h2>
          <p className="hint">How much an investor can trust these numbers. It starts at 100 and drops for each kind of doubt.</p>
          <ul className="mt-3 divide-y divide-line border-y border-line text-sm">
            {a.breakdown.map((b) => <li key={b.reason} className="flex justify-between gap-4 py-2"><span>{b.reason}</span><span className="num text-red">{b.points}</span></li>)}
            {!a.breakdown.length && <li className="py-2 text-muted">Nothing lowers your score right now.</li>}
          </ul>
          <p className="hint mt-3">Committed in counted deposits: {eur(a.committedCents)}. Refunds: {a.refunds}.</p>

          <h3 className="label mt-8">Where backers came from</h3>
          <ul className="mt-2 space-y-2 text-sm">
            {Object.entries(a.sources).sort((x, y) => y[1] - x[1]).map(([s, n]) => (
              <li key={s}>
                <div className="flex justify-between"><span>{s}</span><span className="num">{n}</span></div>
                <div className="mt-1 h-[3px] bg-line"><div className="h-full bg-ink" style={{ width: `${(n / maxSource) * 100}%` }} /></div>
              </li>
            ))}
            {!Object.keys(a.sources).length && <li className="text-muted">No backers yet.</li>}
          </ul>
        </div>

        <div>
          <h3 className="label">Share links (each one tracks where backers come from)</h3>
          <ul className="mt-2 divide-y divide-line border-y border-line">
            {CHANNELS.map(([s, name]) => (
              <li key={s} className="flex items-center justify-between gap-3 py-2 text-sm">
                <span>{name}</span><CopyButton text={link(s)} />
              </li>
            ))}
          </ul>

          <h3 className="label mt-8">Flags ({flagged.length})</h3>
          <p className="hint">Payments that look less than independent. Flagged payments still show here so you can see why.</p>
          <ul className="mt-2 space-y-2 text-sm">
            {flagged.map((g) => (
              <li key={g.ids[0]} className="border border-line bg-white p-3">
                <div className="flex items-center justify-between">
                  <span><span className="num">{g.payments}</span> payment{g.payments > 1 ? "s" : ""} via {g.source}</span>
                  {g.counted ? <span className="label">counted once</span> : <span className="label !text-red">not counted</span>}
                </div>
                <ul className="mt-1 text-xs text-red">{g.flags.map((f: Flag) => <li key={f}>{FLAG_TEXT[f]}</li>)}</ul>
              </li>
            ))}
            {!flagged.length && <li className="text-muted">Nothing suspicious yet.</li>}
          </ul>
        </div>
      </section>

      <section className="border-t border-ink pt-6">
        <h2 className="font-display text-3xl">Signed certificate</h2>
        <p className="mt-1 max-w-xl text-sm">Freezes the numbers above and signs them. Send the link to an investor: they can check it wasn&apos;t edited.</p>
        <div className="mt-4"><SnapshotButton slug={c.slug} /></div>
        <ul className="mt-4 space-y-1 text-sm">
          {c.snapshots.map((s) => <li key={s.id}><Link className="underline" href={`/verify/${s.id}`}>Certificate {s.id.slice(-8)}</Link> <span className="text-muted">{s.createdAt.toISOString().slice(0, 16).replace("T", " ")} UTC</span></li>)}
        </ul>
      </section>
    </div>
  );
}
