import { findCountries } from "./countries.ts";
import type { Locale, Messages } from "./i18n/index.ts";
import { THEMES, type Org, type Summary } from "./types.ts";

type Reader = Messages["home"]["reader"];

// Only patterns from the selected, bundled dictionary. Never compile user input.
function compile(reader: Reader) {
  const pattern = (source: string) => new RegExp(source, "iu");
  return {
    themes: THEMES.map(theme => ({ theme, pattern: pattern(reader.themes[theme]) })),
    orgs: Object.entries(reader.orgs).map(([org, source]) => ({ org: org as Org, pattern: pattern(source) })),
    groups: reader.groups.map(group => ({ label: group.label, pattern: pattern(group.pattern) })),
    hint: pattern(reader.hint),
  };
}

const cache = new WeakMap<Reader, ReturnType<typeof compile>>();

function signals(reader: Reader) {
  const compiled = cache.get(reader) ?? compile(reader);
  cache.set(reader, compiled);
  return compiled;
}

/** Live prompts and the local fallback share the same language-specific keywords. */
export function readIdea(text: string, lang: Locale, reader: Reader): Summary {
  const { themes, orgs, groups } = signals(reader);
  return {
    themes: themes.filter(item => item.pattern.test(text)).map(item => item.theme),
    countries: findCountries(text, lang),
    org: orgs.find(item => item.pattern.test(text))?.org ?? null,
    beneficiaries: groups.filter(item => item.pattern.test(text))
      .slice(0, 3)
      .map(item => item.label)
      .join(lang === "zh" ? "、" : lang === "ar" ? "، " : ", "),
  };
}

/** A possible link to climate work is a prompt, never an assumed theme. */
export function climateHint(text: string, reader: Reader): string | null {
  return text.match(signals(reader).hint)?.[0].toLowerCase() ?? null;
}
