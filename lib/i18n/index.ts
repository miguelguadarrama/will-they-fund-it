import type en from "./en.json";

export const languages = {
  en: "English", ar: "العربية", zh: "中文", fr: "Français", ru: "Русский", es: "Español",
};
export type Locale = keyof typeof languages;
export type Messages = typeof en;
export const isLocale = (lang: string): lang is Locale => Object.hasOwn(languages, lang);
/** Pages other than the home page. */
export type Page = "add-fund" | "privacy";
export function pathFor(lang: Locale, page?: Page) {
  const prefix = lang === "en" ? "" : "/" + lang;
  return page ? `${prefix}/${page}` : prefix || "/";
}

export function format(template: string, values: Record<string, string>) {
  return template.replace(/\{(\w+)\}/g, (_, key) => values[key]);
}
