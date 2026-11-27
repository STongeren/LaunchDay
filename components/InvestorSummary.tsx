import { investorSummary, type SummaryInput } from "@/lib/ai";

/** Server component: the ten-second read for an investor. Wrap in <Suspense> so the page never waits on OpenAI. */
export default async function InvestorSummary({ input, compact = false }: { input: SummaryInput; compact?: boolean }) {
  const s = await investorSummary(input);
  return (
    <div className={compact ? "" : "panel p-5"}>
      <div className="flex items-center justify-between gap-4">
        <p className="label">Investor summary</p>
        <p className="label">{s.ai ? "Written by GPT from the numbers" : "Written from the numbers"}</p>
      </div>
      <p className={`mt-3 leading-relaxed ${compact ? "text-sm" : "text-base"}`}>{s.text}</p>
      <p className="hint mt-2">The summary explains the signed numbers. It is not part of the signature itself.</p>
    </div>
  );
}

export function SummarySkeleton({ compact = false }: { compact?: boolean }) {
  return (
    <div className={compact ? "" : "panel p-5"} aria-busy="true">
      <p className="label">Investor summary</p>
      <div className="mt-3 space-y-2">
        <div className="h-3.5 w-11/12 rounded bg-line" /><div className="h-3.5 w-9/12 rounded bg-line" /><div className="h-3.5 w-7/12 rounded bg-line" />
      </div>
    </div>
  );
}
