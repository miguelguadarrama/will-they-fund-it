import type { Locale } from "@/lib/i18n";

export const longDate = (date: string, lang: Locale, timeZone?: string) =>
  new Date(date).toLocaleDateString(lang === "en" ? "en-GB" : lang, { dateStyle: "long", timeZone });
