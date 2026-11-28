import { cookies } from "next/headers";
import { timingSafeEqual } from "crypto";
import { db } from "./db";

export const adminCookie = (slug: string) => `proof_admin_${slug}`;

export function sameToken(a: string | undefined, b: string) {
  if (!a) return false;
  const x = Buffer.from(a), y = Buffer.from(b);
  return x.length === y.length && timingSafeEqual(x, y);
}

/** The campaign if this browser holds its dashboard cookie, else null */
export async function campaignForAdmin(slug: string) {
  const c = await db.campaign.findUnique({ where: { slug } });
  if (!c) return null;
  const jar = await cookies();
  return sameToken(jar.get(adminCookie(slug))?.value, c.adminToken) ? c : null;
}

export const cookieOptions = { httpOnly: true, secure: process.env.NODE_ENV === "production", sameSite: "lax" as const, path: "/", maxAge: 60 * 60 * 24 * 180 };
