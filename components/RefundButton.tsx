"use client";
import { useState } from "react";

// Inline confirmation instead of a browser pop-up
export default function RefundButton({ id, token, amount }: { id: string; token: string; amount: string }) {
  const [step, setStep] = useState<"idle" | "confirm" | "busy">("idle");
  const [msg, setMsg] = useState("");
  async function go() {
    setStep("busy"); setMsg("");
    const r = await fetch(`/api/backers/${id}/refund`, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ token }) }).catch(() => null);
    const d = r ? await r.json().catch(() => ({})) : {};
    if (d.ok) location.reload();
    else { setMsg(d.error ?? "The refund didn't go through. Try again in a minute."); setStep("idle"); }
  }
  if (step === "idle") return (
    <div>
      <button onClick={() => setStep("confirm")} className="btn-ghost w-full">Refund my {amount} deposit</button>
      {msg && <p role="alert" className="mt-2 text-sm text-red">{msg}</p>}
    </div>
  );
  return (
    <div className="slidein border border-ink bg-white p-4 text-sm">
      <p>Get your {amount} back? You will no longer count as a backer.</p>
      <div className="mt-3 grid grid-cols-2 gap-2">
        <button onClick={go} disabled={step === "busy"} className="btn">{step === "busy" ? "Refunding..." : "Yes, refund"}</button>
        <button onClick={() => setStep("idle")} disabled={step === "busy"} className="btn-ghost">Keep my spot</button>
      </div>
    </div>
  );
}
