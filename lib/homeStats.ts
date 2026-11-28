import { db } from "./db";
import { analyse, FLAG_TEXT } from "./signals";

export type FeedItem = { id: string; text: string; at: string; bad: boolean };
export type HomeStats = {
  unique: number; raw: number; teams: number; credibility: number; outside: number;
  times: string[]; teamNames: string[]; feed: FeedItem[]; sample: boolean;
};

const SAMPLE_TEAMS = ["Proof", "Nightshift", "Kelp Labs", "Ferro", "Plainsight", "Oatly for Cats", "Trace", "Mondrian Audio"];
const SAMPLE_FEED: [string, boolean][] = [
  ["Proof: iDEAL payment confirmed by Mollie", false],
  ["Kelp Labs: same card paid twice, merged into one person", true],
  ["Ferro: backer outside the founder's network", false],
  ["Nightshift: paid by the founder, not counted", true],
  ["Trace: certificate signed, Ed25519", false],
  ["Plainsight: throwaway email, not counted", true],
  ["Mondrian Audio: deposit refunded in one click", false],
  ["Proof: 100% of demand from outside the network", false],
];

/** Live numbers for the homepage. When nothing has happened yet, labelled example numbers are used so the design can be judged. */
export async function homeStats(translate: (message: string) => string): Promise<HomeStats> {
  const cs = await db.campaign.findMany({ where: { onBoard: true, hidden: false }, include: { backers: true }, orderBy: { createdAt: "asc" } });
  let unique = 0, raw = 0, scoreSum = 0, outsideSum = 0;
  const times: string[] = [];
  const feed: FeedItem[] = [];
  for (const c of cs) {
    const a = analyse(c, c.backers);
    unique += a.uniqueBackers; raw += a.rawPayments; scoreSum += a.score; outsideSum += a.outsideShare;
    for (const g of a.groups) {
      const at = g.firstAt.toISOString();
      if (g.counted) times.push(at);
      const bad = g.flags.filter((f) => f !== "own_network" && f !== "shared_network");
      if (bad.length) feed.push({ id: g.ids[0], text: `${c.title}: ${translate(FLAG_TEXT[bad[0]]).toLowerCase()}`, at, bad: true });
      else if (g.counted) feed.push({ id: g.ids[0], text: `${c.title}: ${translate("payment confirmed by Mollie")}`, at, bad: false });
    }
  }
  if (unique > 0) {
    feed.sort((a, b) => (a.at < b.at ? 1 : -1));
    return {
      unique, raw, teams: cs.length, credibility: Math.round(scoreSum / Math.max(1, cs.length)), outside: Math.round(outsideSum / Math.max(1, cs.length)),
      times: times.sort().slice(-8), teamNames: cs.map((c) => c.title.split(/[:–—]/)[0].trim()), feed: feed.slice(0, 10).map((f) => ({ ...f, at: hhmm(f.at) })), sample: false,
    };
  }
  const now = Date.now();
  const t = (i: number) => new Date(now - (8 - i) * 4 * 60_000).toISOString();
  return {
    unique: 47, raw: 52, teams: 8, credibility: 91, outside: 100,
    times: Array.from({ length: 8 }, (_, i) => t(i)),
    teamNames: padTeams(cs.map((c) => c.title)),
    feed: SAMPLE_FEED.map(([text, bad], i) => {
      const separator = text.indexOf(": ");
      return { id: `s${i}`, text: text.slice(0, separator + 2) + translate(text.slice(separator + 2)), at: hhmm(t(i)), bad };
    }),
    sample: true,
  };
}

export const hhmm = (iso: string) => iso.slice(11, 16);

/** Short team names for the strip; before the first backer, real teams are padded with example names so the strip is never one name on repeat. */
function padTeams(titles: string[]) {
  const short = titles.map((t) => t.split(/[:–—]/)[0].trim()).filter(Boolean);
  const extra = SAMPLE_TEAMS.filter((n) => !short.some((s) => s.toLowerCase() === n.toLowerCase()));
  return [...short, ...extra].slice(0, Math.max(8, short.length));
}
