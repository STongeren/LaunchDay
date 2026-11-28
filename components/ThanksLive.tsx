"use client";
import { useTranslator } from "@/components/LanguageProvider";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { rememberBacking } from "./BackedBanner";

/** Keeps the page fresh while the bank confirms, and remembers the refund link once paid. */
export default function ThanksLive({ status, slug }: { status: string; slug: string }) {
  const t = useTranslator();
  const router = useRouter();
  const [slow, setSlow] = useState(false);
  useEffect(() => {
    if (status === "paid") rememberBacking(slug, location.pathname + location.search);
    if (status !== "open" && status !== "refunding") return;
    const t = setInterval(() => router.refresh(), 2000);
    const s = setTimeout(() => setSlow(true), 30_000);
    return () => { clearInterval(t); clearTimeout(s); };
  }, [status, slug, router]);
  if (status === "open" && slow) return <p className="mt-4 text-sm text-muted">{t("Still waiting on your bank. Nothing is lost: this page updates by itself.")}</p>;
  return null;
}

export function ShareButton({ url, title }: { url: string; title: string }) {
  const t = useTranslator();
  const [copied, setCopied] = useState(false);
  async function share() {
    try {
      if (navigator.share) { await navigator.share({ title, url }); return; }
      await navigator.clipboard.writeText(url);
      setCopied(true); setTimeout(() => setCopied(false), 2000);
    } catch {}
  }
  return <button onClick={share} className="btn w-full">{copied ? t("Link copied") : t("Share with a friend")}</button>;
}
