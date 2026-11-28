import french from "./messages.fr.json";

export type Language = "en" | "fr";
export const languageCookie = "proof-language";
const frenchMoney = new Intl.NumberFormat("fr-FR", { style: "currency", currency: "EUR" });
const frenchPercent = new Intl.NumberFormat("fr-FR", { style: "percent", maximumFractionDigits: 1 });

export function translator(language: Language) {
  const t = (message: string, values: Record<string, string | number> = {}) => {
    const key = message.trim();
    const localized = language === "fr" && Object.hasOwn(french, key)
      ? message.replace(key, () => french[key as keyof typeof french])
      : message;
    return localized.replace(/\{(\w+)\}/g, (token, name: string) => String(values[name] ?? token));
  };
  return Object.assign(t, {
    money(cents: number) {
      return language === "fr" ? frenchMoney.format(cents / 100) : `€${(cents / 100).toFixed(2)}`;
    },
    percent(value: number) {
      return language === "fr" ? frenchPercent.format(value / 100) : `${value}%`;
    },
    reason(message: string) {
      if (language === "en") return message;
      const count = /^(\d+) of (\d+) (.+)$/.exec(message);
      return count ? `${count[1]} sur ${count[2]} · ${t(count[3])}` : t(message);
    },
  });
}
