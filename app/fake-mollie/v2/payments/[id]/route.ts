import { db } from "@/lib/db";
import { authorised, mollieError, paymentJson } from "@/lib/simulator";

// GET /v2/payments/{id}
export async function GET(req: Request, { params }: { params: Promise<{ id: string }> }) {
  if (!authorised(req)) return mollieError(401, "Unauthorized Request", "Missing authentication, or failed to authenticate");
  const { id } = await params;
  const p = await db.simPayment.findUnique({ where: { id }, include: { refunds: true } });
  if (!p) return mollieError(404, "Not Found", `No payment exists with token ${id}.`);
  return Response.json(paymentJson(p), { headers: { "Content-Type": "application/hal+json" } });
}
