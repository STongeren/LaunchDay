"use server";

import { notFound, redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import { campaignForAdmin } from "@/lib/admin";
import { db } from "@/lib/db";
import { currentOrganizer } from "@/lib/organizer-auth";

export async function claimEvent(slug: string) {
  const organizer = await currentOrganizer();
  const campaign = organizer ? await campaignForAdmin(slug) : null;
  if (!organizer || !campaign?.event) notFound();
  const claimed = await db.eventSettings.updateMany({
    where: { campaignId: campaign.id, organizerId: null },
    data: { organizerId: organizer.id },
  });
  if (!claimed.count && campaign.event.organizerId !== organizer.id) notFound();
  revalidatePath("/organizer");
  redirect("/organizer");
}
