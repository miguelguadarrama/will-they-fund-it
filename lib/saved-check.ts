import type { IdeaCheck } from "./ai-assessment.ts";
import { assessedFund, checkFund } from "./check.ts";
import type { Locale, Messages } from "./i18n/index.ts";
import { readIdea } from "./read-idea.ts";
import type { Checked } from "./run-check.ts";
import { settled } from "./settled.ts";
import type { Assessment, FundPack, Outcome, Summary } from "./types.ts";

type SavedResult = {
  fund: string;
  /** The version of the fund's rules that was used. */
  revision: string;
  outcome: Outcome;
  /** "basic" is the keyword check used when the AI model gives no usable answer. */
  basis: "ai" | "basic";
  assessment?: Assessment;
};

/** What `idea_checks` holds about a check: the text that was assessed, never the uploaded file. */
export type SavedCheck = {
  lang: Locale;
  idea: string;
  /** Only the start of a longer document was checked. */
  shortened: boolean;
  summary: Summary;
  results: SavedResult[];
};

/** An entry in the visitor's list of saved ideas. */
export type SavedIdea = { id: string; start: string; checked: string; expires: string };

/** A saved check, ready to show again. */
export type Reopened = Checked & {
  text: string;
  shortened: boolean;
  /** The language of the reasons and questions, which may not be the page's. */
  lang: Locale;
  checked: string;
  /** The version of each fund's rules at the time. */
  revisions: Record<string, string>;
};

/** Postgres refuses null characters and broken surrogate pairs, which a PDF's text can contain. */
const storable = <T>(value: T): T => JSON.parse(JSON.stringify(value, (_, item) =>
  typeof item === "string" ? item.replaceAll("\0", "").toWellFormed() : item));

/** Waits for every part of a check, then describes the same results the browser shows. */
export async function savedCheck(
  check: IdeaCheck | null, idea: string, shortened: boolean, funds: FundPack[], lang: Locale, t: Messages,
): Promise<SavedCheck> {
  const copy = { lang, checks: t.home.checks, themes: t.common.themes };
  const read = await settled(check?.summary);
  const assessments = await Promise.all(funds.map(({ id }) => settled(check?.assessments[id])));
  const basic = readIdea(idea, lang, t.home.reader);
  // As in lib/run-check.ts: with no assessment at all, the whole check is a basic one.
  const summary = read && assessments.some(Boolean) ? read : basic;

  return storable({
    lang, idea, shortened, summary,
    results: funds.map((fund, i) => {
      const assessment = assessments[i];
      const { outcome } = assessment ? assessedFund(summary, assessment, fund, copy) : checkFund(basic, fund, copy);
      return {
        fund: fund.id, revision: fund.revision, outcome,
        ...(assessment ? { basis: "ai" as const, assessment } : { basis: "basic" as const }),
      };
    }),
  });
}

/** The only part of the results kept for good. Name each field, so nothing about the idea slips in. */
export const statsResults = ({ results }: SavedCheck) =>
  results.map(({ fund, outcome, basis }) => ({ fund, outcome, basis }));

/** Rebuilds what the results page needs. `t` is in the language of the check, not of the page. */
export function reopen({ lang, idea, shortened, summary, results }: SavedCheck, checked: string, t: Messages): Reopened {
  return {
    text: idea, shortened, lang, checked, summary,
    // Also covers funds whose rules have changed since: their old assessment no longer applies.
    basic: readIdea(idea, lang, t.home.reader),
    assessments: Object.fromEntries(results.map(({ fund, assessment }) => [fund, assessment ?? null])),
    revisions: Object.fromEntries(results.map(({ fund, revision }) => [fund, revision])),
  };
}
