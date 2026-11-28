"use client";
import { useLanguage, useTranslator } from "@/components/LanguageProvider";
import CampaignBrandingImage from "@/components/CampaignBrandingImage";
import { BRANDING_TYPES, MAX_BRANDING_BYTES, type BrandingStyle } from "@/lib/campaign-branding";
import { DEFAULT_EVENT_TIME_ZONE, EVENT_TIME_ZONES, eventStart, formatEventStart, todayIn } from "@/lib/campaign-schedule";
import { EVENT_TYPES, MAX_CUSTOM_EVENT_TYPE_LENGTH } from "@/lib/event-types";
import Link from "next/link";
import { useState } from "react";

type F = {
  reservationType: string; customEventType: string;
  title: string; blurb: string; price: string; deposit: string;
  deliveryDate: string; eventDate: string; eventTime: string; timeZone: string;
  sellerName: string; founderEmail: string; founderIban: string; onBoard: boolean;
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
    reservationType: "event", customEventType: "", title: "", blurb: "", price: "0", deposit: "5",
    deliveryDate: "", eventDate: "", eventTime: "", timeZone: DEFAULT_EVENT_TIME_ZONE,
    sellerName: "", founderEmail: "", founderIban: "", onBoard: true,
  });
  const [brandingStyle, setBrandingStyle] = useState<BrandingStyle>("logo");
  const [branding, setBranding] = useState<{ name: string; src: string } | null>(null);
  const [readingImage, setReadingImage] = useState(false);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [err, setErr] = useState("");
  const [busy, setBusy] = useState(false);
  const [done, setDone] = useState<{ slug: string; link?: string } | null>(null);
  const [copied, setCopied] = useState(false);
  const [aiBusy, setAiBusy] = useState(false);
  const [aiNote, setAiNote] = useState("");
  const event = f.reservationType !== "startup";
  const freeEvent = event && /^0+(?:[.,]0{1,2})?$/.test(f.price.trim());
  const startsAt = event ? eventStart(f.eventDate, f.eventTime, f.timeZone) : null;
  const invalidStart = event && f.eventDate && f.eventTime && (!startsAt || startsAt.getTime() <= Date.now());

  async function writeWithGpt() {
    setAiBusy(true); setAiNote("");
    const r = await fetch("/api/ai/blurb", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ title: f.title, blurb: f.blurb }) }).catch(() => null);
    const d = r ? await r.json().catch(() => ({})) : {};
    setAiBusy(false);
    if (d.blurb) { setF((x) => ({ ...x, blurb: d.blurb })); setAiNote(t("GPT tightened it. Edit anything you like.")); }
    else setAiNote(t(d.error ?? "GPT is not reachable right now."));
  }
  const set = (k: keyof F) => (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement>) => {
    const { value } = e.target;
    setF((current) => ({ ...current, [k]: value }));
    setErrors((current) => ({ ...current, [k]: "",
      ...(k === "eventTime" || k === "timeZone" ? { eventDate: "" } : {}),
      ...(k === "price" ? { deposit: "" } : {}),
    }));
  };

  function changeReservationType(e: React.ChangeEvent<HTMLSelectElement>) {
    const reservationType = e.target.value;
    setF((current) => {
      const changingMode = (current.reservationType === "startup") !== (reservationType === "startup");
      return { ...current, reservationType, price: changingMode ? (reservationType === "startup" ? "" : "0") : current.price };
    });
    setErr("");
    setErrors((current) => ({ ...current, reservationType: "", price: "", deposit: "" }));
  }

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
        kind: event ? "event" : "startup",
        eventType: event ? f.reservationType : undefined,
        customEventType: f.reservationType === "other" ? f.customEventType : undefined,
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
        <h1 className="font-display text-5xl font-semibold leading-[0.95] tracking-tight">{t("Create a pre-order page")}</h1>
        <p className="mt-5 max-w-sm text-muted">{t("Share a page where people can reserve with a small deposit.")}</p>
        <dl className="mt-6 max-w-sm space-y-4 border-t border-line pt-5 text-sm">
          <div>
            <dt className="font-semibold">{t("Validate startup demand")}</dt>
            <dd className="mt-1 text-muted">{t("Take pre-orders for a new product and show investors how many people committed.")}</dd>
          </div>
          <div>
            <dt className="font-semibold">{t("Take event reservations")}</dt>
            <dd className="mt-1 text-muted">{t("Collect deposits for a workshop, meetup or launch so you can plan for attendance.")}</dd>
          </div>
        </dl>
      </section>

      <form onSubmit={submit} className="panel">
        <div className="panel-head">
          <h2 className="font-display text-lg font-semibold">{t("Page details")}</h2>
          <p className="label">{t("Mollie checkout included")}</p>
        </div>
        <div className="panel-body space-y-5">
          <Field id="reservationType" label={t("What are you taking reservations for?")} error={errors.reservationType && t(errors.reservationType)}>
            <div className="relative">
              <select
                id="reservationType"
                value={f.reservationType}
                onChange={changeReservationType}
                className="appearance-none pr-10! text-ink focus:ring-2 focus:ring-ink/20 focus:outline-none"
              >
                <optgroup label={t("Event types")}>
                  {Object.entries(EVENT_TYPES).map(([value, label]) => <option key={value} value={value}>{t(label)}</option>)}
                </optgroup>
                <option value="startup">{t("Startup pre-order")}</option>
              </select>
              <span aria-hidden="true" className="pointer-events-none absolute right-4 top-1/2 h-2 w-2 -translate-y-2 rotate-45 border-b border-r border-current text-muted" />
            </div>
          </Field>
          {f.reservationType === "other" && (
            <Field id="customEventType" label={t("Your event type")} error={errors.customEventType && t(errors.customEventType)}>
              <input id="customEventType" value={f.customEventType} onChange={set("customEventType")} placeholder={t("e.g. Community dinner")} maxLength={MAX_CUSTOM_EVENT_TYPE_LENGTH} required />
            </Field>
          )}
          <Field id="title" label={t(event ? "Event name" : "Product name")} error={errors.title && t(errors.title)}>
            <input id="title" value={f.title} onChange={set("title")} placeholder={t(event ? "Paris Design Night" : "Smart bike bell")} maxLength={80} required />
          </Field>
          <Field id="blurb" label={t("Short description (optional)")} hint={aiNote || t("Tell people what they’re reserving and who it’s for.")}>
            <textarea id="blurb" rows={2} value={f.blurb} onChange={set("blurb")} maxLength={400} />
            {!event && <button type="button" onClick={writeWithGpt} disabled={aiBusy} className="btn-ghost mt-2 !min-h-0 !py-1.5 text-xs">{aiBusy ? t("GPT is writing...") : t("Tighten it with GPT")}</button>}
          </Field>
          {event ? (
            <fieldset className="space-y-3 rounded-lg border border-line px-4 pb-4">
              <legend className="px-1 text-sm font-medium">{t("When does the event start?")}</legend>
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
          ) : (
            <Field id="deliveryDate" label={t("Expected delivery date")} error={errors.deliveryDate && t(errors.deliveryDate)}>
              <input id="deliveryDate" type="date" min={todayIn()} value={f.deliveryDate} onChange={set("deliveryDate")} required />
            </Field>
          )}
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
          <h2 className="font-display text-lg font-semibold">{t("Price and deposit")}</h2>
          <div className="grid grid-cols-2 gap-4">
            <Field id="price" label={t(event ? "Ticket price (€)" : "Full price (€)")} error={errors.price && t(errors.price)} hint={event ? t("Enter €0 for a free event.") : undefined}><input id="price" inputMode="decimal" value={f.price} onChange={set("price")} placeholder={event ? "0" : "25"} required /></Field>
            <Field id="deposit" label={t("Deposit (€)")} error={errors.deposit && t(errors.deposit)}><input id="deposit" inputMode="decimal" value={f.deposit} onChange={set("deposit")} required /></Field>
          </div>
          <p className="hint">{t(freeEvent
            ? "Guests leave a refundable deposit. The simulator returns it in full when you check them in."
            : "People pay the deposit when they reserve. It counts toward the full price.")}</p>
        </div>

        <div className="panel-body space-y-5 border-t border-line">
          <div>
            <h2 className="font-display text-lg font-semibold">{t("Host or seller details")}</h2>
            <p className="hint">{t("Your name is public. Your optional email and IBAN help Proof identify payments from your own team.")}</p>
          </div>
          <Field id="seller" label={t("Public host or seller name")} error={errors.sellerName && t(errors.sellerName)}><input id="seller" value={f.sellerName} onChange={set("sellerName")} maxLength={80} required /></Field>
          <div className="grid gap-4 sm:grid-cols-2">
            <Field id="femail" label={t("Your email (optional)")}><input id="femail" type="email" value={f.founderEmail} onChange={set("founderEmail")} autoComplete="email" /></Field>
            <Field id="fiban" label={t("Your IBAN (optional)")}><input id="fiban" value={f.founderIban} onChange={set("founderIban")} /></Field>
          </div>
          {!event && <label className="flex cursor-pointer items-start gap-3 text-sm !font-normal text-ink">
            <input type="checkbox" className="!min-h-0 !w-5 mt-0.5 !shadow-none" checked={f.onBoard} onChange={(e) => setF({ ...f, onBoard: e.target.checked })} />
            <span>{t("Show my page on the Launch Day Demand Board")}</span>
          </label>}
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
