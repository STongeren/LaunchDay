import Link from "next/link";
import { homeStats, hhmm } from "@/lib/homeStats";
import Certificate from "@/components/Certificate";
import Marquee from "@/components/Marquee";
import Reveal from "@/components/Reveal";

export const dynamic = "force-dynamic";

const STEPS: [string, string, string][] = [
  ["01", "Make a pre-order page", "One sentence, a price, a small deposit. Live in two minutes, with Mollie checkout built in."],
  ["02", "Backers reserve with a deposit", "A real payment from a real bank account. Refundable in one click before shipping."],
  ["03", "Send a signed certificate", "Unique people counted, fake demand flagged, signature checked in the investor's own browser."],
];

export default async function Home() {
  const s = await homeStats();
  const last = s.times.at(-1);
  const dupes = Math.max(0, s.raw - s.unique);

  return (
    <div>
      {/* 1. Hero, centred, with the certificate as the product shot */}
      <section className="pt-10 text-center md:pt-20">
        <p className="label">Verified demand for founders · built on Mollie</p>
        <h1 className="font-display mx-auto mt-6 max-w-5xl text-[12vw] font-semibold leading-[0.95] tracking-[-0.035em] [text-wrap:balance] sm:text-6xl md:text-[68px]">
          Waitlists lie.<br className="sm:hidden" /> Pre-orders don&apos;t.
        </h1>
        <p className="mx-auto mt-6 max-w-xl text-base leading-relaxed text-muted md:text-lg">
          Investors stopped believing waitlist numbers. Proof turns interest into deposits from real, unique people, and signs a certificate they can check.
        </p>
        <div className="mt-8 flex flex-wrap items-center justify-center gap-3">
          <Link href="/how" className="btn-ghost text-sm">How we count</Link>
          <Link href="/new" className="btn text-sm">Create your pre-order page</Link>
        </div>

        <div className="shot relative mx-auto mt-16 max-w-2xl text-left md:mt-20">
          <div className="shot-glow" aria-hidden="true" />
          <div className="shot-card">
            <Certificate title="Launch Day, Paris" subtitle={`${s.teams} teams · signed ${last ? hhmm(last) : "19:35"} UTC`} unique={s.unique} raw={s.raw} outside={`${s.outside}%`} credibility={s.credibility} />
          </div>
          <p className="label mt-8 text-center">
            {s.sample && <>Example certificate until the first backer · </>}
            <Link href="/c/proof" className="underline underline-offset-4 hover:text-ink">See a live pre-order page</Link>
          </p>
        </div>
      </section>

      {/* 2. Logo strip: the teams on Proof */}
      {/* Shown with example names before the first backer, with real names once at least three teams are live, never one name on repeat */}
      {(s.sample || s.teamNames.length >= 3) && (
        <section className="mt-20 md:mt-28" aria-label="Teams on Proof">
          <p className="label text-center">{s.sample ? "Teams at Launch Day will appear here" : "Teams raising on Proof today"}</p>
          <Marquee seconds={38} className="mt-8 fade-x">
            {s.teamNames.map((n) => (
              <span key={n} className="font-display mx-10 text-2xl font-semibold tracking-tight text-ink/70 md:text-3xl">{n}</span>
            ))}
          </Marquee>
        </section>
      )}

      {/* 3. Dark block: demand that keeps moving */}
      <section className="bleed notch mt-10 bg-stage text-white md:mt-14" aria-labelledby="live-h">
        <div className="dots mx-auto max-w-5xl px-5 pb-20 pt-28 md:pb-28 md:pt-36">
          <Reveal className="text-center">
            <p className="label !text-stage-green">Live demand</p>
            <h2 id="live-h" className="font-display mt-4 text-4xl font-semibold tracking-tight md:text-5xl">Demand that keeps moving.</h2>
            <p className="mx-auto mt-4 max-w-xl text-white/60">Every payment is checked, merged and signed while you watch. Nothing on this page comes from a form.</p>
          </Reveal>

          <div className="mt-14 grid gap-4 md:grid-cols-6">
            {/* Live feed */}
            <Reveal className="card md:col-span-6">
              <div className="flex items-center justify-between px-6 pt-5">
                <p className="label !text-white/50">What Proof catches</p>
                <p className="label !text-white/50">{s.sample ? "Example feed" : "Live"}</p>
              </div>
              <Marquee seconds={48} className="mt-4 border-t border-white/10 py-4 fade-x-dark">
                {s.feed.map((f) => (
                  <span key={f.id} className="mx-6 inline-flex items-center gap-3 whitespace-nowrap text-sm">
                    <span className={`inline-block h-1.5 w-1.5 rounded-full ${f.bad ? "bg-stage-red" : "bg-stage-green"}`} aria-hidden="true" />
                    <span className={f.bad ? "text-white/90" : "text-white/70"}>{f.text}</span>
                    <span className="num text-white/35">{f.at}</span>
                  </span>
                ))}
              </Marquee>
            </Reveal>

            {/* Unique vs payments */}
            <Reveal delay={60} className="card p-6 md:col-span-2">
              <p className="label !text-white/50">Unique people vs payments</p>
              <div className="mt-6 flex items-end gap-3">
                <span className="num text-6xl font-semibold leading-none text-stage-green">{s.unique}</span>
                <span className="num pb-1 text-2xl leading-none text-white/35">/ {s.raw}</span>
              </div>
              <div className="mt-6 h-1 w-full bg-white/10"><div className="h-1 bg-stage-green" style={{ width: `${Math.round((s.unique / Math.max(1, s.raw)) * 100)}%` }} /></div>
              <p className="mt-4 text-sm text-white/60">{dupes} duplicate payment{dupes === 1 ? "" : "s"} merged. One person, one vote.</p>
            </Reveal>

            {/* Outside network */}
            <Reveal delay={120} className="card p-6 md:col-span-2">
              <p className="label !text-white/50">Outside the founder&apos;s network</p>
              <p className="num mt-6 text-6xl font-semibold leading-none">{s.outside}%</p>
              <p className="mt-6 text-sm text-white/60">Friends and colleagues are shown separately. Strangers who pay are the number investors ask for.</p>
            </Reveal>

            {/* Signature */}
            <Reveal delay={180} className="card p-6 md:col-span-2">
              <p className="label !text-white/50">Tamper-evident</p>
              <p className="num mt-6 break-all text-[11px] leading-5 text-white/40">9f3a1c7e42b8d0f16e2a9c44b17f0d3e5c8a2e91d04b7f263e9c1a587a2f6d0b</p>
              <p className="label mt-5 !text-stage-green">Signature valid · Ed25519</p>
              <p className="mt-3 text-sm text-white/60">Checked in the investor&apos;s own browser. Change one digit and it fails.</p>
            </Reveal>
          </div>
        </div>
      </section>

      {/* 4. Three steps */}
      <section className="mt-24 md:mt-32" aria-labelledby="how-h">
        <Reveal className="mx-auto max-w-3xl text-center">
          <h2 id="how-h" className="font-display text-4xl font-semibold tracking-tight md:text-5xl">
            An email costs nothing. <span className="text-muted">A bank account doesn&apos;t.</span>
          </h2>
        </Reveal>
        <ol className="mt-14 grid gap-4 md:grid-cols-3">
          {STEPS.map(([n, t, d], i) => (
            <li key={n}>
              <Reveal delay={i * 80} className="h-full border border-line bg-white p-6">
                <span className="num text-sm text-muted">{n}</span>
                <h3 className="mt-6 text-lg font-semibold tracking-tight">{t}</h3>
                <p className="mt-2 text-sm leading-relaxed text-muted">{d}</p>
              </Reveal>
            </li>
          ))}
        </ol>
      </section>

      {/* 5. CTA */}
      <Reveal>
        <section className="mt-24 border-t border-line pt-16 text-center md:mt-32">
          <p className="font-display text-4xl font-semibold tracking-tight md:text-5xl">Show investors who paid,<br />not who clicked.</p>
          <div className="mt-8"><Link href="/new" className="btn text-sm">Create your pre-order page</Link></div>
          <p className="hint mt-3">Free during Launch Day. Mollie test mode.</p>
        </section>
      </Reveal>
    </div>
  );
}
