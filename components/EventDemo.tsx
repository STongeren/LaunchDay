"use client";

import { useEffect, useState } from "react";
import { useLanguage, useTranslator } from "@/components/LanguageProvider";
import { formatEventStart } from "@/lib/campaign-schedule";
import { canCancel, cancellationDeadline, changeReservation, createDemo, DEMO_HOSTS, makeDemoGuest, updateDemoRefund, type DemoGuest } from "@/lib/event-demo";

const STORAGE_KEY = "proof-event-demo-v1";
const ZONE = "Europe/Paris";
type Demo = ReturnType<typeof createDemo>;
type Host = keyof typeof DEMO_HOSTS;

export default function EventDemo({ now }: { now: number }) {
  const t = useTranslator();
  const language = useLanguage();
  const format = (time: number) => formatEventStart(new Date(time), ZONE, language);
  const [demo, setDemo] = useState<Demo | null>(null);
  const [view, setView] = useState<"host" | "guest">("host");
  const [account, setAccount] = useState<Host>("alex");
  const [login, setLogin] = useState<{ account: Host; expiresAt: number } | null>(null);
  const [loginExpired, setLoginExpired] = useState(false);
  const [host, setHost] = useState<Host | null>(null);
  const [hostEventId, setHostEventId] = useState("");
  const [guestEventId, setGuestEventId] = useState("launch");
  const [query, setQuery] = useState("");
  const [cutoff, setCutoff] = useState("48");
  const [customHours, setCustomHours] = useState("");
  const [guestName, setGuestName] = useState("");
  const [guestCode, setGuestCode] = useState<string | null>(null);
  const [clock, setClock] = useState<"early" | "deadline" | "late">("early");

  useEffect(() => {
    let stored: Demo | null = null;
    try { stored = JSON.parse(localStorage.getItem(STORAGE_KEY) ?? "null"); } catch {}
    setDemo(stored ?? createDemo(now));
  }, [now]);

  useEffect(() => {
    if (demo) {
      try { localStorage.setItem(STORAGE_KEY, JSON.stringify(demo)); } catch {}
    }
  }, [demo]);

  if (!demo) return <p className="py-10">{t("Loading the event demo…")}</p>;

  const ownEvents = demo.events.filter((event) => event.owner === host);
  const hostEvent = ownEvents.find((event) => event.id === hostEventId) ?? ownEvents[0];
  const publishedEvents = demo.events.filter((event) => event.published);
  const guestEvent = publishedEvents.find((event) => event.id === guestEventId) ?? publishedEvents[0];
  const guest = demo.guests.find((entry) => entry.code === guestCode);
  const deadline = cancellationDeadline(guestEvent);
  const guestNow = deadline === null ? now : deadline + (clock === "early" ? -60_000 : clock === "late" ? 60_000 : 0);
  const hoursText = cutoff === "custom" ? customHours : cutoff;
  const hours = /^\d+$/.test(hoursText) && Number(hoursText) <= 8760 ? Number(hoursText) : null;
  const hostGuests = demo.guests.filter((entry) => entry.eventId === hostEvent?.id);
  const matchedGuests = hostGuests.filter((entry) =>
    !query.trim() || `${entry.name} ${entry.code}`.toLowerCase().includes(query.trim().toLowerCase())
  );
  const refundLabels = {
    none: "No refund requested",
    requested: "Refund requested",
    refunded: "Refunded",
    review: "Refund needs review",
  } as const;

  function updateGuest(code: string, update: (entry: DemoGuest) => DemoGuest) {
    setDemo((current) => current && ({ ...current, guests: current.guests.map((entry) => entry.code === code ? update(entry) : entry) }));
  }

  function selectHostEvent(id: string) {
    setHostEventId(id);
    setQuery("");
    setCutoff("48");
    setCustomHours("");
  }

  function publishEvent() {
    if (!hostEvent || hours === null || hostEvent.published) return;
    setDemo((current) => current && ({
      ...current,
      events: current.events.map((event) => event.id === hostEvent.id && event.owner === host && !event.published
        ? { ...event, published: true, cancellationHours: hours } : event),
    }));
  }

  function takeReservation(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const name = guestName.trim();
    if (!name || guestNow >= guestEvent.startsAt) return;
    const code = `DEMO-${crypto.randomUUID().slice(0, 8).toUpperCase()}`;
    setDemo((current) => current && ({ ...current, guests: [...current.guests, makeDemoGuest(guestEvent.id, name, code)] }));
    setGuestCode(code);
    setGuestName("");
  }

  return (
    <div className="mx-auto max-w-5xl space-y-7 pb-16 pt-5 md:pt-10">
      <header className="flex flex-wrap items-start justify-between gap-5 border-b border-line pb-6">
        <div>
          <p className="label mb-2">{t("Local interactive prototype")}</p>
          <h1 className="font-display text-4xl font-semibold tracking-tight md:text-5xl">{t("Event reservations")}</h1>
          <p className="mt-3 max-w-xl text-muted">{t("Try host access, guest check-in and cancellations with fictional data. Emails and payments are simulated.")}</p>
        </div>
        <button className="btn-ghost" onClick={() => {
          setDemo(createDemo(now)); setHost(null); setLogin(null); setLoginExpired(false); setAccount("alex"); selectHostEvent(""); setGuestEventId("launch");
          setGuestName(""); setGuestCode(null); setClock("early"); setView("host");
        }}>{t("Reset demo")}</button>
      </header>

      <nav aria-label={t("Demo views")} className="flex flex-wrap gap-2">
        <button className={view === "host" ? "btn" : "btn-ghost"} aria-pressed={view === "host"} onClick={() => setView("host")}>{t("Host dashboard")}</button>
        <button className={view === "guest" ? "btn" : "btn-ghost"} aria-pressed={view === "guest"} onClick={() => setView("guest")}>{t("Guest reservation")}</button>
      </nav>

      {view === "host" && (!host || !hostEvent ? (
        <section className="panel max-w-lg space-y-4 p-5 md:p-6">
          <h2 className="font-display text-2xl font-semibold">{t("My events")}</h2>
          <p className="text-sm text-muted">{t("Choose a fictional host and open a one-time link in the demo inbox.")}</p>
          <div>
            <label htmlFor="demo-account">{t("Demo account")}</label>
            <select id="demo-account" value={account} onChange={(e) => { setAccount(e.target.value as Host); setLogin(null); }}>
              {Object.entries(DEMO_HOSTS).map(([id, email]) => <option key={id} value={id}>{email}</option>)}
            </select>
          </div>
          <button className="btn" onClick={() => {
            setLoginExpired(false);
            setLogin({ account, expiresAt: Date.now() + 5 * 60 * 1000 });
          }}>{t("Send demo sign-in link")}</button>
          {loginExpired && <p role="alert" className="text-sm text-red">{t("The sign-in link expired. Send a new one.")}</p>}
          {login && <div className="space-y-2 rounded-lg border border-line bg-paper p-4">
            <p className="label">{t("Simulated inbox")}</p>
            <button className="text-sm font-semibold underline" onClick={() => {
              setLogin(null);
              if (Date.now() > login.expiresAt) { setLoginExpired(true); return; }
              selectHostEvent("");
              setHost(login.account);
            }}>{t("Open one-time sign-in link")}</button>
          </div>}
        </section>
      ) : (
        <section className="space-y-5">
          <div className="panel flex flex-wrap items-end justify-between gap-4 p-5">
            <div className="min-w-52 flex-1">
              <label htmlFor="host-event">{t("My events")}</label>
              <select id="host-event" value={hostEvent.id} onChange={(e) => selectHostEvent(e.target.value)}>
                {ownEvents.map((event) => <option key={event.id} value={event.id}>{event.title}</option>)}
              </select>
            </div>
            <p className="text-sm text-muted">{DEMO_HOSTS[host]}</p>
            <button className="btn-ghost" onClick={() => { setHost(null); setLogin(null); }}>{t("Sign out")}</button>
          </div>

          <div className="panel space-y-3 p-5">
            <h2 className="font-display text-xl font-semibold">{t("Cancellation policy")}</h2>
            <p className="text-sm text-muted">{t("Event starts")} · {format(hostEvent.startsAt)} · {ZONE}</p>
            {hostEvent.published ? (
              <p className="text-sm">{hostEvent.cancellationHours === null
                ? t("This demo event refunds the €3 deposit at check-in.")
                : t("Published deadline: {date}", { date: format(cancellationDeadline(hostEvent)!) })}</p>
            ) : (
              <>
                <div className="grid gap-3 sm:grid-cols-2">
                  <div>
                    <label htmlFor="demo-cutoff">{t("Cancel before the event")}</label>
                    <select id="demo-cutoff" value={cutoff} onChange={(e) => setCutoff(e.target.value)}>
                      {[24, 48, 72].map((value) => <option value={value} key={value}>{t("{hours} hours", { hours: value })}</option>)}
                      <option value="0">{t("Until the event starts")}</option>
                      <option value="custom">{t("Custom hours")}</option>
                    </select>
                  </div>
                  {cutoff === "custom" && <div>
                    <label htmlFor="demo-hours">{t("Hours before start")}</label>
                    <input id="demo-hours" type="number" min="0" max="8760" step="1" value={customHours} onChange={(e) => setCustomHours(e.target.value)} />
                  </div>}
                </div>
                {hours !== null && <p className="hint">{t("Cancellation deadline: {date}", { date: format(cancellationDeadline({ ...hostEvent, cancellationHours: hours })!) })}</p>}
                <button className="btn" disabled={hours === null} onClick={publishEvent}>{t("Publish demo event")}</button>
              </>
            )}
          </div>

          <div className="panel space-y-4 p-5">
            <div className="flex flex-wrap items-end justify-between gap-3">
              <div>
                <h2 className="font-display text-2xl font-semibold">{t("Private guest list")}</h2>
                <p className="hint">{t("{paid} confirmed · {checkedIn} checked in", {
                  paid: hostGuests.filter((entry) => entry.paid && !entry.cancelledAt).length,
                  checkedIn: hostGuests.filter((entry) => entry.checkedInAt !== null).length,
                })}</p>
              </div>
              <div>
                <label htmlFor="demo-search">{t("Search by name or booking code")}</label>
                <input id="demo-search" type="search" value={query} onChange={(e) => setQuery(e.target.value)} />
              </div>
            </div>
            <ul className="divide-y divide-line border-t border-line">
              {matchedGuests.map((entry) => (
                <li key={entry.code} className="flex flex-wrap items-start justify-between gap-4 py-4">
                  <div>
                    <p className="break-all font-medium">{entry.name}</p>
                    <p className="num text-xs text-muted">{entry.code}</p>
                    <p className="mt-2 text-sm">{t(entry.cancelledAt ? "Cancelled" : entry.checkedInAt ? "Checked in" : entry.paid ? "Not checked in" : "Payment pending")}
                      {entry.checkedInAt && <> · {format(entry.checkedInAt)}</>}</p>
                    <p className="hint" aria-live="polite">{t(refundLabels[entry.refund])}</p>
                  </div>
                  <div className="flex flex-wrap gap-2">
                    {entry.refund === "requested" ? (
                      <>
                        <button className="btn-ghost" onClick={() => updateGuest(entry.code, (item) => updateDemoRefund(item, hostEvent, host, "refunded"))}>{t("Simulate refund confirmation")}</button>
                        <button className="btn-ghost" onClick={() => updateGuest(entry.code, (item) => updateDemoRefund(item, hostEvent, host, "review"))}>{t("Simulate refund error")}</button>
                      </>
                    ) : (
                      <button disabled={!entry.paid || Boolean(entry.checkedInAt || entry.cancelledAt)}
                        className="btn" aria-label={`${t(hostEvent.refundOnCheckIn ? "Check in and request €3 refund" : "Check in")} ${entry.code}`}
                        onClick={() => updateGuest(entry.code, (item) => changeReservation(item, hostEvent, { type: "check-in", owner: host }, Date.now()))}
                      >{t(hostEvent.refundOnCheckIn ? "Check in and request €3 refund" : "Check in")}</button>
                    )}
                  </div>
                </li>
              ))}
              {matchedGuests.length === 0 && <li className="py-4 text-sm text-muted">{t("No matching reservations.")}</li>}
            </ul>
          </div>
        </section>
      ))}

      {view === "guest" && (
        <section className="panel max-w-2xl space-y-4 p-5 md:p-6">
          <h2 className="font-display text-2xl font-semibold">{t(guest ? "Reservation confirmation" : "Try a €3 reservation")}</h2>
          <div>
            <label htmlFor="demo-guest-event">{t("Event")}</label>
            <select id="demo-guest-event" value={guestEvent.id} onChange={(e) => { setGuestEventId(e.target.value); setGuestCode(null); setClock("early"); }}>
              {publishedEvents.map((event) => <option key={event.id} value={event.id}>{event.title}</option>)}
            </select>
          </div>
          <p className="text-sm text-muted">{t("Event starts")} · {format(guestEvent.startsAt)} · {ZONE}</p>
          {deadline === null ? <p className="text-sm">{t("The €3 test deposit is refunded at check-in.")}</p> : (
            <>
              <p className="text-sm">{t("Cancellation deadline: {date}", { date: format(deadline) })} · {ZONE}</p>
              <div>
                <label htmlFor="demo-clock">{t("Demo clock")}</label>
                <select id="demo-clock" value={clock} onChange={(e) => setClock(e.target.value as typeof clock)}>
                  <option value="early">{t("Before the deadline")}</option>
                  <option value="deadline">{t("At the deadline")}</option>
                  <option value="late">{t("After the deadline")}</option>
                </select>
              </div>
              {!canCancel(guestEvent, guestNow) && <p className="text-sm text-muted">{t("The deadline has passed. Contact the host to discuss cancellation.")}</p>}
            </>
          )}
          {guest ? (
            <div className="space-y-2 rounded-lg border border-line bg-paper p-4">
              <p className="label">{t("Booking code")}</p>
              <p className="num text-lg">{guest.code}</p>
              <p className="text-sm" aria-live="polite">{t(guest.cancelledAt ? "Cancelled" : guest.checkedInAt ? "Checked in" : "Test deposit confirmed")} · {t(refundLabels[guest.refund])}</p>
              {deadline !== null && !guest.checkedInAt && !guest.cancelledAt && <button className="btn-ghost" disabled={!canCancel(guestEvent, guestNow)} onClick={() => {
                if (guestCode) updateGuest(guestCode, (item) => changeReservation(item, guestEvent, { type: "cancel", code: guestCode }, guestNow));
              }}>{t("Cancel and request refund")}</button>}
            </div>
          ) : (
            <form className="space-y-3" onSubmit={takeReservation}>
              <div>
                <label htmlFor="demo-guest-name">{t("Fictional name for check-in")}</label>
                <input id="demo-guest-name" value={guestName} maxLength={80} required onChange={(e) => setGuestName(e.target.value)} />
              </div>
              <button className="btn" disabled={!guestName.trim() || guestNow >= guestEvent.startsAt}>{t("Simulate €3 deposit")}</button>
            </form>
          )}
        </section>
      )}
    </div>
  );
}
