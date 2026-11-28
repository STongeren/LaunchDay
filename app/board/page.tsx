import { getTranslator } from "@/lib/language-server";
import QRCode from "qrcode";
import { db } from "@/lib/db";
import { analyse, FLAG_TEXT } from "@/lib/signals";
import { baseUrl } from "@/lib/mollie";
import { LanguageSwitch } from "@/components/LanguageProvider";
import BoardRefresh from "@/components/BoardRefresh";
import BoardRows, { type Row } from "@/components/BoardRows";
import StageView, { type FeedItem } from "@/components/StageView";

export const dynamic = "force-dynamic";

const hhmm = (d: Date) => d.toISOString().slice(11, 16);
// Short, readable-from-the-back-row versions of each flag
const SHORT: Record<string, string> = {
  duplicate: "same person, counted once",
  self_pay: "the founder paying, not counted",
  disposable_email: "throwaway email, not counted",
  own_network: "founder's own domain",
  shared_network: "same connection as another backer",
  burst: "burst of untracked payments",
};

export default async function Board({ searchParams }: { searchParams: Promise<{ focus?: string }> }) {
  const t = await getTranslator();
  const { focus } = await searchParams;

  // Stage view for one campaign
  if (focus) {
    const c = await db.campaign.findUnique({ where: { slug: focus }, include: { backers: true } });
    if (c) {
      const a = analyse(c, c.backers);
      const url = `${baseUrl()}/c/${c.slug}?src=room`;
      const qr = await QRCode.toDataURL(url, { margin: 1, width: 640 });
      const feed: FeedItem[] = [...a.groups]
        .sort((x, y) => +y.firstAt - +x.firstAt)
        .map((g) => ({
          id: g.ids.join("-") + g.payments,
          at: hhmm(g.firstAt),
          bad: g.flags.length > 0,
          text: g.flags.length
            ? `${g.payments} ${t(g.payments === 1 ? "payment" : "payments")}: ${t(SHORT[g.flags.includes("self_pay") ? "self_pay" : g.flags.includes("disposable_email") ? "disposable_email" : g.flags[0]] ?? FLAG_TEXT[g.flags[0]])}`
            : t("New backer via {source}", { source: t(g.source) }),
        }));
      return (
        <div className="fixed inset-0 z-50 overflow-hidden bg-stage px-[5vw] py-[5vh] text-white">
          <div className="absolute right-[5vw] top-[2vh] z-10 rounded bg-paper p-1"><LanguageSwitch /></div>
          <BoardRefresh every={1500} />
          <StageView title={c.slug === "proof" ? t(c.title) : c.title} qr={qr} url={url} unique={a.uniqueBackers} raw={a.rawPayments} feed={feed} />
        </div>
      );
    }
  }

  const campaigns = await db.campaign.findMany({ where: { onBoard: true, hidden: false }, include: { backers: true } });
  const rows: Row[] = campaigns
    .map((c) => { const a = analyse(c, c.backers); return { slug: c.slug, title: c.title, seller: c.sellerName, unique: a.uniqueBackers, score: a.score, pinned: c.slug === "proof" }; })
    .sort((x, y) => Number(y.pinned) - Number(x.pinned) || y.unique - x.unique);
  const total = rows.reduce((s, r) => s + r.unique, 0);
  const qr = await QRCode.toDataURL(`${baseUrl()}/new`, { margin: 1, width: 320 });

  return (
    <div className="fixed inset-0 z-50 overflow-auto bg-stage px-[4vw] py-[4vh] text-white">
      <div className="mb-3 flex justify-end"><div className="rounded bg-paper p-1"><LanguageSwitch /></div></div>
      <BoardRefresh every={3000} />
      <div className="grid gap-[4vw] lg:grid-cols-[1fr_auto]">
        <div>
          <p className="label !text-white/50">{t("Launch Day / live")}</p>
          <h1 className="font-display text-[8vh] leading-none">{t("Demand Board")}</h1>
          <p className="mt-[1vh] text-[2.4vh] text-white/70">
            {t("{teams} teams, {backers} unique backers. Ranked by verified people, not signups.", { teams: rows.length, backers: total })}
          </p>
          <div className="mt-[3vh]"><BoardRows rows={rows} /></div>
        </div>
        <aside className="flex flex-col items-start lg:items-end">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={qr} alt={t("QR code to create a page")} className="aspect-square h-[26vh] bg-white p-[1vh]" />
          <p className="mt-[1.5vh] max-w-[26vh] text-[2.2vh] leading-snug lg:text-right">{t("Get your team on the board")}</p>
          <p className="num mt-[0.5vh] text-[1.6vh] text-white/50">{baseUrl().replace(/^https?:\/\//, "")}/new</p>
        </aside>
      </div>
    </div>
  );
}
