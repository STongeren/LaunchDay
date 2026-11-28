"use client";
import { useTranslator } from "@/components/LanguageProvider";
import { useState } from "react";

export default function CopyButton({ text, label = "Copy" }: { text: string; label?: string }) {
  const t = useTranslator();
  const [ok, setOk] = useState(false);
  return (
    <button type="button" className="btn-ghost !min-h-9 !px-3 !py-1 text-xs"
      onClick={async () => { try { await navigator.clipboard.writeText(text); setOk(true); setTimeout(() => setOk(false), 1800); } catch {} }}>
      {ok ? t("Copied") : t(label)}
    </button>
  );
}
