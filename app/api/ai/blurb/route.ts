import { NextResponse } from "next/server";
import { aiEnabled, writeBlurb } from "@/lib/ai";
import { getLanguage } from "@/lib/language-server";

export const dynamic = "force-dynamic";

// GPT tightens the founder's one-liner. Without a key it says so, and the form keeps working by hand.
export async function POST(req: Request) {
  const b = await req.json().catch(() => null);
  const title = String(b?.title ?? "").trim();
  const rough = String(b?.blurb ?? "").trim();
  if (!title && !rough) return NextResponse.json({ error: "Type a product name or a rough sentence first" }, { status: 400 });
  if (!aiEnabled()) return NextResponse.json({ error: "AI writing is off until the OpenAI key is set" }, { status: 503 });
  const out = await writeBlurb(title || "Untitled product", rough || title, await getLanguage());
  if (!out) return NextResponse.json({ error: "GPT didn't answer in time. Try once more or write it yourself" }, { status: 502 });
  return NextResponse.json(out);
}
