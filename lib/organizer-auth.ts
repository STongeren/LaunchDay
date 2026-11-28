import { createHash, randomBytes, scrypt, timingSafeEqual } from "node:crypto";
import { promisify } from "node:util";
import { cookies } from "next/headers";
import { db } from "./db";

const deriveKey = promisify(scrypt);
const sessionCookie = "proof_organizer";
const maxAge = 7 * 24 * 60 * 60;
const sha256 = (value: string) => createHash("sha256").update(value).digest("hex");

export function organizerAccountsEnabled() {
  const url = process.env.PUBLIC_URL ?? "http://localhost";
  if (process.env.VERCEL || process.env.PROOF_ORGANIZER_ACCOUNTS !== "1" || !URL.canParse(url)) return false;
  const host = new URL(url).hostname;
  return host === "localhost" || host === "127.0.0.1" || host === "[::1]";
}

export async function createPasswordHash(password: string) {
  const salt = randomBytes(16).toString("hex");
  const hash = await deriveKey(password, salt, 64) as Buffer;
  return `${salt}:${hash.toString("hex")}`;
}

export async function verifyPassword(password: string, stored?: string) {
  const [salt, hash] = stored?.split(":") ?? [];
  // Keep the KDF cost similar for existing and unknown email addresses.
  const candidate = await deriveKey(password, salt ?? "00000000000000000000000000000000", 64) as Buffer;
  const expected = hash ? Buffer.from(hash, "hex") : null;
  return Boolean(expected && expected.length === candidate.length && timingSafeEqual(candidate, expected));
}

export async function currentOrganizer() {
  if (!organizerAccountsEnabled()) return null;
  const token = (await cookies()).get(sessionCookie)?.value;
  if (!token || !/^[\w-]{43}$/.test(token)) return null;
  const session = await db.organizerSession.findUnique({
    where: { tokenHash: sha256(token), expiresAt: { gt: new Date() } },
    select: { organizer: { select: { id: true, email: true } } },
  });
  return session?.organizer ?? null;
}

export async function endOrganizerSession() {
  const jar = await cookies();
  const token = jar.get(sessionCookie)?.value;
  if (token && /^[\w-]{43}$/.test(token)) {
    await db.organizerSession.deleteMany({ where: { tokenHash: sha256(token) } });
  }
  jar.delete(sessionCookie);
}

export async function startOrganizerSession(organizerId: string) {
  await endOrganizerSession();
  const token = randomBytes(32).toString("base64url");
  await db.organizerSession.create({
    data: { tokenHash: sha256(token), organizerId, expiresAt: new Date(Date.now() + maxAge * 1000) },
  });
  (await cookies()).set(sessionCookie, token, {
    httpOnly: true, sameSite: "lax", secure: process.env.NODE_ENV === "production", path: "/", maxAge,
  });
}
