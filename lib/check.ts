import { AFRICA, DEVELOPING } from "./countries.ts";
import type { Check, FundPack, FundResult, Route, Status, Summary } from "./types.ts";

const list = (items: string[]) =>
  new Intl.ListFormat("en-GB", { type: "conjunction" }).format(items);

function checkTheme(summary: Summary, { themes }: FundPack): Check {
  const base = { label: "Theme", text: themes.text, source: themes.source };
  if (summary.themes.some((t) => themes.main.includes(t))) return { ...base, status: "met" };
  // Only consider the themes in the editable summary.
  const partial = summary.themes.some((t) => themes.also.includes(t));
  const focus = new Intl.ListFormat("en-GB", { type: "disjunction" }).format(themes.main);
  return {
    ...base,
    status: partial ? "unclear" : "missing",
    hint: partial ? `Clarify the link to ${focus}` : `Needs a focus on ${focus}`,
    needs: themes.needs,
  };
}

function checkRegion(summary: Summary, { region }: FundPack): Check {
  const base = { label: "Place", source: region.source };
  if (region.scope === "varies") return { ...base, status: "unclear", text: region.text };
  if (!summary.countries.length) {
    return { ...base, status: "unclear", text: region.text, hint: "Add a country", needs: "Tell us where you’d carry out your idea." };
  }
  const allowed = region.scope === "africa" ? AFRICA : DEVELOPING;
  const outside = summary.countries.filter((c) => !allowed.includes(c));
  if (!outside.length) return { ...base, status: "met", text: region.text };
  const all = outside.length === summary.countries.length;
  return {
    ...base,
    status: all ? "missing" : "unclear",
    hint: all ? "Outside the funding area" : "Some countries are outside the funding area",
    text: `${region.text} That leaves out ${list(outside)}.`,
    needs: all ? "You’d need to carry out your idea in an eligible country." : `The work in ${list(outside)} would need other funding.`,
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

function checkApplicant(summary: Summary, { applicants }: FundPack): Check & { route: Route } {
  const rule = applicants[summary.org ?? "unknown"] ?? applicants.default;
  return {
    label: "Who can apply",
    status: ROUTE_STATUS[rule.route],
    hint: rule.route === "no" ? "Organisation type not listed" : rule.route === "unclear" ? "Check who can apply" : undefined,
    route: rule.route,
    text: rule.text,
    needs: rule.needs,
    source: rule.source ?? applicants.source,
  };
}

/** Every fund gets the same checks, on its own. No scores, no comparison. */
export function checkFund(summary: Summary, fund: FundPack): FundResult {
  const { route, ...applicant } = checkApplicant(summary, fund);
  const theme = checkTheme(summary, fund);
  const region = checkRegion(summary, fund);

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
