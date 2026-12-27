import { AFRICA, DEVELOPING, countryNames } from "./countries.ts";
import type { Check, FundPack, FundResult, Route, Status, Summary } from "./types.ts";
import { format, type Locale, type Messages } from "./i18n/index.ts";

type Labels = Messages["home"]["checks"];
type Copy = { lang: Locale; checks: Labels; themes: Messages["common"]["themes"] };

function checkTheme(summary: Summary, { themes }: FundPack, { lang, checks: t, themes: labels }: Copy): Check {
  const base = { label: t.theme, text: themes.text, source: themes.source };
  if (summary.themes.some((t) => themes.main.includes(t))) return { ...base, status: "met" };
  // Only consider the themes in the editable summary.
  const partial = summary.themes.some((t) => themes.also.includes(t));
  const focus = new Intl.ListFormat(lang, { type: "disjunction" }).format(themes.main.map(theme => labels[theme]));
  return {
    ...base,
    status: partial ? "unclear" : "missing",
    hint: format(partial ? t.clarify : t.focus, { themes: focus }),
    needs: themes.needs,
  };
}

function checkRegion(summary: Summary, { region }: FundPack, { lang, checks: t }: Copy): Check {
  const base = { label: t.place, source: region.source };
  if (region.scope === "varies") return { ...base, status: "unclear", text: region.text };
  if (!summary.countries.length) {
    return { ...base, status: "unclear", text: region.text, hint: t.add, needs: t.where };
  }
  const allowed = region.scope === "africa" ? AFRICA : DEVELOPING;
  const outside = summary.countries.filter((c) => !allowed.includes(c));
  if (!outside.length) return { ...base, status: "met", text: region.text };
  const names = countryNames(lang);
  const list = new Intl.ListFormat(lang).format(outside.map(country => names[country]));
  const all = outside.length === summary.countries.length;
  return {
    ...base,
    status: all ? "missing" : "unclear",
    hint: all ? t.outside : t.some,
    text: region.text + " " + format(t.excluded, { list }),
    needs: all ? t.eligible : format(t.other, { list }),
  };
}

/** Needing a partner isn't "met": the user still has to find one. */
const ROUTE_STATUS: Record<Route, Status> = {
  direct: "met",
  partner: "unclear",
  delivery: "unclear",
  no: "missing",
  unclear: "unclear",
};

function checkApplicant(summary: Summary, { applicants }: FundPack, t: Labels): Check & { route: Route } {
  const rule = applicants[summary.org ?? "unknown"] ?? applicants.default;
  return {
    label: t.who,
    status: ROUTE_STATUS[rule.route],
    hint: rule.route === "no" ? t.unlisted : rule.route === "unclear" ? t.verify : undefined,
    route: rule.route,
    text: rule.text,
    needs: rule.needs,
    source: rule.source ?? applicants.source,
  };
}

/** Every fund gets the same checks, on its own. No scores, no comparison. */
export function checkFund(summary: Summary, fund: FundPack, copy: Copy): FundResult {
  const { route, ...applicant } = checkApplicant(summary, fund, copy.checks);
  const theme = checkTheme(summary, fund, copy);
  const region = checkRegion(summary, fund, copy);

  // "varies" can't be settled from here for anyone, so it's flagged but doesn't decide the outcome.
  const deciding = [applicant, theme, ...(fund.region.scope === "varies" ? [] : [region])];
  const viaPartner = route === "partner" || route === "delivery";
  const uncertain = deciding.some((c) => c.status === "unclear" && !(viaPartner && c === applicant));

  // A closed call can still illustrate a route, but must never count as a suggestion.
  let outcome: FundResult["outcome"];
  if (deciding.some((c) => c.status === "missing")) outcome = "no-fit";
  else if (fund.call.status === "closed") outcome = "closed";
  else if (uncertain) outcome = "unclear";
  else outcome = viaPartner ? "with-partner" : "could-fit";

  return { fund, outcome, route, checks: [applicant, theme, region] };
}
