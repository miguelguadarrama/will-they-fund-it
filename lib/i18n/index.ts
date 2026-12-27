import type en from "./en.json";

export const languages = {
  en: "English", ar: "العربية", zh: "中文", fr: "Français", ru: "Русский", es: "Español",
};
export type Locale = keyof typeof languages;
export type Messages = typeof en;
export const isLocale = (lang: string): lang is Locale => Object.hasOwn(languages, lang);
export function pathFor(lang: Locale, form = false) {
  const prefix = lang === "en" ? "" : "/" + lang;
  return form ? prefix + "/add-fund" : prefix || "/";
}

export function format(template: string, values: Record<string, string>) {
  return template.replace(/\{(\w+)\}/g, (_, key) => values[key]);
}
