"use client";

import { useTranslator } from "@/components/LanguageProvider";
// The signature element: a hairline that fills as verified demand comes in.
export default function ProofStrip({ unique, goal = 50, dark = false }: { unique: number; goal?: number; dark?: boolean }) {
  const t = useTranslator();
  const pct = Math.min(100, Math.round((unique / goal) * 100));
  return (
    <div aria-label={t("{unique} of {goal} backers goal", { unique, goal })}>
      <div className={`relative h-[3px] w-full ${dark ? "bg-white/15" : "bg-line"}`}>
        <div className={`absolute inset-y-0 left-0 transition-[width] duration-700 ${dark ? "bg-stage-green" : "bg-green"}`} style={{ width: `${pct}%` }} />
      </div>
      <div className={`label mt-1.5 flex justify-between ${dark ? "!text-white/60" : ""}`}>
        <span>{t("Verified demand")}</span><span>{unique} / {goal}</span>
      </div>
    </div>
  );
}
