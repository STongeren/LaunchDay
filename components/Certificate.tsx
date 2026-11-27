const HASH = "9f3a1c7e 42b8d0f1 6e2a9c44 b17f0d3e 5c8a2e91 d04b7f26 3e9c1a58 7a2f6d0b 1b8e4c73 f6d29a05 8c3b7e14 2d9f5a6c".split(" ");

export type CertProps = { title: string; subtitle: string; unique: number; raw: number; outside: string; credibility: number };

/** The product's object: a signed Unique Payer Certificate, rendered as a card with a header, a body and a footer. */
export default function Certificate({ title, subtitle, unique, raw, outside, credibility }: CertProps) {
  return (
    <div className="cert" aria-label="Example signed certificate">
      <div className="cert-head">
        <div>
          <p className="label !text-ink/60">Unique payer certificate</p>
          <p className="num mt-1 text-[11px] text-muted">No. 2026-1128-0001</p>
        </div>
        <Seal size={56} />
      </div>
      <div className="cert-body">
        <h3 className="font-display text-3xl font-semibold leading-none sm:text-4xl">{title}</h3>
        <p className="mt-2 text-sm text-muted">{subtitle}</p>
        <dl className="mt-8 grid grid-cols-2 gap-x-6 gap-y-6 sm:grid-cols-4">
          <Num v={unique} l="Unique people" />
          <Num v={raw} l="Payments" />
          <Num v={outside} l="Outside network" />
          <Num v={`${credibility}/100`} l="Credibility" />
        </dl>
        <div className="mt-8 h-1.5 w-full overflow-hidden rounded-full bg-[#ecebe6]" aria-hidden="true">
          <div className="h-full rounded-full bg-green" style={{ width: `${Math.round((unique / Math.max(1, raw)) * 100)}%` }} />
        </div>
        <p className="mt-2 text-xs text-muted">{unique} of {raw} payments came from different people. The rest were merged, not counted twice.</p>
        <dl className="mt-8 grid gap-x-6 gap-y-4 border-t border-line pt-6 text-sm sm:grid-cols-3">
          <Row k="Deposit" v="€1 to €5 per backer, refundable" />
          <Row k="Paid through" v="Mollie, iDEAL and cards" />
          <Row k="Checks" v="Duplicates merged, founder and throwaway emails excluded" />
        </dl>
      </div>
      <div className="cert-foot">
        <p className="num grid grid-cols-3 gap-x-4 gap-y-1 text-[10px] leading-4 text-muted sm:grid-cols-6" aria-hidden="true">
          {HASH.map((h) => <span key={h}>{h}</span>)}
        </p>
        <div className="mt-4 flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between sm:gap-4">
          <p className="label !text-green">Signature valid, Ed25519</p>
          <p className="label">Confirmed by Mollie</p>
        </div>
      </div>
    </div>
  );
}

function Row({ k, v }: { k: string; v: string }) {
  return <div><dt className="label">{k}</dt><dd className="mt-1.5 leading-snug text-ink">{v}</dd></div>;
}

function Num({ v, l }: { v: string | number; l: string }) {
  return <div><dd className="num text-3xl font-semibold leading-none">{v}</dd><dt className="label mt-1.5">{l}</dt></div>;
}

export function Seal({ size = 60 }: { size?: number }) {
  const c = "#1f5c3a";
  return (
    <svg width={size} height={size} viewBox="0 0 64 64" role="img" aria-label="Signed seal">
      <defs><path id="sealpath" d="M32,32 m-24,0 a24,24 0 1,1 48,0 a24,24 0 1,1 -48,0" /></defs>
      <circle cx="32" cy="32" r="30" fill="none" stroke={c} strokeWidth="1" />
      <circle cx="32" cy="32" r="18" fill="none" stroke={c} strokeWidth="0.6" />
      <text fontSize="6.5" fontFamily="var(--font-code), monospace" fill={c} letterSpacing="1.5"><textPath href="#sealpath">SIGNED · ED25519 · PROOF · SIGNED · ED25519 · PROOF ·</textPath></text>
      <text x="32" y="35" textAnchor="middle" fontSize="8" fontFamily="var(--font-code), monospace" fontWeight="600" fill={c}>VALID</text>
    </svg>
  );
}
