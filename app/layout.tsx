import { getLanguage } from "@/lib/language-server";
import { translator } from "@/lib/language";
import { LanguageProvider, LanguageSwitch } from "@/components/LanguageProvider";
import type { Metadata } from "next";
import { Inter_Tight, Inter, JetBrains_Mono } from "next/font/google";
import Link from "next/link";
import "./globals.css";

const display = Inter_Tight({ variable: "--font-display", subsets: ["latin"], weight: ["500", "600", "700"] });
const body = Inter({ variable: "--font-body", subsets: ["latin"] });
const code = JetBrains_Mono({ variable: "--font-code", subsets: ["latin"] });

export async function generateMetadata(): Promise<Metadata> {
  const t = translator(await getLanguage());
  return { title: "Proof", description: t("Waitlists lie. Pre-orders don't. Verified demand for founders, built on Mollie.") };
}

export default async function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  const language = await getLanguage();
  const t = translator(language);
  const key = (process.env.MOLLIE_API_KEY ?? "").trim();
  const simulation = !/^(test|live)_/.test(key);
  const testMode = key.startsWith("test_");
  return (
    <html lang={language}>
      <body className={`${display.variable} ${body.variable} ${code.variable} antialiased`}>
        <LanguageProvider language={language}>
        {simulation && (
          <div className="bg-ink px-4 py-1.5 text-center text-xs font-medium text-paper">{t("Simulation: payments run on a local Mollie simulator. No real money moves.")}</div>
        )}
        {testMode && (
          <div className="bg-ink px-4 py-1.5 text-center text-xs font-medium text-paper">{t("Mollie test mode: real Mollie checkout, no real money moves.")}</div>
        )}
        <header className="mx-auto flex max-w-5xl flex-wrap items-center justify-between gap-3 px-5 py-5">
          <Link href="/" className="font-display text-2xl font-semibold leading-none">Proof</Link>
          <nav className="flex flex-wrap items-center gap-2 text-sm sm:gap-5">
            <Link href="/board" className="hidden text-muted hover:text-ink sm:inline">{t("Demand Board")}</Link>
            <Link href="/how" className="hidden text-muted hover:text-ink sm:inline">{t("How we count")}</Link>
            <Link href="/new" className="btn !min-h-0 !py-2 text-sm">{t("Create a page")}</Link>
            <LanguageSwitch />
          </nav>
        </header>
        <main className="mx-auto max-w-5xl px-5 pb-24">{children}</main>
        <footer className="mx-auto max-w-5xl border-t border-line px-5 py-8 text-xs text-muted">
          <div className="flex flex-wrap gap-x-6 gap-y-2">
            <span>{t("Payments by Mollie. Proof never holds your money.")}</span>
            <Link href="/how" className="underline">{t("How we count")}</Link>
            <Link href="/how#privacy" className="underline">{t("Privacy")}</Link>
            <Link href="/board" className="underline">{t("Demand Board")}</Link>
          </div>
        </footer>
        </LanguageProvider>
      </body>
    </html>
  );
}
