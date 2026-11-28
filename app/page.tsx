import Link from "next/link";
import { getTranslator } from "@/lib/language-server";
import HackathonReceipt, { exampleAttendance } from "@/components/HackathonReceipt";
import Marquee from "@/components/Marquee";
import ReceiptPrinter from "@/components/ReceiptPrinter";
import Reveal from "@/components/Reveal";

const steps = [
  ["Open registrations", "Publish your hackathon, set a small refundable deposit, and share one registration link."],
  ["See who confirmed", "Participants can see how many registrations are backed by a confirmed deposit. Organizers get a private guest list."],
  ["Check people in", "Find participants by their booking code. In the current demo, check-in returns the full test deposit."],
];
const exampleHackathons = ["Launch Day Paris", "Campus Build Weekend", "City Code Sprint", "Weekend of AI"];
const exampleActivity = ["Test deposit confirmed", "Duplicate registration counted once", "A participant checked in", "Test deposit fully refunded"];
const metricDetails = [
  "One confirmed registration per email address.",
  "Organizers mark arrivals in their private guest list.",
  "Check-in returns the full test deposit.",
];

export default async function Home() {
  const t = await getTranslator();
  return (
    <div>
      <section className="pt-10 text-center md:pt-20">
        <p className="label !text-brand">{t("Hackathon registrations · Built on Mollie")}</p>
        <h1 className="font-display mx-auto mt-6 max-w-4xl text-[12vw] font-semibold leading-[0.95] tracking-[-0.035em] [text-wrap:balance] sm:text-6xl md:text-[68px]">{t("What if you could trust the number of signups?")}</h1>
        <p className="mx-auto mt-6 max-w-xl text-base leading-relaxed text-muted md:text-lg">{t("See who has confirmed a place at your hackathon, plan for the right number of people, and check them in at the door.")}</p>
        <div className="mt-8 flex flex-wrap items-center justify-center gap-3">
          <Link href="/new" className="btn text-sm">{t("Create a hackathon")}</Link>
          <Link href="/how" className="btn-ghost text-sm">{t("How registration works")}</Link>
        </div>
        <div className="mx-auto mt-16 max-w-lg md:mt-20">
          <ReceiptPrinter><HackathonReceipt /></ReceiptPrinter>
          <a href="#attendance-preview" className="mt-7 inline-block text-sm font-medium text-brand underline underline-offset-4">{t("See the attendance preview")}</a>
        </div>
      </section>

      <section className="mt-16 md:mt-24" aria-labelledby="examples-h">
        <h2 id="examples-h" className="label text-center">{t("Example hackathons")}</h2>
        <Marquee seconds={38} className="mt-6 fade-x">
          {exampleHackathons.map((name) => (
            <span key={name} className="font-display mx-8 text-2xl font-semibold text-ink/75 md:mx-12 md:text-3xl">{name}</span>
          ))}
        </Marquee>
      </section>

      <section className="mx-auto mt-16 max-w-3xl rounded-2xl border border-line bg-tint px-6 py-10 text-center sm:px-10 md:mt-24" aria-labelledby="planning-h">
        <h2 id="planning-h" className="font-display text-3xl font-semibold tracking-tight md:text-4xl">{t("How many people should you plan for?")}</h2>
        <p className="mx-auto mt-4 max-w-xl leading-relaxed text-muted">{t("Ordering food, setting out chairs, or choosing a venue? Proof shows how many people have confirmed with a refundable deposit, so you can plan your hackathon with a clearer headcount.")}</p>
      </section>

      <section id="attendance-preview" className="bleed notch mt-20 scroll-mt-6 bg-stage text-white md:mt-28" aria-labelledby="attendance-h">
        <div className="dots mx-auto max-w-5xl px-5 pb-20 pt-24 md:pb-28 md:pt-32">
          <Reveal className="text-center">
            <h2 id="attendance-h" className="font-display text-4xl font-semibold tracking-tight md:text-5xl">{t("See how attendance adds up")}</h2>
            <p className="mx-auto mt-4 max-w-xl text-white/70">{t("Follow the example from confirmed registrations to arrivals and returned test deposits.")}</p>
          </Reveal>
          <Reveal className="card mt-10">
            <h3 className="label px-5 py-4 !text-white/70">{t("Example feed")}</h3>
            <Marquee seconds={42} className="border-t border-white/10 py-4 fade-x-dark">
              {exampleActivity.map((item) => (
                <span key={item} className="mx-6 inline-flex items-center gap-3 text-sm text-white/90">
                  <span className="size-1.5 rounded-full bg-stage-green" aria-hidden="true" />
                  {t(item)}
                </span>
              ))}
            </Marquee>
          </Reveal>
          <dl className="mt-4 grid gap-4 md:grid-cols-3">
            {exampleAttendance.map(([label, value], i) => (
              <Reveal key={label} delay={i * 65} className="card p-6">
                <dt className="label !text-white/70">{t(label)}</dt>
                <dd className="num mt-4 text-5xl font-semibold text-stage-green">{value}</dd>
                <dd className="mt-3 text-sm text-white/70">{t(metricDetails[i])}</dd>
              </Reveal>
            ))}
          </dl>
        </div>
      </section>

      <section className="mt-20 md:mt-28" aria-labelledby="how-h">
        <Reveal className="text-center">
          <h2 id="how-h" className="font-display text-4xl font-semibold tracking-tight md:text-5xl">{t("From registration to check-in")}</h2>
        </Reveal>
        <ol className="mt-10 grid gap-4 md:grid-cols-3">
          {steps.map(([title, description], i) => (
            <li key={title}>
              <Reveal delay={i * 65} className="panel h-full p-6">
                <h3 className="text-lg font-semibold">{t(title)}</h3>
                <p className="mt-3 text-sm leading-relaxed text-muted">{t(description)}</p>
              </Reveal>
            </li>
          ))}
        </ol>
      </section>

      <Reveal>
        <section className="mt-20 border-t border-line pt-12 text-center md:mt-28 md:pt-16" aria-labelledby="next-h">
          <h2 id="next-h" className="font-display text-4xl font-semibold tracking-tight md:text-5xl">{t("Ready to open registrations?")}</h2>
          <Link href="/new" className="btn mt-6 text-sm">{t("Create a hackathon")}</Link>
        </section>
      </Reveal>
    </div>
  );
}
