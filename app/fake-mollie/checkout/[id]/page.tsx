import { notFound } from "next/navigation";
import { db } from "@/lib/db";
import { isSimulator } from "@/lib/mollie";
import SimCheckout from "@/components/SimCheckout";

export const dynamic = "force-dynamic";

export default async function Checkout({ params }: { params: Promise<{ id: string }> }) {
  if (!isSimulator()) notFound();
  const { id } = await params;
  const p = await db.simPayment.findUnique({ where: { id } });
  if (!p) notFound();
  return (
    <div className="mx-auto max-w-md pt-4">
      <p className="text-xs font-semibold tracking-wide text-amber">LOCAL MOLLIE SIMULATOR, NOT REAL MOLLIE</p>
      <div className="mt-3 rounded-md border border-line bg-white p-5">
        <p className="text-sm text-muted">{p.description}</p>
        <p className="num mt-1 text-4xl font-semibold">€{p.amountValue}</p>
        <p className="num mt-1 text-xs text-muted">{p.id}</p>
        {p.status === "open" ? <div className="mt-5"><SimCheckout id={p.id} /></div> : <p className="mt-5 text-sm">This payment is already {p.status}.</p>}
      </div>
    </div>
  );
}
