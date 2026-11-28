import { randomBytes } from "crypto";
import type { SimPayment, SimRefund } from "@prisma/client";
import { baseUrl, isSimulator, simulatorKey } from "./mollie";

export const simId = (prefix: string) => `${prefix}_${randomBytes(8).toString("base64url").replace(/[-_]/g, "x")}`;

export function authorised(req: Request) {
  return isSimulator() && req.headers.get("authorization") === `Bearer ${simulatorKey()}`;
}

/** Error body in Mollie's format (application/hal+json) */
export function mollieError(status: number, title: string, detail: string) {
  return Response.json({ status, title, detail, _links: { documentation: { href: "https://docs.mollie.com/overview/handling-errors", type: "text/html" } } },
    { status, headers: { "Content-Type": "application/hal+json" } });
}

const api = () => `${baseUrl()}/fake-mollie/v2`;

/** Payment object shaped like GET /v2/payments/{id} */
export function paymentJson(p: SimPayment & { refunds?: SimRefund[] }) {
  const refunded = (p.refunds ?? []).reduce((s, r) => s + Number(r.amountValue), 0);
  const isPaid = p.status === "paid";
  return {
    resource: "payment",
    id: p.id,
    mode: "test",
    createdAt: p.createdAt.toISOString(),
    amount: { value: p.amountValue, currency: p.currency },
    description: p.description,
    method: p.method,
    metadata: JSON.parse(p.metadata),
    status: p.status,
    ...(isPaid ? { paidAt: p.paidAt?.toISOString(), amountRefunded: { value: refunded.toFixed(2), currency: p.currency }, amountRemaining: { value: (Number(p.amountValue) - refunded).toFixed(2), currency: p.currency } } : {}),
    isCancelable: false,
    expiresAt: new Date(+p.createdAt + 15 * 60_000).toISOString(),
    profileId: "pfl_simulator",
    sequenceType: "oneoff",
    redirectUrl: p.redirectUrl,
    webhookUrl: p.webhookUrl,
    ...(p.details ? { details: JSON.parse(p.details) } : {}),
    _links: {
      self: { href: `${api()}/payments/${p.id}`, type: "application/hal+json" },
      ...(p.status === "open" ? { checkout: { href: `${baseUrl()}/fake-mollie/checkout/${p.id}`, type: "text/html" } } : {}),
      documentation: { href: "https://docs.mollie.com/reference/get-payment", type: "text/html" },
    },
  };
}

export function refundJson(r: SimRefund) {
  return {
    resource: "refund",
    id: r.id,
    mode: "test",
    amount: { value: r.amountValue, currency: r.currency },
    status: r.status,
    createdAt: r.createdAt.toISOString(),
    description: "",
    paymentId: r.paymentId,
    _links: {
      self: { href: `${api()}/payments/${r.paymentId}/refunds/${r.id}`, type: "application/hal+json" },
      payment: { href: `${api()}/payments/${r.paymentId}`, type: "application/hal+json" },
    },
  };
}
