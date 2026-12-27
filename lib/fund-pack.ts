import { createHash } from "node:crypto";
import { isOrg, THEMES, type FundPack, type Guidance } from "./types.ts";
import { publicUrl } from "./submission.ts";

/** A row of the `funds` table, as the Data API returns it. */
export type FundRow = {
  id: string;
  name: string;
  url: string;
  last_checked: string;
  review_note: string | null;
  rules: Omit<FundPack, "id" | "name" | "url" | "lastChecked" | "reviewNote" | "revision">;
};

/**
 * Turns a row into a fund, or throws. The database checks the row's outline; this checks the
 * rules inside it, so an incomplete fund or a rule with no source is never published.
 */
export function toFundPack({ id, name, url, last_checked, review_note, rules }: FundRow): FundPack {
  const pack: FundPack = {
    ...rules,
    id,
    name,
    url,
    lastChecked: last_checked,
    // A cached translation and a new assessment must refer to the same rules, in the same order.
    revision: createHash("sha256").update(JSON.stringify(rules)).digest("base64url"),
    reviewNote: review_note ?? undefined,
  };

  const problems: string[] = [];
  const need = (ok: unknown, what: string) => {
    if (!ok) problems.push(what);
  };
  const text = (value: unknown) => typeof value === "string" && value.trim().length > 0;
  const isUrl = (value?: string) => typeof value === "string" && value.startsWith("https://") && publicUrl(value);
  const themeList = (items: unknown) => Array.isArray(items) && items.every((item) => THEMES.includes(item));

  const guidance = (value: Guidance | undefined, what: string) =>
    need(value === undefined || (text(value?.text) && isUrl(value?.source)), `${what}.guidance`);

  need(text(pack.name), "name");
  need(isUrl(pack.url), "url");
  const checked = new Date(pack.lastChecked);
  need(Number.isFinite(checked.getTime()) && checked.toISOString().slice(0, 10) === pack.lastChecked, "last_checked");
  need(pack.themes?.main?.length && themeList(pack.themes.main) && themeList(pack.themes.also), "themes");
  need(pack.themes?.otherPurposes === undefined || typeof pack.themes.otherPurposes === "boolean", "themes.otherPurposes");
  need(text(pack.themes?.text) && text(pack.themes?.needs), "themes text and needs");
  need(isUrl(pack.themes?.source), "themes.source");
  guidance(pack.themes?.guidance, "themes");
  need(["africa", "developing", "varies"].includes(pack.region?.scope), "region.scope");
  need(text(pack.region?.text), "region.text");
  need(isUrl(pack.region?.source), "region.source");

  need(pack.applicants?.default, "applicants.default");
  need(isUrl(pack.applicants?.source), "applicants.source");
  for (const [key, rule] of Object.entries(pack.applicants ?? {})) {
    if (key === "source") continue;
    need(key === "default" || key === "unknown" || isOrg(key), `applicants.${key}`);
    if (!rule || typeof rule !== "object") {
      problems.push(`applicants.${key}`);
      continue;
    }
    need(["direct", "partner", "delivery", "no", "unclear"].includes(rule.route), `applicants.${key}.route`);
    need(text(rule.text), `applicants.${key}.text`);
    if (rule.needs !== undefined) need(text(rule.needs), `applicants.${key}.needs`);
    if (rule.source !== undefined) need(isUrl(rule.source), `applicants.${key}.source`);
  }

  need(["open", "closed", "rolling", "varies"].includes(pack.call?.status), "call.status");
  need(isUrl(pack.call?.source), "call.source");
  need(text(pack.call?.text), "call.text");
  if (pack.size !== undefined) {
    need(text(pack.size?.text), "size.text");
    need(isUrl(pack.size?.source), "size.source");
  }
  need(Array.isArray(pack.criteria) && pack.criteria.length, "criteria");
  if (Array.isArray(pack.criteria)) {
    pack.criteria.forEach((criterion, i) => {
      need(text(criterion?.text), `criteria[${i}].text`);
      need(isUrl(criterion?.source), `criteria[${i}].source`);
      guidance(criterion?.guidance, `criteria[${i}]`);
    });
  }

  if (problems.length) {
    throw new Error(`Fund "${id}" needs a valid: ${problems.join(", ")}`);
  }
  return pack;
}
