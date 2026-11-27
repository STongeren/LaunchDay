import { db } from "@/lib/db";
import { syncBacker } from "@/lib/sync";

export async function POST(req: Request) {
  const form = await req.formData().catch(() => null);
  const id = form?.get("id");
  if (typeof id !== "string" || !/^tr_[A-Za-z0-9]+$/.test(id)) return new Response("ok");
  const b = await db.backer.findUnique({ where: { molliePaymentId: id } });
  if (b) {
    try { await syncBacker(b.id); } catch (e) { console.error(e); return new Response("retry", { status: 500 }); }
  }
  return new Response("ok");
}
