import { AFRICA, DEVELOPING, countryNames } from "./countries.ts";
import type { Assessment, Check, FundPack, FundResult, Route, Status, Summary, Verdict } from "./types.ts";
import { format, type Locale, type Messages } from "./i18n/index.ts";

type Labels = Messages["home"]["checks"];
type Copy = { lang: Locale; checks: Labels; themes: Messages["common"]["themes"] };

function themeCheck(status: Status, { themes }: FundPack, { lang, checks: t, themes: labels }: Copy): Check {
  const base = { label: t.theme, status, text: themes.text, source: themes.source, guidanceSource: themes.guidance?.source };
  if (status === "met") return base;
  if (themes.otherPurposes) return { ...base, hint: themes.needs, needs: themes.needs };
  const focus = new Intl.ListFormat(lang, { type: "disjunction" }).format(themes.main.map(theme => labels[theme]));
  return { ...base, hint: format(status === "unclear" ? t.clarify : t.focus, { themes: focus }), needs: themes.needs };
}

function themeStatus(summary: Summary, { themes }: FundPack): Status {
  if (summary.themes.some((t) => themes.main.includes(t))) return "met";
  return summary.themes.some((t) => themes.also.includes(t)) ? "unclear" : "missing";
}

function outsideRegion({ countries }: Summary, { scope }: FundPack["region"]) {
  const allowed = scope === "africa" ? AFRICA : DEVELOPING;
  return countries.filter((country) => !allowed.includes(country));
}

function checkRegion(summary: Summary, { region }: FundPack, { lang, checks: t }: Copy): Check {
  const base = { label: t.place, source: region.source };
  if (region.scope === "varies") return { ...base, status: "unclear", text: region.text };
  if (!summary.countries.length) {
    return { ...base, status: "unclear", text: region.text, hint: t.add, needs: t.where };
  }
  const outside = outsideRegion(summary, region);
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

const ROUTE_STATUS: Record<Route, Assessment["applicant"]["status"]> = {
  direct: "met", partner: "partner", delivery: "partner", no: "missing", unclear: "unclear",
};

/** Both the AI and the basic check use the same eligibility rules. */
export function eligibility(summary: Summary, fund: FundPack, purpose: Status) {
  const { countries, org } = summary;
  const { region, applicants } = fund;
  const varies = region.scope === "varies";
  const outside = outsideRegion(summary, region).length;
  const place: Assessment["place"] = {
    status: varies || !countries.length ? "unclear"
      : !outside ? "met" : outside === countries.length ? "missing" : "unclear",
  };
  const rule = applicants[org ?? "unknown"] ?? applicants.default;
  const applicant = { status: ROUTE_STATUS[rule.route] };
  // A country-specific call can't be settled here. Flag it, but don't let it decide the result.
  const deciding = [purpose, applicant.status, ...(!varies ? [place.status] : [])];
  const verdict: Verdict = deciding.includes("missing") ? "no"
    : deciding.includes("unclear") ? "unclear"
    : applicant.status === "partner" ? "partner" : "direct";
  return { place, applicant, verdict };
}

function checkApplicant(summary: Summary, { applicants }: FundPack, t: Labels): Check & { route: Route } {
  const rule = applicants[summary.org ?? "unknown"] ?? applicants.default;
  const status = ROUTE_STATUS[rule.route];
  return {
    label: t.who,
    status: status === "partner" ? "unclear" : status,
    hint: rule.route === "no" ? t.unlisted : rule.route === "unclear" ? t.verify : undefined,
    route: rule.route,
    text: rule.text,
    needs: rule.needs,
    source: rule.source ?? applicants.source,
  };
}

/** A closed call may illustrate a route, but never counts as a suggestion. */
function resultFor(summary: Summary, fund: FundPack, copy: Copy, assessment?: Assessment): FundResult {
  const { route, ...applicant } = checkApplicant(summary, fund, copy.checks);
  const status = assessment?.purpose.status ?? themeStatus(summary, fund);
  const { verdict } = assessment ?? eligibility(summary, fund, status);
  const outcome = verdict === "no" ? "no-fit" : fund.call.status === "closed" ? "closed"
    : verdict === "partner" ? "with-partner" : verdict === "direct" ? "could-fit" : "unclear";
  const theme = themeCheck(status, fund, copy);
  const region = checkRegion(summary, fund, copy);
  if (!assessment) return { fund, outcome, route, checks: [applicant, theme, region] };
  return {
    fund, outcome, route, assessment,
    checks: [{ ...theme, needs: undefined, ...assessment.purpose }, region, applicant],
  };
}

export function checkFund(summary: Summary, fund: FundPack, copy: Copy): FundResult {
  return resultFor(summary, fund, copy);
}

export function assessedFund(summary: Summary, assessment: Assessment, fund: FundPack, copy: Copy): FundResult {
  return resultFor(summary, fund, copy, assessment);
}
