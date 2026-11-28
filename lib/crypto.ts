import { createHash, createHmac, createPrivateKey, createPublicKey, generateKeyPairSync, sign, verify } from "crypto";
import { existsSync, readFileSync, writeFileSync } from "fs";
import path from "path";

/** Keyed hash so small value spaces (IBANs, emails) can't be brute-forced from the database. */
export function hmac(value: string): string {
  const secret = process.env.HMAC_SECRET;
  if (!secret) throw new Error("HMAC_SECRET missing in .env");
  return createHmac("sha256", secret).update(value).digest("base64url");
}

export const normEmail = (e: string) => e.trim().toLowerCase();
export const normName = (n: string) =>
  n.normalize("NFD").replace(/[̀-ͯ]/g, "").toLowerCase().replace(/[^a-z ]/g, " ").split(/\s+/).filter((w) => w.length > 1).sort().join(" ");
export const normIban = (i: string) => i.replace(/\s+/g, "").toUpperCase();

export const sha256 = (s: string) => createHash("sha256").update(s).digest("hex");

// ed25519 signing key. Online: SIGNING_KEY env var (base64 of the PEM), so every server instance
// uses the same key and old certificates stay valid. Locally: a key file created on first use.
const KEY_FILE = path.join(process.cwd(), ".signing-key.pem");
function privateKey() {
  if (process.env.SIGNING_KEY) return createPrivateKey(Buffer.from(process.env.SIGNING_KEY, "base64").toString("utf8"));
  if (process.env.VERCEL) throw new Error("SIGNING_KEY missing on the server");
  if (!existsSync(KEY_FILE)) {
    const { privateKey } = generateKeyPairSync("ed25519");
    writeFileSync(KEY_FILE, privateKey.export({ type: "pkcs8", format: "pem" }));
  }
  return createPrivateKey(readFileSync(KEY_FILE));
}
export const publicKeyPem = () => createPublicKey(privateKey()).export({ type: "spki", format: "pem" }).toString();
/** Short id of the current public key, stored with each certificate */
export const keyId = () => sha256(publicKeyPem()).slice(0, 12);

export function signHash(hash: string) {
  return sign(null, Buffer.from(hash), privateKey()).toString("base64");
}
export function verifyHash(hash: string, signature: string) {
  try {
    return verify(null, Buffer.from(hash), createPublicKey(privateKey()), Buffer.from(signature, "base64"));
  } catch {
    return false;
  }
}

/** Stable JSON so the same data always gives the same hash. */
export function canonical(obj: unknown): string {
  if (Array.isArray(obj)) return `[${obj.map(canonical).join(",")}]`;
  if (obj && typeof obj === "object") {
    return `{${Object.keys(obj as object).sort().map((k) => `${JSON.stringify(k)}:${canonical((obj as Record<string, unknown>)[k])}`).join(",")}}`;
  }
  return JSON.stringify(obj);
}
