import { NextResponse } from "next/server";
import { db } from "@/lib/db";
import { analyse } from "@/lib/signals";

// Public, de-identified live stats for the counter and the board
export async function GET(_req: Request, { params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const c = await db.campaign.findUnique({ where: { slug }, include: { backers: true } });
  if (!c) return NextResponse.json({ error: "Not found" }, { status: 404 });
  const a = analyse(c, c.backers);
  return NextResponse.json({ raw: a.rawPayments, unique: a.uniqueBackers, score: a.score, outsideShare: a.outsideShare },
    { headers: { "Cache-Control": "no-store" } });
}
