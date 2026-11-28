import type { Backer, Campaign } from "@prisma/client";

// Small built-in list for the prototype. For Saturday: the full CC0 list from
// github.com/disposable-email-domains/disposable-email-domains
const DISPOSABLE = new Set([
  "10minutemail.com", "tempmail.com", "temp-mail.org", "guerrillamail.com", "mailinator.com", "yopmail.com",
  "trashmail.com", "sharklasers.com", "getnada.com", "dispostable.com", "maildrop.cc", "throwawaymail.com",
  "fakeinbox.com", "mintemail.com", "mohmal.com", "emailondeck.com", "tempinbox.com", "burnermail.io",
  "spamgourmet.com", "mytemp.email", "tempmailo.com", "minuteinbox.com", "inboxkitten.com", "mailnesia.com",
]);
const FREEMAIL = new Set(["gmail.com", "hotmail.com", "outlook.com", "live.nl", "yahoo.com", "icloud.com", "proton.me", "protonmail.com", "ziggo.nl", "kpnmail.nl"]);

export type Flag = "self_pay" | "duplicate" | "disposable_email" | "own_network" | "burst" | "shared_network";
export const FLAG_TEXT: Record<Flag, string> = {
  self_pay: "Paid by the founder (name or bank account matches)",
  duplicate: "Same person paid more than once",
  disposable_email: "Throwaway email address",
  own_network: "Same email domain as the founder",
  burst: "Part of a burst of payments within minutes",
  shared_network: "Same internet connection as another backer",
};

export type Group = { ids: string[]; payments: number; source: string; firstAt: Date; flags: Flag[]; counted: boolean };

export function analyse(campaign: Campaign, all: Backer[]) {
  const paid = all.filter((b) => b.status === "paid").sort((a, b) => +a.createdAt - +b.createdAt);

  // Union-find: two payments are the same person if they share email, bank account, card or payer name
  const parent = new Map<string, string>(paid.map((b) => [b.id, b.id]));
  const find = (x: string): string => (parent.get(x) === x ? x : (parent.set(x, find(parent.get(x)!)), parent.get(x)!));
  const seen = new Map<string, string>();
  for (const b of paid) {
    for (const k of [`e:${b.emailKey}`, b.accountKey && `a:${b.accountKey}`, b.cardKey && `c:${b.cardKey}`, b.nameKey && `n:${b.nameKey}`]) {
      if (!k) continue;
      const other = seen.get(k);
      if (other) parent.set(find(b.id), find(other));
      else seen.set(k, b.id);
    }
  }
  const byRoot = new Map<string, Backer[]>();
  for (const b of paid) byRoot.set(find(b.id), [...(byRoot.get(find(b.id)) ?? []), b]);

  // Payments per /24 network, across different people. Backers who came in via the room link are skipped:
  // at an event everyone shares the venue wifi, so a shared network there means nothing.
  const ipPeople = new Map<string, Set<string>>();
  for (const b of paid) if (b.ipKey && b.source !== "room") ipPeople.set(b.ipKey, (ipPeople.get(b.ipKey) ?? new Set()).add(find(b.id)));

  const groups: Group[] = [];
  for (const [root, list] of byRoot) {
    const flags = new Set<Flag>();
    if (list.length > 1) flags.add("duplicate");
    if (list.some((b) => b.nameKey === campaign.founderNameKey || (campaign.founderAccountKey && b.accountKey === campaign.founderAccountKey))) flags.add("self_pay");
    if (list.every((b) => DISPOSABLE.has(b.emailDomain))) flags.add("disposable_email");
    if (campaign.founderEmailDomain && !FREEMAIL.has(campaign.founderEmailDomain) && list.some((b) => b.emailDomain === campaign.founderEmailDomain)) flags.add("own_network");
    if (list.some((b) => b.ipKey && (ipPeople.get(b.ipKey)?.size ?? 0) > 1)) flags.add("shared_network");
    // burst: 5+ different people within 3 minutes, all arriving without a source (no share link).
    // A real crowd scanning a QR code in a room arrives together but via a tracked link, so it is not flagged.
    const t = +list[0].createdAt;
    const near = paid.filter((x) => Math.abs(+x.createdAt - t) < 3 * 60_000);
    const nearPeople = new Set(near.map((x) => find(x.id)));
    const untracked = near.filter((x) => x.source === "direct").length / Math.max(1, near.length);
    if (nearPeople.size >= 5 && untracked >= 0.8 && list[0].source === "direct") flags.add("burst");
    groups.push({
      ids: list.map((b) => b.id), payments: list.length, source: list[0].source, firstAt: list[0].createdAt,
      flags: [...flags], counted: !flags.has("self_pay") && !flags.has("disposable_email"),
    });
    void root;
  }

  const counted = groups.filter((g) => g.counted);
  const outside = counted.filter((g) => !g.flags.includes("own_network") && !g.flags.includes("shared_network"));
  const sources: Record<string, number> = {};
  for (const g of counted) sources[g.source] = (sources[g.source] ?? 0) + 1;

  // Credibility: start at 100 and subtract for each kind of doubt, weighted by how much of the demand it touches
  const share = (f: Flag) => (groups.length ? groups.filter((g) => g.flags.includes(f)).length / groups.length : 0);
  const topSource = Math.max(0, ...Object.values(sources)) / Math.max(1, counted.length);
  const weights: [Flag, number, string][] = [
    ["self_pay", 60, "payments by the founder"],
    ["disposable_email", 40, "throwaway email addresses"],
    ["duplicate", 25, "people who paid more than once"],
    ["own_network", 15, "backers from the founder's own domain"],
    ["shared_network", 15, "backers on the same connection"],
    ["burst", 15, "untracked bursts of payments"],
  ];
  const breakdown: { reason: string; points: number }[] = [];
  for (const [f, w, reason] of weights) {
    const n = groups.filter((g) => g.flags.includes(f)).length;
    const pts = Math.round(w * share(f));
    if (pts > 0) breakdown.push({ reason: `${n} of ${groups.length} ${reason}`, points: -pts });
  }
  if (counted.length >= 5 && topSource > 0.8) breakdown.push({ reason: "most backers came from one single source", points: -10 });
  const score = Math.max(0, 100 + breakdown.reduce((s, b) => s + b.points, 0));

  const visits = campaign.visits;
  return {
    rawPayments: paid.length,
    uniqueBackers: counted.length,
    outsideNetwork: outside.length,
    outsideShare: counted.length ? Math.round((outside.length / counted.length) * 100) : 0,
    conversion: visits ? Math.round((counted.length / visits) * 1000) / 10 : 0,
    visits,
    committedCents: counted.length * campaign.depositCents,
    sources,
    score,
    breakdown,
    groups,
    refunds: all.filter((b) => b.status === "refunded").length,
  };
}

export function ipPrefix(ip: string | null): string | null {
  if (!ip) return null;
  const v4 = ip.match(/(\d+\.\d+\.\d+)\.\d+/);
  if (v4) return v4[1];
  return ip.split(":").slice(0, 4).join(":"); // IPv6 /64
}
