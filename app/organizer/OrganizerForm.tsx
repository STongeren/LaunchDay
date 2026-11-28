"use client";

import { useActionState } from "react";
import { useTranslator } from "@/components/LanguageProvider";
import { submitOrganizerAuth } from "./actions";

export default function OrganizerForm({ signUp }: { signUp: boolean }) {
  const t = useTranslator();
  const [error, action, pending] = useActionState(submitOrganizerAuth.bind(null, signUp), "");
  return (
    <form action={action} className="panel mt-6 space-y-4 p-5">
      <div>
        <label htmlFor="organizer-email">{t("Email address")}</label>
        <input id="organizer-email" name="email" type="email" autoComplete="username" maxLength={254} required />
      </div>
      <div>
        <label htmlFor="organizer-password">{t("Password")}</label>
        <input id="organizer-password" name="password" type="password" autoComplete={signUp ? "new-password" : "current-password"} minLength={12} maxLength={128} required />
        {signUp && <p className="hint">{t("Use a password of 12 to 128 characters.")}</p>}
      </div>
      {error && <p role="alert" className="text-sm text-red">{t(error)}</p>}
      <button className="btn" disabled={pending}>{t(pending ? "Please wait…" : signUp ? "Create organizer account" : "Sign in")}</button>
    </form>
  );
}
