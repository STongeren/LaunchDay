"use client";
import { useTranslator } from "@/components/LanguageProvider";
import { useState } from "react";

export default function PledgeForm({ slug, source, deposit, testMode = false, event = false }: { slug: string; source: string; deposit: string; testMode?: boolean; event?: boolean }) {
  const t = useTranslator();
  const [email, setEmail] = useState("");
  const [guestName, setGuestName] = useState("");
  const [err, setErr] = useState("");
  const [busy, setBusy] = useState(false);

  async function go(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (event && !guestName.trim()) {
      setErr(t("Enter the name for your reservation."));
      e.currentTarget.querySelector<HTMLInputElement>("#guestName")?.focus();
      return;
    }
    if (!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(email.trim())) {
      setErr(t("Enter a valid email so we can confirm your reservation."));
      // Bring the field into view when the submit button is pinned to the bottom on phones.
      const field = e.currentTarget.elements.namedItem("email");
      if (field instanceof HTMLInputElement) {
        field.scrollIntoView({ behavior: "smooth", block: "center" });
        field.focus({ preventScroll: true });
      }
      return;
    }
    setBusy(true); setErr("");
    const ctrl = new AbortController();
    const timer = setTimeout(() => ctrl.abort(), 10_000);
    try {
      const r = await fetch(`/api/campaigns/${slug}/pledge`, {
        method: "POST", headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email, source, ...(event && { guestName }) }), signal: ctrl.signal,
      });
      const d = await r.json().catch(() => ({}));
      if (d.checkoutUrl) { location.href = d.checkoutUrl; return; }
      setErr(t(d.error ?? "Couldn't start the payment. Nothing was charged. Try again."));
    } catch {
      setErr(t("Couldn't reach Mollie. Nothing was charged. Try again."));
    } finally {
      clearTimeout(timer);
      setBusy(false);
    }
  }

  return (
    <form onSubmit={go} noValidate>
      {event && <div className="mb-4">
        <label htmlFor="guestName">{t("Name for check-in")}</label>
        <input id="guestName" autoComplete="name" value={guestName} maxLength={80} required onChange={(e) => { setGuestName(e.target.value); setErr(""); }} />
        <p className="hint">{t("Only the event host sees this name.")}</p>
      </div>}
      <label htmlFor="email">{t("Your email")}</label>
      <input id="email" name="email" type="email" inputMode="email" autoComplete="email" value={email}
        onChange={(e) => { setEmail(e.target.value); setErr(""); }} placeholder={t("you@example.com")} />
      <p className="hint">{t("Only used to count you once and to confirm your reservation.")}</p>
      {testMode && (
        <p className="mt-3 rounded-md border border-line bg-paper px-3 py-2 text-xs leading-relaxed text-ink">
          <b className="font-medium">{t("Test mode today, no money moves.")}</b>{" "}
          {t("On Mollie's screen pick iDEAL and any bank, then choose Paid and press Continue.")}
        </p>
      )}
      {err && <p role="alert" className="mt-3 text-sm text-red">{err}</p>}
      {/* Sticky on phones so the main action is always in reach */}
      <div className="fixed inset-x-0 bottom-0 z-20 border-t border-line bg-paper p-3 md:static md:mt-4 md:border-0 md:bg-transparent md:p-0">
        <button className="btn w-full" disabled={busy}>{busy ? t("Opening Mollie checkout...") : t("Reserve for {deposit}", { deposit })}</button>
      </div>
    </form>
  );
}
