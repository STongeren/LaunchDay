"use client";
import { useTranslator } from "@/components/LanguageProvider";
import { useState } from "react";

export default function SnapshotButton({ slug }: { slug: string }) {
  const t = useTranslator();
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState("");
  async function go() {
    setBusy(true); setErr("");
    const r = await fetch(`/api/campaigns/${slug}/snapshot`, { method: "POST" }).catch(() => null);
    const d = r ? await r.json().catch(() => ({})) : {};
    if (d.id) location.href = `/verify/${d.id}`;
    else { setErr(t(d.error ?? "Couldn't sign the certificate. Try again.")); setBusy(false); }
  }
  return (
    <div>
      <button className="btn" onClick={go} disabled={busy}>{busy ? t("Signing...") : t("Create signed certificate")}</button>
      {err && <p className="mt-2 text-sm text-red">{err}</p>}
    </div>
  );
}
