"use client";
import { useTranslator } from "@/components/LanguageProvider";
import { useEffect, useState } from "react";

const enc = new TextEncoder();
const hex = (b: ArrayBuffer) => [...new Uint8Array(b)].map((x) => x.toString(16).padStart(2, "0")).join("");
const b64 = (s: string) => Uint8Array.from(atob(s), (c) => c.charCodeAt(0));
const pemToDer = (pem: string) => b64(pem.replace(/-----[^-]+-----/g, "").replace(/\s+/g, ""));

/** Checks hash and Ed25519 signature in the visitor's own browser, independent of our server's verdict. */
async function check(payload: string, signature: string, publicKeyPem: string) {
  const hash = hex(await crypto.subtle.digest("SHA-256", enc.encode(payload)));
  try {
    const key = await crypto.subtle.importKey("spki", pemToDer(publicKeyPem), { name: "Ed25519" }, false, ["verify"]);
    const ok = await crypto.subtle.verify("Ed25519", key, b64(signature), enc.encode(hash));
    return { hash, sig: ok ? "valid" : "invalid" } as const;
  } catch {
    return { hash, sig: "unsupported" } as const;
  }
}

export function BrowserVerdict({ payload, signature, publicKeyPem }: { payload: string; signature: string; publicKeyPem: string }) {
  const t = useTranslator();
  const [r, setR] = useState<"checking" | "valid" | "invalid" | "unsupported">("checking");
  useEffect(() => { check(payload, signature, publicKeyPem).then((x) => setR(x.sig)); }, [payload, signature, publicKeyPem]);
  const text = { checking: "Checking the signature in your browser...", valid: "Your browser checked the signature itself: valid.", invalid: "Your browser says the signature does NOT match.", unsupported: "Your browser can't check Ed25519 itself; the server check above still applies." }[r];
  return <p className={`mt-1 text-xs ${r === "invalid" ? "font-medium text-red" : "text-muted"}`}>{t(text)}</p>;
}

// Edit the signed data and watch the check fail: the demo moment
export default function TamperCheck({ payload, signature, publicKeyPem }: { payload: string; signature: string; publicKeyPem: string }) {
  const t = useTranslator();
  const [text, setText] = useState(payload);
  const [result, setResult] = useState<"" | "match" | "mismatch">("");
  async function run() {
    const r = await check(text, signature, publicKeyPem);
    setResult(r.sig === "valid" ? "match" : "mismatch");
  }
  return (
    <div className="mt-2 space-y-2">
      <textarea className="num h-44 text-xs" value={text} onChange={(e) => { setText(e.target.value); setResult(""); }} />
      <div className="flex flex-wrap items-center gap-3">
        <button type="button" className="btn" onClick={run}>{t("Check signature")}</button>
        <button type="button" className="btn-ghost" onClick={() => { setText(payload); setResult(""); }}>{t("Reset")}</button>
        {result === "match" && <span className="font-medium text-green">{t("Signature valid: untouched")}</span>}
        {result === "mismatch" && <span className="font-medium text-red">{t("Signature fails: this data was altered")}</span>}
      </div>
    </div>
  );
}
