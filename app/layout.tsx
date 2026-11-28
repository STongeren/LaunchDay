import type { Metadata } from "next";
import { Inter_Tight, Inter, JetBrains_Mono } from "next/font/google";
import Link from "next/link";
import "./globals.css";

const display = Inter_Tight({ variable: "--font-display", subsets: ["latin"], weight: ["500", "600", "700"] });
const body = Inter({ variable: "--font-body", subsets: ["latin"] });
const code = JetBrains_Mono({ variable: "--font-code", subsets: ["latin"] });

export const metadata: Metadata = { title: "Proof", description: "Waitlists lie. Pre-orders don't. Verified demand for founders, built on Mollie." };

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  const key = (process.env.MOLLIE_API_KEY ?? "").trim();
  const simulation = !/^(test|live)_/.test(key);
  const testMode = key.startsWith("test_");
  return (
    <html lang="en">
      <body className={`${display.variable} ${body.variable} ${code.variable} antialiased`}>
        {simulation && (
          <div className="bg-amber px-4 py-1.5 text-center text-xs font-medium text-white">
            Simulation: payments run on a local Mollie simulator. No real money moves.
          </div>
        )}
        {testMode && (
          <div className="bg-ink px-4 py-1.5 text-center text-xs font-medium text-paper">
            Mollie test mode: real Mollie checkout, no real money moves.
          </div>
        )}
        <header className="mx-auto flex max-w-5xl items-center justify-between px-5 py-5">
          <Link href="/" className="font-display text-2xl font-semibold leading-none">Proof</Link>
          <nav className="flex items-center gap-5 text-sm">
            <Link href="/board" className="hidden text-muted hover:text-ink sm:inline">Demand Board</Link>
            <Link href="/how" className="hidden text-muted hover:text-ink sm:inline">How we count</Link>
            <Link href="/new" className="btn !min-h-0 !py-2 text-sm">Create a page</Link>
          </nav>
        </header>
        <main className="mx-auto max-w-5xl px-5 pb-24">{children}</main>
        <footer className="mx-auto max-w-5xl border-t border-line px-5 py-8 text-xs text-muted">
          <div className="flex flex-wrap gap-x-6 gap-y-2">
            <span>Payments by Mollie. Proof never holds your money.</span>
            <Link href="/how" className="underline">How we count</Link>
            <Link href="/how#privacy" className="underline">Privacy</Link>
            <Link href="/board" className="underline">Demand Board</Link>
          </div>
        </footer>
      </body>
    </html>
  );
}
