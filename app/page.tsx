import Link from "next/link";
import { getTranslator } from "@/lib/language-server";
import HackathonReceipt from "@/components/HackathonReceipt";
import ReceiptPrinter from "@/components/ReceiptPrinter";
import Reveal from "@/components/Reveal";

const steps = [
  ["Open registrations", "Publish your hackathon, set a small refundable deposit, and share one registration link."],
  ["See who confirmed", "Participants can see how many registrations are backed by a confirmed deposit. Organizers get a private guest list."],
  ["Check people in", "Find participants by their booking code. In the current demo, check-in returns the full test deposit."],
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
        </div>
      </section>

      <section className="mx-auto mt-16 max-w-3xl rounded-2xl border border-line bg-tint px-6 py-10 text-center sm:px-10 md:mt-24" aria-labelledby="planning-h">
        <h2 id="planning-h" className="font-display text-3xl font-semibold tracking-tight md:text-4xl">{t("How many people should you plan for?")}</h2>
        <p className="mx-auto mt-4 max-w-xl leading-relaxed text-muted">{t("Ordering food, setting out chairs, or choosing a venue? Proof shows how many people have confirmed with a refundable deposit, so you can plan your hackathon with a clearer headcount.")}</p>
      </section>

      <section className="bleed notch mt-20 bg-stage text-white md:mt-28" aria-labelledby="how-h">
        <div className="dots mx-auto max-w-5xl px-5 pb-20 pt-24 md:pb-28 md:pt-32">
          <Reveal className="text-center">
            <h2 id="how-h" className="font-display text-4xl font-semibold tracking-tight md:text-5xl">{t("From registration to check-in")}</h2>
          </Reveal>
          <ol className="mt-12 grid gap-4 md:grid-cols-3">
            {steps.map(([title, description], i) => (
              <li key={title}>
                <Reveal delay={i * 65} className="card h-full p-6">
                  <h3 className="text-lg font-semibold">{t(title)}</h3>
                  <p className="mt-3 text-sm leading-relaxed text-white/70">{t(description)}</p>
                </Reveal>
              </li>
            ))}
          </ol>
        </div>
      </section>
    </div>
  );
}
