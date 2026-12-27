import { findCountries } from "./countries.ts";
import type { Org, Summary, Theme } from "./types.ts";

/*
 * Reads a first summary out of the user's own words, in the browser, by looking for key words.
 * It ticks off the prompts while people type, and stands in when the AI model can't be used.
 */

const THEME_SIGNALS: Record<Theme, RegExp> = {
  climate: /\b(climate|greenhouse gas|carbon|emissions?|global warming|sea[- ]level)/i,
  // An idea for a fishing village may concern housing or climate rather than food.
  food: /\b(foods?|farm\w*|crops?|agricultur\w*|nutrition\w*|malnutrition|hunger|harvests?|livestock|fisher\w*|fishing(?!\s+(villages?|communities|community|families)\b)|seeds|kitchen gardens?|school meals?)\b/i,
  water: /\b((rain|ground|waste|storm)?water\w*|sanitation|latrines?|boreholes?|borewells?|wells|irrigat\w*|rivers?|lakes?|aquifers?|hygiene)\b/i,
};

/** Words that may point to climate work, which the app mentions but never assumes. */
const CLIMATE_HINT =
  /\b(droughts?|floods?|flooding|cyclones?|hurricanes?|typhoons?|heatwaves?|erratic rain\w*|rainfall|coastal erosion|saltwater|mangroves?|glaciers?|deforestation|solar)\b/i;

const ORG_SIGNALS: [Org, RegExp][] = [
  ["producer", /\b(co-?op(erative)?s?|(farmers?|producers?|growers?|fishers?)[’']?s? (association|organi[sz]ation|union|group))\b/i],
  ["ngo", /\b(ngos?|non-?profit|not-for-profit|charity|cbo|civil society|(community|women[’']s|youth|village|grassroots|local)[- ](based )?(group|organi[sz]ation|association)|we are an? (\w+ )?(association|foundation))\b/i],
  ["public", /\b(we are|we work for|on behalf of|i work for)\b[^.]{0,40}\b(ministry|municipality|council|government|authority|utility|public)\b/i],
  ["business", /\b(we are|we run|i run|our)\b[^.]{0,30}\b(company|business|start-?up|social enterprise)\b/i],
];

const GROUPS: [string, RegExp][] = [
  ["smallholder farmers", /\b(smallholders?|small[- ]scale farmers?|farmers|farming families)\b/i],
  ["fishing communities", /\b(fishers|fishermen|fisherfolk|fishing (communities|families|villages))\b/i],
  ["women", /\b(women|mothers)\b/i],
  ["young people", /\b(youth|young people|teenagers)\b/i],
  ["children", /\b(children|pupils|schools?|students)\b/i],
  ["Indigenous peoples", /\bindigenous\b/i],
  ["refugees or displaced people", /\b(refugees?|displaced)\b/i],
  ["people with disabilities", /\b(disabilit\w+|disabled)\b/i],
  ["local communities", /\b(villages?|villagers|households|families|residents|communities)\b/i],
];

export function readIdea(text: string): Summary {
  const themes = (Object.keys(THEME_SIGNALS) as Theme[]).filter((theme) =>
    THEME_SIGNALS[theme].test(text),
  );
  return {
    themes,
    countries: findCountries(text),
    org: ORG_SIGNALS.find(([, pattern]) => pattern.test(text))?.[0] ?? null,
    beneficiaries: GROUPS.filter(([, pattern]) => pattern.test(text))
      .slice(0, 3)
      .map(([label]) => label)
      .join(", "),
  };
}

/** The word that suggests a climate link, if the text has one. */
export function climateHint(text: string): string | null {
  return text.match(CLIMATE_HINT)?.[0].toLowerCase() ?? null;
}
