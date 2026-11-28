export type DemoEvent = {
  id: string;
  owner: string;
  title: string;
  startsAt: number;
  cancellationHours: number | null;
  refundOnCheckIn: boolean;
  published: boolean;
};

export type DemoGuest = {
  code: string;
  eventId: string;
  name: string;
  paid: boolean;
  checkedInAt: number | null;
  cancelledAt: number | null;
  refund: "none" | "requested" | "refunded" | "review";
};

export const DEMO_HOSTS = {
  alex: "alex@example.com",
  sam: "sam@example.com",
};

const HOUR = 60 * 60 * 1000;

export function createDemo(now: number) {
  const startsAt = now + 7 * 24 * HOUR;
  const events: DemoEvent[] = [
    { id: "launch", owner: "alex", title: "Paris Demo Night", startsAt, cancellationHours: null, refundOnCheckIn: true, published: true },
    { id: "workshop", owner: "alex", title: "Design Workshop", startsAt: startsAt + 24 * HOUR, cancellationHours: 48, refundOnCheckIn: false, published: false },
    { id: "meetup", owner: "sam", title: "Community Meetup", startsAt, cancellationHours: 24, refundOnCheckIn: false, published: true },
  ];
  const guests: DemoGuest[] = [
    makeDemoGuest("launch", "Jamie Example", "DEMO-101"),
    makeDemoGuest("launch", "Jamie Example", "DEMO-102"),
    { ...makeDemoGuest("launch", "Taylor Example", "DEMO-103"), paid: false },
    makeDemoGuest("meetup", "Robin Example", "DEMO-201"),
  ];
  return { events, guests };
}

export function makeDemoGuest(eventId: string, name: string, code: string): DemoGuest {
  return { code, eventId, name, paid: true, checkedInAt: null, cancelledAt: null, refund: "none" };
}

export function cancellationDeadline(event: DemoEvent) {
  return event.cancellationHours === null ? null : event.startsAt - event.cancellationHours * HOUR;
}

export function canCancel(event: DemoEvent, now: number) {
  const deadline = cancellationDeadline(event);
  return event.published && deadline !== null && now < event.startsAt && now <= deadline;
}

export function changeReservation(
  guest: DemoGuest,
  event: DemoEvent,
  action: { type: "check-in"; owner: string } | { type: "cancel"; code: string },
  now: number,
): DemoGuest {
  if (!event.published || guest.eventId !== event.id || !guest.paid || guest.checkedInAt !== null || guest.cancelledAt !== null) return guest;
  if (action.type === "check-in") {
    if (event.owner !== action.owner) return guest;
    return { ...guest, checkedInAt: now, refund: event.refundOnCheckIn ? "requested" : "none" };
  }
  if (action.code !== guest.code || !canCancel(event, now)) return guest;
  return { ...guest, cancelledAt: now, refund: "requested" };
}

export function updateDemoRefund(guest: DemoGuest, event: DemoEvent, owner: string, status: "refunded" | "review"): DemoGuest {
  if (guest.eventId !== event.id || event.owner !== owner || guest.refund !== "requested") return guest;
  return { ...guest, refund: status };
}
