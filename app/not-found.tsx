import Link from "next/link";
import { getTranslator } from "@/lib/language-server";

export default async function NotFound() {
  const t = await getTranslator();
  return (
    <section className="py-16">
      <h1 className="font-display text-4xl">{t("Page not found")}</h1>
      <Link href="/" className="mt-6 inline-block underline">{t("Back to home")}</Link>
    </section>
  );
}
