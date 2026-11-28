import { Temporal } from "@js-temporal/polyfill";
import type { Language } from "./language";

export const EVENT_TIME_ZONES = [
  "Europe/Paris", "Europe/Amsterdam", "Europe/London", "Europe/Berlin", "Europe/Madrid",
  "Europe/Rome", "Europe/Zurich", "Europe/Stockholm", "Europe/Athens", "UTC",
  "America/New_York", "America/Chicago", "America/Denver", "America/Los_Angeles",
  "America/Toronto", "America/Sao_Paulo", "Africa/Johannesburg", "Asia/Dubai",
  "Asia/Kolkata", "Asia/Singapore", "Asia/Tokyo", "Australia/Sydney", "Pacific/Auckland",
] as const;

export const DEFAULT_EVENT_TIME_ZONE = EVENT_TIME_ZONES[0];

export function calendarDate(value: unknown) {
  if (typeof value !== "string" || !/^\d{4}-\d{2}-\d{2}$/.test(value)) return null;
  try {
    return Temporal.PlainDate.from(value);
  } catch {
    return null;
  }
}

export function eventStart(date: unknown, time: unknown, timeZone: unknown) {
  const day = calendarDate(date);
  if (!day || typeof time !== "string" || !/^\d{2}:\d{2}$/.test(time)) return null;
  if (typeof timeZone !== "string" || !EVENT_TIME_ZONES.some((zone) => zone === timeZone)) return null;

  try {
    const local = day.toPlainDateTime(Temporal.PlainTime.from(time));
    return new Date(local.toZonedDateTime(timeZone, { disambiguation: "reject" }).epochMilliseconds);
  } catch {
    return null;
  }
}

export function todayIn(timeZone = "UTC") {
  return Temporal.Now.plainDateISO(timeZone).toString();
}

export function formatEventStart(startAt: Date, timeZone: string, language: Language) {
  return new Intl.DateTimeFormat(language === "fr" ? "fr-FR" : "en-GB", {
    dateStyle: "medium", timeStyle: "short", timeZone,
  }).format(startAt);
}

export function formatDeliveryDate(value: string, language: Language) {
  const day = calendarDate(value);
  if (!day) return value;
  return day.toLocaleString(language === "fr" ? "fr-FR" : "en-GB", { dateStyle: "long" });
}
