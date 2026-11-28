import Link from "next/link";
import { getTranslator } from "@/lib/language-server";

export default async function NotFound() {
  const t = await getTranslator();
  return (
    <section className="mx-auto max-w-xl py-24 text-center">
      <p className="label">404</p>
      <h1 className="font-display mt-3 text-4xl">{t("We couldn't find that page.")}</h1>
      <p className="mt-4 text-muted">{t("The link may be old or incomplete. Start again from the home page.")}</p>
      <Link href="/" className="btn mt-8">{t("Go to home")}</Link>
    </section>
  );
}
