import { db } from "@/lib/db";
import { authorised, mollieError, refundJson, simId } from "@/lib/simulator";

// POST /v2/payments/{id}/refunds, as in https://docs.mollie.com/reference/create-refund
export async function POST(req: Request, { params }: { params: Promise<{ id: string }> }) {
  if (!authorised(req)) return mollieError(401, "Unauthorized Request", "Missing authentication, or failed to authenticate");
  const { id } = await params;
  const p = await db.simPayment.findUnique({ where: { id }, include: { refunds: true } });
  if (!p) return mollieError(404, "Not Found", `No payment exists with token ${id}.`);
  if (p.status !== "paid") return mollieError(422, "Unprocessable Entity", "The payment cannot be refunded");

  const b = await req.json().catch(() => ({}));
  const value = b?.amount?.value ?? p.amountValue;
  const already = p.refunds.reduce((s, r) => s + Number(r.amountValue), 0);
  if (!/^\d+\.\d{2}$/.test(value) || Number(value) <= 0 || already + Number(value) > Number(p.amountValue) + 1e-9) {
    return mollieError(422, "Unprocessable Entity", "The refund amount is higher than the amount remaining");
  }
  const r = await db.simRefund.create({ data: { id: simId("re"), paymentId: p.id, amountValue: Number(value).toFixed(2), currency: "EUR" } });
  return Response.json(refundJson(r), { status: 201, headers: { "Content-Type": "application/hal+json" } });
}

export async function GET(req: Request, { params }: { params: Promise<{ id: string }> }) {
  if (!authorised(req)) return mollieError(401, "Unauthorized Request", "Missing authentication, or failed to authenticate");
  const { id } = await params;
  const refunds = await db.simRefund.findMany({ where: { paymentId: id } });
  return Response.json({ count: refunds.length, _embedded: { refunds: refunds.map(refundJson) }, _links: { self: { href: "", type: "application/hal+json" }, previous: null, next: null } },
    { headers: { "Content-Type": "application/hal+json" } });
}
