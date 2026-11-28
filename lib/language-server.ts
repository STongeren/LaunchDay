import { cookies } from "next/headers";
import { languageCookie, translator, type Language } from "./language";

export async function getLanguage(): Promise<Language> {
  return (await cookies()).get(languageCookie)?.value === "fr" ? "fr" : "en";
}

export async function getTranslator() {
  return translator(await getLanguage());
}
