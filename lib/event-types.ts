export const EVENT_TYPES = {
  event: "Event",
  workshop: "Workshop",
  meetup: "Meetup",
  conference: "Conference",
  launch: "Launch event",
  hackathon: "Hackathon",
  other: "Other",
} as const;

export const MAX_CUSTOM_EVENT_TYPE_LENGTH = 60;

export function isEventType(value: unknown): value is keyof typeof EVENT_TYPES {
  return typeof value === "string" && Object.hasOwn(EVENT_TYPES, value);
}

export function eventTypeLabel(event: { eventType: string | null; customEventType: string | null }, t: (message: string) => string) {
  if (event.eventType === "other" && event.customEventType) return event.customEventType;
  return isEventType(event.eventType) && event.eventType !== "other" ? t(EVENT_TYPES[event.eventType]) : t("Event reservation");
}
