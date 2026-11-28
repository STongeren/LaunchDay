"use server";

import { Prisma } from "@prisma/client";
import { notFound, redirect } from "next/navigation";
import { db } from "@/lib/db";
import {
  createPasswordHash, endOrganizerSession, organizerAccountsEnabled, startOrganizerSession, verifyPassword,
} from "@/lib/organizer-auth";

let attempts = 0;
let windowEnds = 0;

export async function submitOrganizerAuth(signUp: boolean, _previous: string, form: FormData) {
  if (!organizerAccountsEnabled()) notFound();
  const email = String(form.get("email") ?? "").trim().toLowerCase();
  const password = String(form.get("password") ?? "");
  if (email.length > 254 || !/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(email)) return "Enter a valid email address.";
  if (password.length < 12 || password.length > 128) return "Use a password of 12 to 128 characters.";

  // The single-process local demo limits concurrent password guessing and account creation.
  const now = Date.now();
  if (now >= windowEnds) { attempts = 0; windowEnds = now + 60_000; }
  if (attempts >= 20) return "Too many attempts. Wait a minute and try again.";
  attempts++;

  if (signUp) {
    const passwordHash = await createPasswordHash(password);
    try {
      const organizer = await db.organizer.create({ data: { email, passwordHash }, select: { id: true } });
      await startOrganizerSession(organizer.id);
    } catch (error) {
      if (error instanceof Prisma.PrismaClientKnownRequestError && error.code === "P2002") {
        return "An account with this email already exists. Sign in instead.";
      }
      throw error;
    }
  } else {
    const organizer = await db.organizer.findUnique({ where: { email } });
    if (!await verifyPassword(password, organizer?.passwordHash) || !organizer) return "Email or password is incorrect.";
    await startOrganizerSession(organizer.id);
  }
  redirect("/organizer");
}

export async function signOutOrganizer() {
  if (!organizerAccountsEnabled()) notFound();
  await endOrganizerSession();
  redirect("/organizer");
}
