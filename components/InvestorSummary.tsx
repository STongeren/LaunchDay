import { getLanguage, getTranslator } from "@/lib/language-server";
import { translator } from "@/lib/language";
import { investorSummary, type SummaryInput } from "@/lib/ai";

/** Server component: the ten-second read for an investor. Wrap in <Suspense> so the page never waits on OpenAI. */
export default async function InvestorSummary({ input, compact = false }: { input: SummaryInput; compact?: boolean }) {
  const language = await getLanguage();
  const t = translator(language);
  const s = await investorSummary(input, language);
  return (
    <div className={compact ? "" : "panel p-5"}>
      <div className="flex items-center justify-between gap-4">
        <p className="label">{t("Investor summary")}</p>
        <p className="label">{s.ai ? t("Written by GPT from the numbers") : t("Written from the numbers")}</p>
      </div>
      <p className={`mt-3 leading-relaxed ${compact ? "text-sm" : "text-base"}`}>{s.text}</p>
      <p className="hint mt-2">{t("The summary explains the signed numbers. It is not part of the signature itself.")}</p>
    </div>
  );
}

export async function SummarySkeleton({ compact = false }: { compact?: boolean }) {
  const t = await getTranslator();
  return (
    <div className={compact ? "" : "panel p-5"} aria-busy="true">
      <p className="label">{t("Investor summary")}</p>
      <div className="mt-3 space-y-2">
        <div className="h-3.5 w-11/12 rounded bg-line" /><div className="h-3.5 w-9/12 rounded bg-line" /><div className="h-3.5 w-7/12 rounded bg-line" />
      </div>
    </div>
  );
}
