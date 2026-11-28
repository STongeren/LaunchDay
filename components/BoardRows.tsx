"use client";
import { useTranslator } from "@/components/LanguageProvider";
import Link from "next/link";
import { useEffect, useRef, useState } from "react";

export type Row = { slug: string; title: string; seller: string; unique: number; score: number; pinned: boolean };

// Rows flash and the number bumps whenever a team gets a new verified backer
export default function BoardRows({ rows }: { rows: Row[] }) {
  const t = useTranslator();
  const prev = useRef<Record<string, number>>({});
  const [changed, setChanged] = useState<Record<string, number>>({});
  useEffect(() => {
    const next: Record<string, number> = {};
    for (const r of rows) if (prev.current[r.slug] !== undefined && prev.current[r.slug] !== r.unique) next[r.slug] = Date.now();
    if (Object.keys(next).length) setChanged((c) => ({ ...c, ...next }));
    prev.current = Object.fromEntries(rows.map((r) => [r.slug, r.unique]));
  }, [rows]);

  if (!rows.length) return <p className="py-10 text-2xl text-white/60">{t("No teams yet. Scan the code to be first.")}</p>;
  return (
    <ol className="divide-y divide-white/15 border-y border-white/15">
      {rows.map((r, i) => (
        <li key={r.slug + (changed[r.slug] ?? "")} className={`grid grid-cols-[3rem_1fr_auto] items-center gap-4 py-[1.6vh] ${changed[r.slug] ? "rowflash" : ""}`}>
          <span className="num text-[3vh] text-white/40">{String(i + 1).padStart(2, "0")}</span>
          <Link href={`/c/${r.slug}`} className="min-w-0">
            <div className="truncate text-[3.2vh] leading-tight">{r.pinned ? t(r.title) : r.title}</div>
            <div className="label !text-white/50">{r.pinned ? t("Proof itself / ") : ""}{t("by ")}{r.pinned ? t(r.seller) : r.seller}{t(" / credibility ")}{r.score}</div>
          </Link>
          <span className={`num text-[7vh] font-semibold leading-none ${changed[r.slug] ? "bump text-stage-green" : ""}`}>{r.unique}</span>
        </li>
      ))}
    </ol>
  );
}
