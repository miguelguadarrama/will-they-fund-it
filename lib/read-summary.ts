import type { Locale, Messages } from "./i18n";
import { readWithAI } from "@/app/actions";
import { readIdea } from "./read-idea";
import type { Summary } from "./types";

export type Reading = { summary: Summary; ai: boolean };

/** Reads an idea with the AI model, or in the browser if that isn't possible. It never fails. */
export async function readSummary(text: string, lang: Locale, reader: Messages["home"]["reader"]): Promise<Reading> {
  // The request itself can fail too, for example with no connection.
  const summary = await readWithAI(text, lang).catch(() => null);
  return summary ? { summary, ai: true } : { summary: readIdea(text, lang, reader), ai: false };
}
