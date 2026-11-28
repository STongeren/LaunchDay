"use client";
import { useLanguage, useTranslator } from "@/components/LanguageProvider";
import CampaignBrandingImage from "@/components/CampaignBrandingImage";
import { BRANDING_TYPES, MAX_BRANDING_BYTES, type BrandingStyle } from "@/lib/campaign-branding";
import { DEFAULT_EVENT_TIME_ZONE, EVENT_TIME_ZONES, eventStart, formatEventStart, todayIn } from "@/lib/campaign-schedule";
import Link from "next/link";
import { useState } from "react";

type F = {
  title: string; blurb: string; deposit: string;
  eventDate: string; eventTime: string; timeZone: string;
  sellerName: string;
};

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
  const language = useLanguage();
  const [f, setF] = useState<F>({
    title: "", blurb: "", deposit: "5", eventDate: "", eventTime: "",
    timeZone: DEFAULT_EVENT_TIME_ZONE, sellerName: "",
  });
  const [brandingStyle, setBrandingStyle] = useState<BrandingStyle>("logo");
  const [branding, setBranding] = useState<{ name: string; src: string } | null>(null);
  const [readingImage, setReadingImage] = useState(false);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [err, setErr] = useState("");
  const [busy, setBusy] = useState(false);
  const [done, setDone] = useState<{ slug: string; link?: string } | null>(null);
  const [copied, setCopied] = useState(false);
  const startsAt = eventStart(f.eventDate, f.eventTime, f.timeZone);
  const invalidStart = f.eventDate && f.eventTime && (!startsAt || startsAt.getTime() <= Date.now());
  const set = (k: keyof F) => (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement>) => {
    const { value } = e.target;
    setF((current) => ({ ...current, [k]: value }));
    setErrors((current) => ({ ...current, [k]: "",
      ...(k === "eventTime" || k === "timeZone" ? { eventDate: "" } : {}),
    }));
  };

  async function chooseBranding(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.currentTarget.files?.[0];
    e.currentTarget.value = "";
    if (!file) return;

    setReadingImage(true);
    setErrors((current) => ({ ...current, branding: "" }));
    try {
      if (!BRANDING_TYPES.includes(file.type) || file.size > MAX_BRANDING_BYTES) throw new Error();
      const src = await new Promise<string>((resolve, reject) => {
        const reader = new FileReader();
        reader.onload = () => resolve(String(reader.result));
        reader.onerror = reject;
        reader.readAsDataURL(file);
      });
      const preview = new Image();
      preview.src = src;
      await preview.decode();
      setBranding({ name: file.name, src });
    } catch {
      setErrors((current) => ({ ...current, branding: "Choose a valid PNG, JPG, or WebP image up to 1 MB." }));
    } finally {
      setReadingImage(false);
    }
  }

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    if (busy || readingImage || errors.branding || invalidStart) return;
    setBusy(true); setErr("");
    const r = await fetch("/api/campaigns", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        ...f,
        kind: "event",
        eventType: "hackathon",
        brandingStyle,
        brandingImage: branding?.src,
      }),
    }).catch(() => null);
    const d = r ? await r.json().catch(() => ({})) : {};
    setBusy(false);
    if (d.slug) setDone({ slug: d.slug, link: d.organizerOwned ? undefined : d.dashboardLink });
    else { setErr(t(d.error ?? "Couldn't create the page. Try again.")); setErrors(d.errors ?? {}); }
  }

  if (done) return (
    <div className="slidein mx-auto max-w-xl pt-6">
      <p className="label">{t("Your page is live")}</p>
      <h1 className="font-display mt-3 text-5xl font-semibold leading-none tracking-tight">{t(done.link ? "Save your dashboard link." : "Your event is in My events.")}</h1>
      {done.link ? <>
        <p className="mt-4">{t("This link is the key to your dashboard and your proof. There are no passwords: keep it somewhere safe. This browser already remembers it.")}</p>
        <div className="panel mt-6 p-5">
          <p className="num break-all text-sm">{done.link}</p>
          <button className="btn mt-4 w-full" onClick={async () => { if (done.link) try { await navigator.clipboard.writeText(done.link); setCopied(true); } catch {} }}>
            {copied ? t("Copied. Now paste it somewhere safe") : t("Copy dashboard link")}
          </button>
        </div>
      </> : <a className="mt-4 inline-block underline" href="/organizer">{t("My events")}</a>}
      <div className="mt-6 grid gap-2 sm:grid-cols-2">
        <Link href={`/dashboard/${done.slug}`} className="btn">{t("Open dashboard")}</Link>
        <Link href={`/c/${done.slug}`} className="btn-ghost">{t("See public page")}</Link>
      </div>
    </div>
  );

  return (
    <div className="grid gap-12 pt-4 md:grid-cols-[1fr_1.15fr] md:gap-16 md:pt-10">
      <section className="md:sticky md:top-10 md:self-start">
        <h1 className="font-display text-5xl font-semibold leading-[0.95] tracking-tight">{t("Create a hackathon")}</h1>
        <p className="mt-5 max-w-sm text-muted">{t("Share a registration link and see who's confirmed before the hackathon starts.")}</p>
      </section>

      <form onSubmit={submit} className="panel">
        <div className="panel-head">
          <h2 className="font-display text-lg font-semibold">{t("Page details")}</h2>
          <p className="label">{t("Mollie checkout included")}</p>
        </div>
        <div className="panel-body space-y-5">
          <Field id="title" label={t("Hackathon name")} error={errors.title && t(errors.title)}>
            <input id="title" value={f.title} onChange={set("title")} placeholder="Launch Day Paris" maxLength={80} required />
          </Field>
          <Field id="blurb" label={t("Short description (optional)")} hint={t("Describe what participants will build and who should join.")}>
            <textarea id="blurb" rows={2} value={f.blurb} onChange={set("blurb")} maxLength={400} />
          </Field>
            <fieldset className="space-y-3 rounded-lg border border-line px-4 pb-4">
              <legend className="px-1 text-sm font-medium">{t("When does the hackathon start?")}</legend>
              <div className="grid gap-3 sm:grid-cols-2">
                <Field id="eventDate" label={t("Event date")}>
                  <input id="eventDate" type="date" min={todayIn(f.timeZone)} value={f.eventDate} onChange={set("eventDate")} required />
                </Field>
                <Field id="eventTime" label={t("Start time")}>
                  <input id="eventTime" type="time" value={f.eventTime} onChange={set("eventTime")} required />
                </Field>
              </div>
              <Field id="timeZone" label={t("Event time zone")} hint={t("Choose the time zone at the venue.")}>
                <select id="timeZone" value={f.timeZone} onChange={set("timeZone")}>
                  {EVENT_TIME_ZONES.map((zone) => <option key={zone} value={zone}>{zone.replaceAll("_", " ").replace("/", " / ")}</option>)}
                </select>
              </Field>
              {invalidStart || errors.eventDate ? <p role="alert" className="text-sm text-red">{t(errors.eventDate || "Choose a future date and a valid local time for your event.")}</p>
                : startsAt && <p aria-live="polite" className="hint">{formatEventStart(startsAt, f.timeZone, language)} · {f.timeZone}</p>}
            </fieldset>
          <fieldset className="space-y-3 rounded-lg border border-line px-4 pb-4">
            <legend className="px-1 text-sm font-medium">{t("Company branding (optional)")}</legend>
            <p className="hint" id="branding-hint">{t("Upload a PNG, JPG, or WebP up to 1 MB. Logos sit above the title. Banners are cropped to a wide header.")}</p>
            <div className="flex flex-wrap gap-4">
              {(["logo", "banner"] as const).map((style) => (
                <label key={style} className="inline-flex items-center gap-2 !mb-0">
                  <input type="radio" name="branding-style" className="!min-h-0 !w-4 !shadow-none" checked={brandingStyle === style} onChange={() => setBrandingStyle(style)} />
                  {t(style === "logo" ? "Logo" : "Banner")}
                </label>
              ))}
            </div>
            <div>
              <label htmlFor="branding">{t("Upload image")}</label>
              <input id="branding" type="file" accept={BRANDING_TYPES.join(",")} onChange={chooseBranding} disabled={readingImage || busy} aria-describedby="branding-hint" aria-invalid={Boolean(errors.branding)} className="text-sm file:mr-3 file:rounded file:border-0 file:bg-ink file:px-3 file:py-1 file:text-paper" />
            </div>
            {readingImage && <p role="status" className="hint">{t("Loading image preview…")}</p>}
            {branding && (
              <div>
                <div className="mb-2 flex flex-wrap items-center justify-between gap-2">
                  <p className="hint min-w-0 break-all">{t("Preview")} · {branding.name}</p>
                  <button type="button" className="text-sm underline" disabled={busy} onClick={() => { setBranding(null); setErrors((current) => ({ ...current, branding: "" })); }}>{t("Remove image")}</button>
                </div>
                <CampaignBrandingImage src={branding.src} style={brandingStyle} />
              </div>
            )}
            {errors.branding && (
              <div className="flex flex-wrap items-center gap-2">
                <p role="alert" className="text-sm text-red">{t(errors.branding)}</p>
                {!branding && <button type="button" className="text-sm underline" onClick={() => setErrors((current) => ({ ...current, branding: "" }))}>{t("Continue without an image")}</button>}
              </div>
            )}
          </fieldset>
        </div>

        <div className="panel-body space-y-4 border-t border-line">
          <h2 className="font-display text-lg font-semibold">{t("Free entry and refundable deposit")}</h2>
          <Field id="deposit" label={t("Deposit (€)")} hint={t("Choose a deposit between €1 and €5.")} error={errors.deposit && t(errors.deposit)}><input id="deposit" inputMode="decimal" value={f.deposit} onChange={set("deposit")} required /></Field>
          <p className="hint">{t("Guests leave a refundable deposit. The simulator returns it in full when you check them in.")}</p>
        </div>

        <div className="panel-body space-y-5 border-t border-line">
          <Field id="seller" label={t("Public organizer name")} error={errors.sellerName && t(errors.sellerName)}><input id="seller" value={f.sellerName} onChange={set("sellerName")} maxLength={80} required /></Field>
        </div>

        <div className="panel-foot">
          {err && <p role="alert" className="mb-3 text-sm text-red">{err}</p>}
          <button className="btn w-full" disabled={busy || readingImage || Boolean(errors.branding || invalidStart)}>{busy ? t("Publishing...") : t("Publish page")}</button>
          <p className="hint mt-3 text-center">{t("Review your details before publishing. Published pages can’t be edited.")}</p>
        </div>
      </form>
    </div>
  );
}
