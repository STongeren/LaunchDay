"use client";
import { useTranslator } from "@/components/LanguageProvider";
import Link from "next/link";
import { useState } from "react";

type F = { title: string; blurb: string; price: string; deposit: string; deliveryEstimate: string; sellerName: string; founderEmail: string; founderIban: string; onBoard: boolean };

function Field({ id, label, hint, error, children }: { id: string; label: string; hint?: string; error?: string; children: React.ReactNode }) {
  return (
    <div>
      <label htmlFor={id}>{label}</label>
      {children}
      {error ? <p className="mt-1 text-sm text-red">{error}</p> : hint ? <p className="hint">{hint}</p> : null}
    </div>
  );
}

export default function NewCampaign() {
  const t = useTranslator();
  const [f, setF] = useState<F>({ title: "", blurb: "", price: "79", deposit: "5", deliveryEstimate: "", sellerName: "", founderEmail: "", founderIban: "", onBoard: true });
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [err, setErr] = useState("");
  const [busy, setBusy] = useState(false);
  const [done, setDone] = useState<{ slug: string; link: string } | null>(null);
  const [copied, setCopied] = useState(false);
  const [aiBusy, setAiBusy] = useState(false);
  const [aiNote, setAiNote] = useState("");

  async function writeWithGpt() {
    setAiBusy(true); setAiNote("");
    const r = await fetch("/api/ai/blurb", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ title: f.title, blurb: f.blurb }) }).catch(() => null);
    const d = r ? await r.json().catch(() => ({})) : {};
    setAiBusy(false);
    if (d.blurb) { setF((x) => ({ ...x, blurb: d.blurb, deliveryEstimate: x.deliveryEstimate || d.delivery || "" })); setAiNote(t("GPT tightened it. Edit anything you like.")); }
    else setAiNote(t(d.error ?? "GPT is not reachable right now."));
  }
  const set = (k: keyof F) => (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => { setF({ ...f, [k]: e.target.value }); setErrors({ ...errors, [k]: "" }); };

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true); setErr("");
    const r = await fetch("/api/campaigns", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(f) }).catch(() => null);
    const d = r ? await r.json().catch(() => ({})) : {};
    setBusy(false);
    if (d.slug) setDone({ slug: d.slug, link: d.dashboardLink });
    else { setErr(t(d.error ?? "Couldn't create the page. Try again.")); setErrors(d.errors ?? {}); }
  }

  if (done) return (
    <div className="slidein mx-auto max-w-xl pt-6">
      <p className="label">{t("Your page is live")}</p>
      <h1 className="font-display mt-3 text-5xl font-semibold leading-none tracking-tight">{t("Save your dashboard link.")}</h1>
      <p className="mt-4">{t("This link is the key to your dashboard and your proof. There are no passwords: keep it somewhere safe. This browser already remembers it.")}</p>
      <div className="panel mt-6 p-5">
        <p className="num break-all text-sm">{done.link}</p>
        <button className="btn mt-4 w-full" onClick={async () => { try { await navigator.clipboard.writeText(done.link); setCopied(true); } catch {} }}>
          {copied ? t("Copied. Now paste it somewhere safe") : t("Copy dashboard link")}
        </button>
      </div>
      <div className="mt-6 grid gap-2 sm:grid-cols-2">
        <Link href={`/dashboard/${done.slug}`} className="btn">{t("Open dashboard")}</Link>
        <Link href={`/c/${done.slug}`} className="btn-ghost">{t("See public page")}</Link>
      </div>
    </div>
  );

  return (
    <div className="grid gap-12 pt-4 md:grid-cols-[1fr_1.15fr] md:gap-16 md:pt-10">
      <section className="md:sticky md:top-10 md:self-start">
        <p className="label">{t("Create a pre-order page")}</p>
        <h1 className="font-display mt-4 text-5xl font-semibold leading-[0.95] tracking-tight">{t("Two minutes to a page that proves demand.")}</h1>
        <ol className="steps mt-10 text-sm">
          <li><span className="dot num">01</span><span className="pt-1.5"><strong className="font-medium">{t("Describe what you sell.")}</strong><span className="text-muted">{t(" Pick a small deposit. €1 to €5 converts best.")}</span></span></li>
          <li><span className="dot num">02</span><span className="pt-1.5"><strong className="font-medium">{t("Share your link.")}</strong><span className="text-muted">{t(" Backers reserve through Mollie and can get a full refund before shipping.")}</span></span></li>
          <li><span className="dot num">03</span><span className="pt-1.5"><strong className="font-medium">{t("Send the certificate.")}</strong><span className="text-muted">{t(" Proof counts unique people, flags fake demand, and signs it for investors.")}</span></span></li>
        </ol>
      </section>

      <form onSubmit={submit} noValidate className="panel">
        <div className="panel-head">
          <p className="label !text-ink/60">{t("Your pre-order page")}</p>
          <p className="label">{t("Mollie checkout included")}</p>
        </div>
        <div className="panel-body space-y-5">
          <Field id="title" label={t("Product name")} error={errors.title && t(errors.title)}><input id="title" value={f.title} onChange={set("title")} placeholder={t("Smart bike bell")} /></Field>
          <Field id="blurb" label={t("One line about it")} hint={aiNote || "What it is and who it's for. Backers read this first."}>
            <textarea id="blurb" rows={2} value={f.blurb} onChange={set("blurb")} placeholder={t("A bell that warns cars behind you.")} />
            <button type="button" onClick={writeWithGpt} disabled={aiBusy} className="btn-ghost mt-2 !min-h-0 !py-1.5 text-xs">{aiBusy ? t("GPT is writing...") : t("Tighten it with GPT")}</button>
          </Field>
          <div className="grid grid-cols-2 gap-4">
            <Field id="price" label={t("Full price (€)")} error={errors.price && t(errors.price)}><input id="price" inputMode="decimal" value={f.price} onChange={set("price")} /></Field>
            <Field id="deposit" label={t("Deposit (€)")} error={errors.deposit && t(errors.deposit)} hint={t("Counts toward the price")}><input id="deposit" inputMode="decimal" value={f.deposit} onChange={set("deposit")} /></Field>
          </div>
          <Field id="delivery" label={t("Expected delivery")} error={errors.deliveryEstimate && t(errors.deliveryEstimate)} hint={t("An honest estimate builds trust")}><input id="delivery" value={f.deliveryEstimate} onChange={set("deliveryEstimate")} placeholder={t("March 2027")} /></Field>
        </div>

        <div className="panel-body space-y-5 border-t border-line">
          <div>
            <p className="label">{t("About you")}</p>
            <p className="hint">{t("Used to catch payments from yourself, so your proof stays honest. Stored as keyed hashes, never shown to anyone.")}</p>
          </div>
          <Field id="seller" label={t("Your full name (shown as seller)")} error={errors.sellerName && t(errors.sellerName)}><input id="seller" value={f.sellerName} onChange={set("sellerName")} autoComplete="name" /></Field>
          <div className="grid gap-4 sm:grid-cols-2">
            <Field id="femail" label={t("Your email (optional)")}><input id="femail" type="email" value={f.founderEmail} onChange={set("founderEmail")} autoComplete="email" /></Field>
            <Field id="fiban" label={t("Your IBAN (optional)")}><input id="fiban" value={f.founderIban} onChange={set("founderIban")} /></Field>
          </div>
          <label className="flex cursor-pointer items-start gap-3 text-sm !font-normal text-ink">
            <input type="checkbox" className="!min-h-0 !w-5 mt-0.5 !shadow-none" checked={f.onBoard} onChange={(e) => setF({ ...f, onBoard: e.target.checked })} />
            <span>{t("Show my page on the Launch Day Demand Board")}</span>
          </label>
        </div>

        <div className="panel-foot">
          {err && <p role="alert" className="mb-3 text-sm text-red">{err}</p>}
          <button className="btn w-full" disabled={busy}>{busy ? t("Publishing...") : t("Publish page")}</button>
          <p className="hint mt-3 text-center">{t("Free during Launch Day. You can edit nothing after publishing, so read it once more.")}</p>
        </div>
      </form>
    </div>
  );
}
