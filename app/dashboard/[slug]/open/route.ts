import { NextResponse } from "next/server";
import { db } from "@/lib/db";
import { adminCookie, cookieOptions, sameToken } from "@/lib/admin";

// The saved dashboard link: sets the cookie on this device, then sends you on without the key in the URL
export async function GET(req: Request, { params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const key = new URL(req.url).searchParams.get("key") ?? undefined;
  const c = await db.campaign.findUnique({ where: { slug } });
  if (!c || !sameToken(key, c.adminToken)) return new NextResponse("This dashboard link is not valid.", { status: 404 });
  const res = NextResponse.redirect(new URL(`/dashboard/${slug}`, req.url), 303);
  res.cookies.set(adminCookie(slug), c.adminToken, cookieOptions);
  res.headers.set("Referrer-Policy", "no-referrer");
  return res;
}
