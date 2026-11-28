"use client";
import { useTranslator } from "@/components/LanguageProvider";
import { useEffect, useState } from "react";

// Remembers in this browser that you backed a campaign, so you can always find your refund link again
export const rememberBacking = (slug: string, href: string) => {
  try { localStorage.setItem(`proof-backed-${slug}`, href); } catch {}
};

export default function BackedBanner({ slug }: { slug: string }) {
  const t = useTranslator();
  const [href, setHref] = useState<string | null>(null);
  useEffect(() => { try { setHref(localStorage.getItem(`proof-backed-${slug}`)); } catch {} }, [slug]);
  if (!href) return null;
  return (
    <div className="slidein mb-6 flex items-center justify-between gap-3 border border-green bg-white px-4 py-3 text-sm">
      <span>{t("You backed this.")}</span>
      <a href={href} className="underline">{t("Manage or refund")}</a>
    </div>
  );
}
