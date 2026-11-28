import Link from "next/link";
import { getTranslator } from "@/lib/language-server";

const steps = [
  ["A confirmed registration", "Proof checks the payment status, amount and reservation with the payment provider before counting a deposit."],
  ["What participants see", "The registration page shows an aggregate count of confirmed test deposits, with one registration per email address."],
  ["What organizers see", "The private guest list shows names, booking codes and check-in status. When the organizer checks someone in, the simulator returns the full test deposit."],
];

export default async function How() {
  const t = await getTranslator();
  return (
    <div className="max-w-3xl pt-6">
      <h1 className="font-display text-5xl leading-none">{t("How registration works")}</h1>
      <ol className="mt-10 space-y-8">
        {steps.map(([title, detail]) => (
          <li key={title} className="border-t border-line pt-4">
            <h2 className="text-xl font-medium">{t(title)}</h2>
            <p className="mt-1 text-muted">{t(detail)}</p>
          </li>
        ))}
      </ol>
      <section id="privacy" className="mt-12 border-t border-line pt-6">
        <h2 className="text-xl font-medium">{t("Privacy")}</h2>
        <p className="mt-2 text-muted">{t("The public registration page shows counts. Participant names are available to the organizer in the private dashboard. Proof stores a keyed hash of the registration email for counting.")}</p>
      </section>
      <Link href="/new" className="btn mt-10">{t("Create a hackathon")}</Link>
    </div>
  );
}
