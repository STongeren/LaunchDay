import { db } from "@/lib/db";
import { authorised, mollieError, paymentJson, simId } from "@/lib/simulator";

// POST /v2/payments, as in https://docs.mollie.com/reference/create-payment
export async function POST(req: Request) {
  if (!authorised(req)) return mollieError(401, "Unauthorized Request", "Missing authentication, or failed to authenticate");
  const b = await req.json().catch(() => null);
  const value = b?.amount?.value;
  if (!b || typeof value !== "string" || !/^\d+\.\d{2}$/.test(value) || b.amount.currency !== "EUR") {
    return mollieError(422, "Unprocessable Entity", "The amount is invalid");
  }
  if (Number(value) < 0.01) return mollieError(422, "Unprocessable Entity", "The amount is lower than the minimum");
  if (typeof b.description !== "string" || !b.description) return mollieError(422, "Unprocessable Entity", "The description is invalid");
  if (typeof b.redirectUrl !== "string") return mollieError(422, "Unprocessable Entity", "The redirect URL is invalid");

  const p = await db.simPayment.create({
    data: {
      id: simId("tr"),
      amountValue: value,
      currency: "EUR",
      description: b.description.slice(0, 255),
      redirectUrl: b.redirectUrl,
      webhookUrl: typeof b.webhookUrl === "string" ? b.webhookUrl : null,
      metadata: JSON.stringify(b.metadata ?? null),
    },
  });
  return Response.json(paymentJson(p), { status: 201, headers: { "Content-Type": "application/hal+json" } });
}
