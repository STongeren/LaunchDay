"use client";
import { useTranslator } from "@/components/LanguageProvider";
import { useState } from "react";

// Inline confirmation instead of a browser pop-up
export default function RefundButton({ id, token, amount }: { id: string; token: string; amount: string }) {
  const t = useTranslator();
  const [step, setStep] = useState<"idle" | "confirm" | "busy">("idle");
  const [msg, setMsg] = useState("");
  async function go() {
    setStep("busy"); setMsg("");
    const r = await fetch(`/api/backers/${id}/refund`, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ token }) }).catch(() => null);
    const d = r ? await r.json().catch(() => ({})) : {};
    if (d.ok) location.reload();
    else { setMsg(t(d.error ?? "The refund didn't go through. Try again in a minute.")); setStep("idle"); }
  }
  if (step === "idle") return (
    <div>
      <button onClick={() => setStep("confirm")} className="btn-ghost w-full">{t("Refund my {amount} deposit", { amount })}</button>
      {msg && <p role="alert" className="mt-2 text-sm text-red">{msg}</p>}
    </div>
  );
  return (
    <div className="slidein border border-ink bg-white p-4 text-sm">
      <p>{t("Get your {amount} back? You will no longer count as a backer.", { amount })}</p>
      <div className="mt-3 grid grid-cols-2 gap-2">
        <button onClick={go} disabled={step === "busy"} className="btn">{step === "busy" ? t("Refunding...") : t("Yes, refund")}</button>
        <button onClick={() => setStep("idle")} disabled={step === "busy"} className="btn-ghost">{t("Keep my spot")}</button>
      </div>
    </div>
  );
}
