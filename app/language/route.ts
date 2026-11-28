import { NextRequest, NextResponse } from "next/server";
import { languageCookie } from "@/lib/language";

export async function POST(request: NextRequest) {
  const fields = await request.formData();
  const language = fields.get("language");
  if (language !== "en" && language !== "fr") return new Response(null, { status: 400 });

  const referer = request.headers.get("referer");
  let current = "/";
  if (referer && URL.canParse(referer)) {
    const previous = new URL(referer);
    if (previous.host === request.headers.get("host") && !previous.pathname.startsWith("//")) current = previous.pathname + previous.search;
  }
  const returnTo = fields.get("returnTo");
  if (typeof returnTo === "string" && returnTo.startsWith("/") && !returnTo.startsWith("//") && !returnTo.includes("\\")) {
    const location = new URL(returnTo, request.url);
    if (!location.pathname.startsWith("//")) current = location.pathname + location.search + location.hash;
  }

  const response = new NextResponse(null, { status: 303, headers: { Location: current } });
  response.cookies.set(languageCookie, language, {
    path: "/",
    maxAge: 365 * 24 * 60 * 60,
    sameSite: "lax",
    httpOnly: true,
    secure: request.nextUrl.protocol === "https:",
  });
  return response;
}
