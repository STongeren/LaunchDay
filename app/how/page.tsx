import { getTranslator } from "@/lib/language-server";
import Link from "next/link";

const STEPS: [string, string][] = [
  ["A payment, not an email", "Backers reserve with a small deposit through Mollie. Their bank confirms who pays, so a fake backer costs real effort instead of a made-up email."],
  ["One person, one count", "Payments that share an email, bank account, card or payer name are merged into one person. Pay five times and you still count once."],
  ["Honest about your network", "Payments from the founder are not counted. Backers on the founder's own email domain are shown separately, so an investor sees how much demand comes from outside."],
  ["Signals, not accusations", "Throwaway emails, bursts of untracked payments and many backers on one connection lower the credibility score, with the reason shown. Backers who came in through the room link aren't penalised for sharing the venue wifi."],
  ["Signed, so it can't be edited", "A certificate freezes the numbers and signs them with Ed25519. Anyone can check the signature in their own browser; edit one number and it fails."],
];

export default async function How() {
  const t = await getTranslator();
  return (
    <div className="max-w-3xl pt-2">
      <p className="label">{t("How we count")}</p>
      <h1 className="font-display mt-3 text-6xl leading-none">{t("Counting people, not emails.")}</h1>
      <ol className="mt-10 space-y-8">
        {STEPS.map(([title, detail], i) => (
          <li key={title} className="grid grid-cols-[3rem_1fr] gap-4 border-t border-ink pt-4">
            <span className="num text-muted">{String(i + 1).padStart(2, "0")}</span>
            <div><h2 className="text-xl font-medium">{t(title)}</h2><p className="mt-1 text-muted">{t(detail)}</p></div>
          </li>
        ))}
      </ol>

      <section className="mt-12 border-t border-line pt-6 text-sm">
        <h2 className="label">{t("What it can't do")}</h2>
        <p className="mt-2">{t("Proof proves unique people paid. It can't prove they are strangers: a friend with their own bank account counts as a real person. That's why the share of backers from outside your network is shown separately. A verified tier with a privacy-friendly ID check (Yivi) is next.")}</p>
      </section>

      <section id="privacy" className="mt-10 border-t border-line pt-6 text-sm">
        <h2 className="label">{t("Privacy")}</h2>
        <p className="mt-2">{t("Payments are handled by Mollie; Proof never holds money. To count people once, Proof stores keyed hashes (HMAC) of emails, bank accounts, card fingerprints and a shortened IP address, never the values themselves. Keyed hashes are still personal data under the GDPR. The legal basis is legitimate interest in preventing fake demand. Data is deleted 90 days after a campaign ends. Certificates contain only counts and times, no personal data.")}</p>
      </section>

      <Link href="/new" className="btn mt-10">{t("Create a page")}</Link>
    </div>
  );
}
