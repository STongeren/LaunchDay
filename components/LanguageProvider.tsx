"use client";

import { createContext, useContext, type ReactNode } from "react";
import { translator, type Language } from "@/lib/language";

const LanguageContext = createContext<Language>("en");

export function LanguageProvider({ language, children }: { language: Language; children: ReactNode }) {
  return <LanguageContext.Provider value={language}>{children}</LanguageContext.Provider>;
}

export function useLanguage() {
  return useContext(LanguageContext);
}

export function useTranslator() {
  return translator(useLanguage());
}

function LanguageFlag({ language }: { language: Language }) {
  return (
    <svg className="language-flag" viewBox="0 0 60 40" width="24" height="16" aria-hidden="true" focusable="false">
      {language === "fr" ? (
        <>
          <path fill="#002395" d="M0 0h20v40H0z" />
          <path fill="#fff" d="M20 0h20v40H20z" />
          <path fill="#ED2939" d="M40 0h20v40H40z" />
        </>
      ) : (
        <>
          <path fill="#012169" d="M0 0h60v40H0z" />
          <path stroke="#fff" strokeWidth="8" d="m0 0 60 40m0-40L0 40" />
          <path fill="#C8102E" d="m0 0 30 20h-4L0 2.67zm60 40L30 20h4l26 17.33zM60 0 30 20v-2.67L56 0zM0 40l30-20v2.67L4 40z" />
          <path stroke="#fff" strokeWidth="12" d="M30 0v40M0 20h60" />
          <path stroke="#C8102E" strokeWidth="7" d="M30 0v40M0 20h60" />
        </>
      )}
    </svg>
  );
}

export function LanguageSwitch() {
  const language = useLanguage();
  return (
    <form
      action="/language"
      method="post"
      aria-label={language === "fr" ? "Langue" : "Language"}
      className="num inline-flex shrink-0 gap-1 text-xs"
      onSubmit={(event) => {
        const field = event.currentTarget.elements.namedItem("returnTo");
        if (field instanceof HTMLInputElement) field.value = location.pathname + location.search + location.hash;
      }}
    >
      <input type="hidden" name="returnTo" />
      {(["en", "fr"] as const).map((choice) => (
        <button
          key={choice}
          type="submit"
          name="language"
          value={choice}
          lang={choice}
          aria-label={choice === "en" ? "English" : "Français"}
          aria-pressed={language === choice}
          className={`grid min-h-9 min-w-9 place-items-center rounded border px-1.5 ${language === choice ? "border-ink bg-ink" : "border-line hover:border-ink"}`}
        >
          <LanguageFlag language={choice} />
        </button>
      ))}
    </form>
  );
}
