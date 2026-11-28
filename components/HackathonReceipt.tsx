import { getTranslator } from "@/lib/language-server";
import "@fontsource/ibm-plex-mono/latin-400.css";
import "@fontsource/ibm-plex-mono/latin-600.css";
import "@fontsource/ibm-plex-mono/latin-700.css";

export const exampleAttendance = [
  ["Confirmed registrations", 36],
  ["Checked in", 32],
  ["Test deposits returned", 32],
] as const;

export default async function HackathonReceipt() {
  const t = await getTranslator();

  return (
    <article className="proof-receipt" aria-labelledby="receipt-title">
      <header className="proof-receipt-heading">
        <p className="proof-receipt-brand">Proof</p>
        <p className="proof-receipt-kind">{t("Example attendance receipt")}</p>
        <h2 id="receipt-title">Launch Day Paris</h2>
      </header>
      <dl className="proof-receipt-lines">
        {exampleAttendance.map(([label, value], index) => (
          <div key={label} className={index === 0 ? "proof-receipt-total" : undefined}>
            <dt>{t(label)}</dt>
            <dd>{value}</dd>
          </div>
        ))}
      </dl>
      <footer className="proof-receipt-footer">
        <p>{t("Free entry · €3 test deposit")}</p>
        <div className="proof-receipt-barcode" aria-hidden="true" />
      </footer>
    </article>
  );
}
