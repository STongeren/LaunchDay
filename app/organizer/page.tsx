import Link from "next/link";
import { notFound } from "next/navigation";
import { db } from "@/lib/db";
import { formatEventStart } from "@/lib/campaign-schedule";
import { getLanguage } from "@/lib/language-server";
import { translator } from "@/lib/language";
import { currentOrganizer, organizerAccountsEnabled } from "@/lib/organizer-auth";
import OrganizerForm from "./OrganizerForm";
import { signOutOrganizer } from "./actions";

export const dynamic = "force-dynamic";

export default async function OrganizerPage({ searchParams }: { searchParams: Promise<{ mode?: string }> }) {
  if (!organizerAccountsEnabled()) notFound();
  const language = await getLanguage();
  const t = translator(language);
  const organizer = await currentOrganizer();
  if (!organizer) {
    const signUp = (await searchParams).mode === "signup";
    return (
      <div className="mx-auto max-w-md space-y-4 pt-6">
        <h1 className="font-display text-4xl">{t(signUp ? "Create organizer account" : "Organizer sign-in")}</h1>
        <p>{t("Sign in to find your events and manage paid reservations.")}</p>
        <OrganizerForm key={String(signUp)} signUp={signUp} />
        <Link className="underline" href={signUp ? "/organizer" : "/organizer?mode=signup"}>
          {t(signUp ? "Already have an account? Sign in" : "Create organizer account")}
        </Link>
      </div>
    );
  }
  const events = await db.eventSettings.findMany({
    where: { organizerId: organizer.id },
    orderBy: { startAt: "desc" },
    select: {
      startAt: true, timeZone: true,
      campaign: { select: { slug: true, title: true } },
    },
  });
  return (
    <div className="space-y-6 pt-6">
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <h1 className="font-display text-4xl">{t("My events")}</h1>
          <p className="mt-2 break-all text-muted">{organizer.email}</p>
        </div>
        <form action={signOutOrganizer}><button className="btn-ghost">{t("Sign out")}</button></form>
      </div>
      <Link className="btn" href="/new">{t("Create a hackathon")}</Link>
      <div className="panel p-5">
        {events.length ? (
          <ul className="divide-y divide-line">
            {events.map(({ campaign, startAt, timeZone }) => (
              <li key={campaign.slug} className="flex flex-wrap items-center justify-between gap-3 py-4">
                <div className="min-w-0">
                  <p className="break-words font-semibold">{campaign.title}</p>
                  <time className="text-sm text-muted" dateTime={startAt.toISOString()}>{formatEventStart(startAt, timeZone, language)}</time>
                </div>
                <Link className="btn-ghost" href={`/dashboard/${campaign.slug}`}>{t("Manage guests")}</Link>
              </li>
            ))}
          </ul>
        ) : <p>{t("No events in your account yet. Create one or add an existing event from its private dashboard.")}</p>}
      </div>
    </div>
  );
}
