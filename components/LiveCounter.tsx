"use client";
import { useTranslator } from "@/components/LanguageProvider";
import { useEffect, useRef, useState } from "react";
import ProofStrip from "./ProofStrip";

type S = { raw: number; unique: number; score: number; outsideShare: number };

export default function LiveCounter({ slug, initial }: { slug: string; initial: S }) {
  const t = useTranslator();
  const [s, setS] = useState(initial);
  const [bump, setBump] = useState(0);
  const last = useRef(initial);
  useEffect(() => {
    const t = setInterval(async () => {
      const r = await fetch(`/api/campaigns/${slug}`, { cache: "no-store" }).catch(() => null);
      if (!r?.ok) return;
      const n: S = await r.json();
      if (n.unique !== last.current.unique || n.raw !== last.current.raw) setBump((x) => x + 1);
      last.current = n;
      setS(n);
    }, 2000);
    return () => clearInterval(t);
  }, [slug]);

  return (
    <div>
      <div className="flex items-end gap-6">
        <div>
          <div key={bump} className={`num text-6xl font-semibold leading-none ${bump ? "bump text-green" : ""}`}>{s.unique}</div>
          <div className="label mt-2">{t("Unique backers")}</div>
        </div>
        <div className="pb-1">
          <div className="num text-2xl leading-none text-muted">{s.raw}</div>
          <div className="label mt-2">{t("Payments")}</div>
        </div>
      </div>
      <p className="hint mt-3">{t("Unique means different people: several payments by one person count once.")}</p>
      <div className="mt-4"><ProofStrip unique={s.unique} /></div>
    </div>
  );
}
