import { getTranslator } from "@/lib/language-server";
import { IBM_Plex_Mono } from "next/font/google";

const receiptFont = IBM_Plex_Mono({ subsets: ["latin"], weight: ["400", "600", "700"] });

type ReceiptProps = {
  title: string;
  subtitle: string;
  unique: number;
  raw: number;
  outside: string;
  credibility: number;
  sample: boolean;
};

export default async function Certificate({ title, subtitle, unique, raw, outside, credibility, sample }: ReceiptProps) {
  const t = await getTranslator();
  const rows = [
    [t("Unique payers"), unique],
    [t("Total payments"), raw],
    [t("Outside the founder's network"), outside],
    [t("Credibility score"), `${credibility}/100`],
  ];

  return (
    <article className={`proof-receipt ${receiptFont.className}`} aria-labelledby="receipt-title">
      <header className="proof-receipt-heading">
        <p className="proof-receipt-brand">Proof</p>
        <p className="proof-receipt-kind">{t(sample ? "Sample demand receipt" : "Live demand receipt")}</p>
        <h2 id="receipt-title">{title}</h2>
        <p>{subtitle}</p>
      </header>
      <dl className="proof-receipt-lines">
        {rows.map(([label, value], index) => (
          <div key={label} className={index === 0 ? "proof-receipt-total" : undefined}>
            <dt>{label}</dt>
            <dd>{value}</dd>
          </div>
        ))}
      </dl>
      <footer className="proof-receipt-footer">
        <p>{t("Refundable deposit: €1–€5 per backer")}</p>
        <p>{t("Payments processed by Mollie")}</p>
        <div className="proof-receipt-barcode" aria-hidden="true" />
      </footer>
    </article>
  );
}
