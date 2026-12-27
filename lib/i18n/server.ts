import "server-only";
import { notFound } from "next/navigation";
import { isLocale, type Locale, type Messages } from "./index";

const dictionaries: Record<Locale, () => Promise<{ default: Messages }>> = {
  en: () => import("./en.json"),
  es: () => import("./es.json"),
  fr: () => import("./fr.json"),
  ru: () => import("./ru.json"),
  zh: () => import("./zh.json"),
  ar: () => import("./ar.json"),
};

export async function language(params: Promise<{ lang?: string }>) {
  const { lang = "en" } = await params;
  if (!isLocale(lang)) notFound();
  return lang;
}

export async function messages(lang: Locale) {
  return (await dictionaries[lang]()).default;
}
