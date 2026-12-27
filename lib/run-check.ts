import type { Locale, Messages } from "./i18n/index.ts";
import type { IdeaCheck } from "./ai-assessment.ts";
import { readIdea } from "./read-idea.ts";
import { settled } from "./settled.ts";
import type { Assessment, FundPack, Summary } from "./types.ts";

export type Progress = { read: boolean; done: string[] };
export type Checked = {
  summary: Summary;
  /** Used only for funds whose comparison failed. */
  basic: Summary | null;
  assessments: Record<string, Assessment | null>;
};

/**
 * Checks an idea with the AI model, and reports each step when it really finishes. It never fails:
 * whatever the model can't do is left for the basic check in the browser.
 */
export async function runCheck(
  request: Promise<IdeaCheck | null>,
  idea: string,
  funds: FundPack[],
  lang: Locale,
  reader: Messages["home"]["reader"],
  onProgress: (progress: Progress) => void,
): Promise<Checked> {
  // The request itself can fail too, for example with no connection.
  const check = await settled(request);
  const summary = await settled(check?.summary);
  const fallback = () => {
    const basic = readIdea(idea, lang, reader);
    return { summary: basic, basic, assessments: {} };
  };
  if (!check || !summary) return fallback();

  const done: string[] = [];
  onProgress({ read: true, done: [] });
  const results = await Promise.all(funds.map(async ({ id, revision }) => {
    const assessment = await settled(check.assessments[id]);
    done.push(id);
    onProgress({ read: true, done: [...done] });
    // The static page can outlive an edit to the fund's criteria.
    return [id, assessment?.revision === revision ? assessment : null] as const;
  }));
  if (!results.some(([, value]) => value)) return fallback();
  const basic = results.some(([, value]) => !value) ? readIdea(idea, lang, reader) : null;
  return { summary, basic, assessments: Object.fromEntries(results) };
}
