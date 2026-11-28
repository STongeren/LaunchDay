import { getLanguage } from "@/lib/language-server";
import { translator } from "@/lib/language";
import { organizerAccountsEnabled } from "@/lib/organizer-auth";
import { LanguageProvider, LanguageSwitch } from "@/components/LanguageProvider";
import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import "@fontsource-variable/inter-tight";
import "@fontsource-variable/inter";
import "@fontsource-variable/jetbrains-mono";
import "./globals.css";

export async function generateMetadata(): Promise<Metadata> {
  const t = translator(await getLanguage());
  return { title: "Proof", description: t("Hackathon registrations · Built on Mollie") };
}

export default async function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  const language = await getLanguage();
  const t = translator(language);
  const key = (process.env.MOLLIE_API_KEY ?? "").trim();
  const simulation = !/^(test|live)_/.test(key);
  const testMode = key.startsWith("test_");
  return (
    <html lang={language}>
      <body className="antialiased">
        <LanguageProvider language={language}>
        {simulation && (
          <div className="payment-mode-banner px-4 py-1.5 text-center text-xs font-medium">{t("Simulation: no real payments are made.")}</div>
        )}
        {testMode && (
          <div className="payment-mode-banner px-4 py-1.5 text-center text-xs font-medium">{t("Mollie test mode: real Mollie checkout, no real money moves.")}</div>
        )}
        <header className="mx-auto flex max-w-5xl flex-wrap items-center justify-between gap-3 px-5 py-5">
          <Link href="/" className="font-display inline-flex shrink-0 items-center gap-1.5 text-2xl font-semibold leading-none">
            <span className="grid size-8 place-items-center" aria-hidden="true">
              <Image src="/proof-logo.png" alt="" width={48} height={48} className="proof-logo size-8 scale-[1.5]" />
            </span>
            Proof
          </Link>
          <nav className="flex flex-wrap items-center gap-2 text-sm sm:gap-5">
            <Link href="/how" className="hidden text-muted hover:text-ink sm:inline">{t("How registration works")}</Link>
            {organizerAccountsEnabled() && <Link href="/organizer" className="text-muted hover:text-ink">{t("Organizers")}</Link>}
            <Link href="/new" className="btn !min-h-0 !py-2 text-sm">{t("Create a hackathon")}</Link>
            <LanguageSwitch />
          </nav>
        </header>
        <main className="mx-auto max-w-5xl px-5 pb-24">{children}</main>
        <footer className="mx-auto max-w-5xl border-t border-line px-5 py-8 text-xs text-muted">
          <div className="flex flex-wrap gap-x-6 gap-y-2">
            <span>{t("Payments by Mollie. Proof never holds your money.")}</span>
            <Link href="/how" className="underline">{t("How registration works")}</Link>
            <Link href="/how#privacy" className="underline">{t("Privacy")}</Link>
          </div>
        </footer>
        </LanguageProvider>
      </body>
    </html>
  );
}
