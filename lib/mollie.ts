import createMollieClient from "@mollie/api-client";

/**
 * Three ways to run:
 * - MOLLIE_API_KEY=test_...  real Mollie test mode (official @mollie/api-client)
 * - MOLLIE_API_KEY=live_...  real Mollie, real money
 * - MOLLIE_SIMULATOR=1       local simulator that answers exactly like the Mollie API (app/fake-mollie).
 *   The official client only talks HTTPS with public CAs, so for the simulator a small adapter
 *   with the same methods sends the same requests over plain HTTP. App code is identical.
 */
export const simulatorKey = () => process.env.MOLLIE_SIMULATOR_SECRET
  ?? (process.env.VERCEL ? "" : "test_localsimulatorlocalsimulator00");
// The Mollie key comes from MOLLIE_API_KEY only
export const mollieKey = () => (process.env.MOLLIE_API_KEY ?? "").trim();
export const isSimulator = () => process.env.MOLLIE_SIMULATOR === "1" && Boolean(simulatorKey()) && !/^(test|live)_/.test(mollieKey());
export const hasMollie = () => isSimulator() || /^(test|live)_/.test(mollieKey());
export const hasEventTestPayments = () => isSimulator() || mollieKey().startsWith("test_");
export const baseUrl = () => process.env.PUBLIC_URL
  ?? (process.env.VERCEL_URL ? `https://${process.env.VERCEL_URL}` : "http://localhost:3334");
export const isLocal = () => /localhost|127\.0\.0\.1/.test(baseUrl());

type Amount = { currency: string; value: string };
export type MolliePayment = {
  id: string; mode: "test" | "live"; status: string; metadata: unknown; details?: Record<string, string> | null;
  amount: Amount; getCheckoutUrl(): string | null;
};
type MollieLike = {
  payments: {
    create(p: { amount: Amount; description: string; redirectUrl: string; webhookUrl?: string; metadata?: unknown; locale?: "fr_FR" }): Promise<MolliePayment>;
    get(id: string): Promise<MolliePayment>;
  };
  paymentRefunds: { create(p: { paymentId: string; amount: Amount }): Promise<{ id: string; status: string }> };
};

async function simCall(path: string, init?: RequestInit) {
  const r = await fetch(`${baseUrl()}/fake-mollie/v2/${path}`, {
    ...init,
    headers: { Authorization: `Bearer ${simulatorKey()}`, Accept: "application/hal+json", "Content-Type": "application/json" },
    cache: "no-store",
  });
  const json = await r.json();
  if (!r.ok) throw new Error(`Mollie simulator ${r.status}: ${json.detail}`);
  return json;
}
const withCheckout = (p: Record<string, unknown>) =>
  ({ ...p, getCheckoutUrl: () => (p._links as { checkout?: { href: string } })?.checkout?.href ?? null }) as unknown as MolliePayment;

const simClient: MollieLike = {
  payments: {
    create: async (p) => withCheckout(await simCall("payments", { method: "POST", body: JSON.stringify(p) })),
    get: async (id) => withCheckout(await simCall(`payments/${encodeURIComponent(id)}`)),
  },
  paymentRefunds: {
    create: async ({ paymentId, amount }) => simCall(`payments/${encodeURIComponent(paymentId)}/refunds`, { method: "POST", body: JSON.stringify({ amount }) }),
  },
};

export const mollie = (): MollieLike =>
  isSimulator() ? simClient : (createMollieClient({ apiKey: mollieKey() }) as unknown as MollieLike);

export const mollieMode = () =>
  isSimulator() ? "simulation" : mollieKey().startsWith("live_") ? "mollie-live" : "mollie-test";

// The simulator can call our webhook locally; real Mollie cannot reach localhost
export const sendWebhook = () => isSimulator() || !isLocal();

export const eur = (c: number) => `€${(c / 100).toFixed(2)}`;
export const mollieAmount = (c: number) => ({ currency: "EUR", value: (c / 100).toFixed(2) });
