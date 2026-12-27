import type { Locale } from "./index.ts";
import type { FundPack } from "../types.ts";
import translations from "./funds.json" with { type: "json" };

/** Match exact published wording. On a data refresh never mask a correction with a stale translation. */
export function localizeFund(fund: FundPack, lang: Locale): FundPack {
  if (lang === "en") return fund;
  const copy = structuredClone(fund);
  const translate = (text: string) => translations[text as keyof typeof translations]?.[lang] ?? text;
  const describe = (item: { text: string; needs?: string }) => {
    item.text = translate(item.text);
    if (item.needs) item.needs = translate(item.needs);
  };
  if (copy.reviewNote) copy.reviewNote = translate(copy.reviewNote);
  describe(copy.call);
  describe(copy.themes);
  describe(copy.region);
  if (copy.size) describe(copy.size);
  copy.criteria.forEach(describe);
  for (const rule of Object.values(copy.applicants)) {
    if (typeof rule === "object") describe(rule);
  }
  return copy;
}
