import { createHash } from "crypto";
import { db } from "@/lib/db";
import { isSimulator } from "@/lib/mollie";

const BICS: Record<string, string> = { ING: "INGBNL2A", ABN: "ABNANL2A", RABO: "RABONL2U", BUNQ: "BUNQNL2A", REVO: "REVOLT21", ASN: "ASNBNL21" };

// The simulated checkout reports the outcome here, like a bank answering Mollie.
export async function POST(req: Request, { params }: { params: Promise<{ id: string }> }) {
  if (!isSimulator()) return new Response("Not found", { status: 404 });
  const { id } = await params;
  const b = await req.json().catch(() => ({}));
  const status = String(b.status);
  if (!["paid", "failed", "canceled", "expired"].includes(status)) return Response.json({ error: "Bad status" }, { status: 400 });

  let method: string | null = null;
  let details: Record<string, string> | null = null;
  if (status === "paid" && process.env.VERCEL) {
    if (b.method !== "ideal" && b.method !== "creditcard") return Response.json({ error: "Pick a payment method" }, { status: 400 });
    method = b.method;
  } else if (status === "paid") {
    if (b.method === "ideal") {
      const name = String(b.name ?? "").trim();
      const iban = String(b.iban ?? "").replace(/\s+/g, "").toUpperCase();
      if (!name || !/^[A-Z]{2}\d{2}[A-Z0-9]{8,30}$/.test(iban)) return Response.json({ error: "Enter the account holder and a valid-looking IBAN" }, { status: 400 });
      method = "ideal";
      details = { consumerName: name, consumerAccount: iban, consumerBic: BICS[String(b.bank)] ?? "INGBNL2A" };
    } else if (b.method === "creditcard") {
      const holder = String(b.name ?? "").trim();
      const num = String(b.cardNumber ?? "").replace(/\D/g, "");
      if (!holder || num.length < 12) return Response.json({ error: "Enter the card holder and a card number" }, { status: 400 });
      method = "creditcard";
      details = {
        cardHolder: holder, cardNumber: num.slice(-4),
        cardFingerprint: createHash("sha256").update(num).digest("hex").slice(0, 24),
        cardAudience: "consumer", cardLabel: num.startsWith("5") ? "Mastercard" : "Visa", cardCountryCode: "NL", cardSecurity: "3dsecure",
      };
    } else return Response.json({ error: "Pick a payment method" }, { status: 400 });
  }

  const updated = await db.simPayment.updateMany({
    where: { id, status: "open" },
    data: { status, method, details: details ? JSON.stringify(details) : null, paidAt: status === "paid" ? new Date() : null },
  });
  const p = await db.simPayment.findUnique({ where: { id } });
  if (!p) return Response.json({ error: "Not found" }, { status: 404 });

  // Like Mollie: notify the webhook with only the id, the app must fetch the status itself
  if (updated.count && p.webhookUrl) {
    await fetch(p.webhookUrl, { method: "POST", headers: { "Content-Type": "application/x-www-form-urlencoded" }, body: new URLSearchParams({ id: p.id }) })
      .catch((e) => console.error("simulator webhook failed", e));
  }
  return Response.json({ redirect: p.redirectUrl });
}
