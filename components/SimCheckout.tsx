"use client";
import { useTranslator } from "@/components/LanguageProvider";
import { useState } from "react";

// Stands in for Mollie's hosted checkout plus the bank. In live mode the bank supplies these details.
export default function SimCheckout({ id, showPayerFields }: { id: string; showPayerFields: boolean }) {
  const t = useTranslator();
  const [method, setMethod] = useState<"ideal" | "creditcard">("ideal");
  const [bank, setBank] = useState("ING");
  const [name, setName] = useState("");
  const [iban, setIban] = useState("");
  const [cardNumber, setCardNumber] = useState("");
  const [err, setErr] = useState("");
  const [busy, setBusy] = useState(false);

  async function finish(status: string) {
    setBusy(true); setErr("");
    const r = await fetch(`/fake-mollie/api/complete/${id}`, {
      method: "POST", headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ status, method, bank, name, iban, cardNumber }),
    });
    const d = await r.json();
    if (d.redirect) location.href = d.redirect;
    else { setErr(t(d.error ?? "Something went wrong")); setBusy(false); }
  }

  return (
    <div className="space-y-4">
      <p className="text-sm text-muted">{t("Use fictional payment details. The simulator does not contact your bank.")}</p>
      <div className="grid grid-cols-2 gap-2 text-sm">
        {(["ideal", "creditcard"] as const).map((m) => (
          <button key={m} type="button" onClick={() => setMethod(m)} aria-pressed={method === m}
            className={`rounded-md border px-2 py-2 ${method === m ? "border-brand bg-brand font-semibold text-white" : "border-control-line text-brand hover:bg-tint"}`}>
            {m === "ideal" ? "iDEAL" : t("Card")}
          </button>
        ))}
      </div>

      {showPayerFields && (method === "ideal" ? (
        <div className="space-y-2">
          <div><label>{t("Bank")}</label>
            <select value={bank} onChange={(e) => setBank(e.target.value)}>
              <option value="ING">ING</option><option value="ABN">ABN AMRO</option><option value="RABO">Rabobank</option>
              <option value="BUNQ">bunq</option><option value="REVO">Revolut</option><option value="ASN">ASN Bank</option>
            </select>
          </div>
          <div><label>{t("Account holder (sent by the bank)")}</label><input value={name} onChange={(e) => setName(e.target.value)} /></div>
          <div><label>{t("IBAN (sent by the bank)")}</label><input value={iban} onChange={(e) => setIban(e.target.value)} placeholder="NL91ABNA0417164300" /></div>
        </div>
      ) : (
        <div className="space-y-2">
          <div><label>{t("Card holder")}</label><input value={name} onChange={(e) => setName(e.target.value)} /></div>
          <div><label>{t("Card number (any, simulated)")}</label><input inputMode="numeric" value={cardNumber} onChange={(e) => setCardNumber(e.target.value)} placeholder="4111 1111 1111 1111" /></div>
        </div>
      ))}

      {err && <p role="alert" className="text-sm text-red">{err}</p>}
      <p className="text-xs text-muted">{t("Pick the outcome, like Mollie's test checkout:")}</p>
      <div className="grid grid-cols-2 gap-2">
        <button className="btn col-span-2" disabled={busy} onClick={() => finish("paid")}>{t("Paid")}</button>
        <button className="rounded border border-line py-2 text-sm" disabled={busy} onClick={() => finish("failed")}>{t("Failed")}</button>
        <button className="rounded border border-line py-2 text-sm" disabled={busy} onClick={() => finish("canceled")}>{t("Canceled")}</button>
        <button className="col-span-2 rounded border border-line py-2 text-sm" disabled={busy} onClick={() => finish("expired")}>{t("Expired")}</button>
      </div>
    </div>
  );
}
