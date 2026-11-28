import { NextResponse } from "next/server";
import { randomBytes } from "crypto";
import { db } from "@/lib/db";
import { hmac, normEmail, normIban, normName } from "@/lib/crypto";
import { ipPrefix } from "@/lib/signals";
import { getLanguage } from "@/lib/language-server";
import { translator } from "@/lib/language";
import { baseUrl, hasEventTestPayments, hasMollie, isSimulator, mollie, mollieAmount, mollieMode, sendWebhook } from "@/lib/mollie";

export async function POST(req: Request, { params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const c = await db.campaign.findUnique({ where: { slug }, include: { event: true } });
  if (!c) return NextResponse.json({ error: "Not found" }, { status: 404 });
  if (c.event && c.event.startAt.getTime() <= Date.now()) return NextResponse.json({ error: "Reservations are closed for this event." }, { status: 409 });
  if (c.event?.refundOnCheckIn && !isSimulator()) return NextResponse.json({ error: "Refundable check-in deposits are available in the simulator." }, { status: 409 });
  if (c.event && !hasEventTestPayments()) return NextResponse.json({ error: "Event deposits are only available in test mode." }, { status: 409 });
  if (!hasMollie()) return NextResponse.json({ error: "Payments are not configured (no Mollie key and simulator off)" }, { status: 503 });

  const b = await req.json().catch(() => ({}));
  const email = normEmail(String(b?.email ?? ""));
  const guestName = typeof b?.guestName === "string" ? b.guestName.trim() : "";
  if (!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(email)) return NextResponse.json({ error: "Enter a valid email" }, { status: 400 });
  if (c.event && (!guestName || guestName.length > 80)) return NextResponse.json({ error: "Enter the name for your reservation." }, { status: 400 });
  const source = String(b.source ?? "direct").replace(/[^a-z0-9_-]/gi, "").slice(0, 24) || "direct";

  // Only in real Mollie TEST mode: Mollie returns the same canned payer for everyone,
  // so the buyer may type a stand-in name and account. Ignored in live mode and in the simulator.
  const mode = mollieMode();
  const allowDemo = mode === "mollie-test";
  const demoName = allowDemo ? String(b.demoName ?? "").trim() : "";
  const demoIban = allowDemo ? String(b.demoIban ?? "").trim() : "";

  const ip = (req.headers.get("x-forwarded-for") ?? "").split(",")[0].trim() || null;
  const prefix = ipPrefix(ip);

  const backer = await db.backer.create({
    data: {
      campaignId: c.id,
      emailKey: hmac(email),
      emailDomain: email.split("@")[1],
      nameKey: demoName ? hmac(normName(demoName)) : null,
      accountKey: demoIban ? hmac(normIban(demoIban)) : null,
      ipKey: prefix ? hmac(prefix) : null,
      source,
      mode,
      refundToken: randomBytes(18).toString("base64url"),
      ...(c.event && { reservation: { create: {
        guestName,
        code: randomBytes(8).toString("hex").toUpperCase().match(/.{4}/g)!.join("-"),
      } } }),
    },
  });

  try {
    const language = await getLanguage();
    const t = translator(language);
    const payment = await mollie().payments.create({
      amount: mollieAmount(c.depositCents),
      description: t("Deposit: {title}", { title: c.slug === "proof" ? t(c.title) : c.title }),
      ...(language === "fr" ? { locale: "fr_FR" as const } : {}),
      redirectUrl: `${baseUrl()}/c/${c.slug}/thanks?b=${backer.id}&t=${backer.refundToken}`,
      ...(sendWebhook() ? { webhookUrl: `${baseUrl()}/api/webhook` } : {}),
      metadata: { backerId: backer.id, campaignId: c.id },
    });
    await db.backer.update({ where: { id: backer.id }, data: { molliePaymentId: payment.id } });
    return NextResponse.json({ checkoutUrl: payment.getCheckoutUrl() });
  } catch {
    console.error("Mollie checkout could not be started");
    await db.backer.update({ where: { id: backer.id }, data: { status: "failed" } });
    return NextResponse.json({ error: "Payment could not be started" }, { status: 502 });
  }
}
