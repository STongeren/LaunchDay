import { getTranslator } from "@/lib/language-server";
import Link from "next/link";
import { notFound } from "next/navigation";
import { db } from "@/lib/db";
import { publicKeyPem, sha256, verifyHash } from "@/lib/crypto";
import { analyse } from "@/lib/signals";
import TamperCheck, { BrowserVerdict } from "@/components/TamperCheck";
import CopyButton from "@/components/CopyButton";
import ProofStrip from "@/components/ProofStrip";
import { baseUrl } from "@/lib/mollie";
import InvestorSummary, { SummarySkeleton } from "@/components/InvestorSummary";
import { Suspense } from "react";

export const dynamic = "force-dynamic";

type P = {
  campaign: { slug?: string; title: string; seller: string; depositEUR: number; priceEUR: number };
  generatedAt: string; dataSource: string[]; rawPayments: number; uniqueBackers: number; outsideNetworkShare: number;
  visitToBackerConversion: number; sources: Record<string, number>; credibilityScore: number; refunds: number;
  scoreBreakdown?: { reason: string; points: number }[]; flags: Record<string, number>; timeline: string[]; method: string;
};

const SOURCE_TEXT: Record<string, string> = { simulation: "local Mollie simulator", "mollie-test": "Mollie test mode", "mollie-live": "Mollie live payments", none: "no payments yet" };

export default async function Verify({ params }: { params: Promise<{ id: string }> }) {
  const t = await getTranslator();
  const { id } = await params;
  const s = await db.snapshot.findUnique({ where: { id }, include: { campaign: { include: { backers: true } } } });
  if (!s) notFound();
  const valid = sha256(s.payload) === s.hash && verifyHash(s.hash, s.signature);
  const p: P = JSON.parse(s.payload);
  const live = !p.dataSource.includes("mollie-test") && !p.dataSource.includes("simulation");
  const now = analyse(s.campaign, s.campaign.backers);
  const since = { backers: now.uniqueBackers - p.uniqueBackers, refunds: now.refunds - p.refunds };
  const pem = publicKeyPem();

  return (
    <div className="max-w-3xl space-y-10 pt-2">
      <div className={`border p-4 ${valid ? "border-green bg-white" : "border-red bg-white"}`}>
        <p className={`font-medium ${valid ? "text-green" : "text-red"}`}>{valid ? t("Signature valid. These numbers are exactly what Proof measured.") : t("Signature invalid. This certificate was altered.")}</p>
        <BrowserVerdict payload={s.payload} signature={s.signature} publicKeyPem={pem} />
        <p className="hint">{t("Signed ")}{p.generatedAt.slice(0, 16).replace("T", " ")}{t(" UTC from ")}{p.dataSource.map((d) => t(SOURCE_TEXT[d] ?? d)).join(", ")}.{!live && t(" During the hackathon no real money moves; the counting works the same with live payments.")}</p>
      </div>

      <div>
        <p className="label">{t("Unique payer certificate")}</p>
        <h1 className="font-display mt-2 text-6xl leading-none">{p.campaign.slug === "proof" ? t(p.campaign.title) : p.campaign.title}</h1>
        <p className="mt-2 text-muted">{t("by {seller} / {deposit} deposit on a {price} product", { seller: p.campaign.slug === "proof" ? t(p.campaign.seller) : p.campaign.seller, deposit: t.money(p.campaign.depositEUR * 100), price: t.money(p.campaign.priceEUR * 100) })}</p>
        <div className="mt-6"><ProofStrip unique={p.uniqueBackers} /></div>
      </div>

      <Suspense fallback={<SummarySkeleton />}>
        <InvestorSummary input={{ title: p.campaign.title, unique: p.uniqueBackers, raw: p.rawPayments, outsideShare: p.outsideNetworkShare, score: p.credibilityScore, conversion: p.visitToBackerConversion, visits: 0, refunds: p.refunds, sources: p.sources, breakdown: p.scoreBreakdown ?? [], mode: p.dataSource.join(",") }} />
      </Suspense>

      <div className="grid gap-px border border-line bg-line sm:grid-cols-4">
        {[[p.uniqueBackers, t("Unique people")], [p.rawPayments, t("Payments")], [t.percent(p.outsideNetworkShare), t("Outside founder network")], [`${p.credibilityScore}/100`, t("Credibility")]].map(([v, l]) => (
          <div key={String(l)} className="bg-white p-4"><div className="num text-3xl font-semibold">{v}</div><div className="label mt-1">{l}</div></div>
        ))}
      </div>

      {(since.backers !== 0 || since.refunds !== 0) && (
        <p className="border-l-2 border-ink pl-3 text-sm">{t("Since this certificate: ")}{since.backers >= 0 ? "+" : ""}{since.backers}{t(" unique backers, ")}{since.refunds}{t(" refunds (live, unsigned).")}</p>
      )}

      <div className="grid gap-8 text-sm sm:grid-cols-2">
        <div>
          <h2 className="label">{t("Why the score is ")}{p.credibilityScore}</h2>
          <ul className="mt-2 divide-y divide-line border-y border-line">
            {(p.scoreBreakdown ?? []).map((b) => <li key={b.reason} className="flex justify-between gap-4 py-1.5"><span>{t.reason(b.reason)}</span><span className="num text-red">{b.points}</span></li>)}
            {!(p.scoreBreakdown ?? []).length && <li className="py-1.5 text-muted">{t("No deductions.")}</li>}
          </ul>
        </div>
        <div>
          <h2 className="label">{t("Where backers came from")}</h2>
          <ul className="mt-2 divide-y divide-line border-y border-line">
            {Object.entries(p.sources).map(([k, v]) => <li key={k} className="flex justify-between py-1.5"><span>{t(k)}</span><span className="num">{v}</span></li>)}
            {!Object.keys(p.sources).length && <li className="py-1.5 text-muted">{t("None yet")}</li>}
          </ul>
        </div>
      </div>

      <p className="text-sm"><span className="label mr-2">{t("Method")}</span>{t(p.method)}{t(" Visit-to-backer conversion: ")}{t.percent(p.visitToBackerConversion)}. <Link href="/how" className="underline">{t("How we count")}</Link></p>

      <div className="flex flex-wrap gap-2">
        <CopyButton text={`${baseUrl()}/verify/${s.id}`} label={t("Copy certificate link")} />
        {p.campaign.slug && <Link href={`/c/${p.campaign.slug}`} className="btn-ghost !min-h-9 !px-3 !py-1 text-xs">{t("Open live page")}</Link>}
      </div>

      <details className="border-t border-line pt-4 text-sm">
        <summary className="cursor-pointer font-medium">{t("Check it yourself")}</summary>
        <p className="mt-2 text-muted">{t("This is the exact data that was signed. Change any character, then check: the Ed25519 signature will fail.")}</p>
        <TamperCheck payload={s.payload} signature={s.signature} publicKeyPem={pem} />
        <p className="label mt-4">{t("Public key")}</p>
        <pre className="num mt-1 overflow-x-auto bg-white p-2 text-xs">{pem}</pre>
      </details>
    </div>
  );
}
