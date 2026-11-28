import { getTranslator } from "@/lib/language-server";
import { notFound } from "next/navigation";
import { db } from "@/lib/db";
import { isSimulator } from "@/lib/mollie";
import SimCheckout from "@/components/SimCheckout";

export const dynamic = "force-dynamic";

export default async function Checkout({ params }: { params: Promise<{ id: string }> }) {
  const t = await getTranslator();
  if (!isSimulator()) notFound();
  const { id } = await params;
  const p = await db.simPayment.findUnique({ where: { id } });
  if (!p) notFound();
  return (
    <div className="mx-auto max-w-md pt-4">
      <p className="inline-block rounded-md bg-amber-soft px-3 py-2 text-xs font-semibold tracking-wide text-amber">{t("MOLLIE PAYMENT SIMULATION")}</p>
      <div className="panel mt-3 p-5">
        <p className="text-sm text-muted">{p.description}</p>
        <p className="num mt-1 text-4xl font-semibold">{t.money(Math.round(Number(p.amountValue) * 100))}</p>
        <p className="num mt-1 text-xs text-muted">{p.id}</p>
        <p className="mt-4 rounded-lg border border-line bg-tint p-3 text-sm text-muted">
          <strong className="block text-brand">{t("Proof never holds your money.")}</strong>
          {t("This is a simulation. No money is reserved or charged.")}
        </p>
        {p.status === "open" ? <div className="mt-5"><SimCheckout id={p.id} showPayerFields={!process.env.VERCEL} /></div> : <p className="mt-5 text-sm">{t("This payment is already ")}{t(p.status)}.</p>}
      </div>
    </div>
  );
}
