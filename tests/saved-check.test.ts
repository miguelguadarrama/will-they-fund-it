import assert from "node:assert/strict";
import { test } from "node:test";
import type { IdeaCheck } from "../lib/ai-assessment.ts";
import { isCode } from "../lib/browser-code.ts";
import { toFundPack, type FundRow } from "../lib/fund-pack.ts";
import en from "../lib/i18n/en.json" with { type: "json" };
import { reopen, savedCheck, statsResults } from "../lib/saved-check.ts";
import type { Assessment, Summary } from "../lib/types.ts";
import rows from "./fixtures/funds.json" with { type: "json" };

const funds = (rows as FundRow[]).map(toFundPack);
const idea = "Our NGO in Kenya will dig wells for 200 families after longer droughts.";
const summary: Summary = {
  themes: ["water"], countries: ["Kenya"], org: "ngo", beneficiaries: "families",
  story: { problem: "Dry wells", cause: "Drought", work: "Wells", climate: "hazard" },
};
const assessment = (revision: string): Assessment => ({
  revision, verdict: "no", summary: "Not a match.", questions: [],
  purpose: { status: "missing", reason: "It's about something else." },
  place: { status: "met" }, applicant: { status: "met" }, criteria: [],
});
const save = (check: IdeaCheck | null, text = idea) => savedCheck(check, text, true, funds, "en", en);

test("a saved check has the idea and a result for every fund", async () => {
  const [first, ...others] = funds;
  const saved = await save({
    summary: Promise.resolve(summary),
    assessments: {
      [first.id]: Promise.resolve(assessment(first.revision)),
      ...Object.fromEntries(others.map(({ id }) => [id, Promise.reject(new Error("no answer"))])),
    },
  });
  assert.equal(saved.idea, idea);
  assert.deepEqual(saved.summary, summary);
  assert.deepEqual(saved.results.map(({ fund }) => fund), funds.map(({ id }) => id));
  assert.deepEqual(saved.results[0], {
    fund: first.id, revision: first.revision, outcome: "no-fit", basis: "ai", assessment: assessment(first.revision),
  });
  for (const result of saved.results.slice(1)) {
    assert.equal(result.basis, "basic");
    assert.equal(result.assessment, undefined);
  }
});

test("without the AI model, the basic check is saved", async () => {
  const none = { summary: Promise.resolve(summary), assessments: {} };
  for (const saved of [await save(null), await save(none)]) {
    assert.equal(saved.summary.story, undefined);
    assert.deepEqual(saved.summary.countries, ["Kenya"]);
    assert.ok(saved.results.every(({ basis }) => basis === "basic"));
  }
});

test("characters Postgres refuses are left out", async () => {
  assert.equal((await save(null, "We dig\0 wells \ud800 in Kenya")).idea, "We dig wells \ufffd in Kenya");
});

test("statistics hold each fund's outcome and nothing from the idea", async () => {
  const saved = await save({
    summary: Promise.resolve(summary),
    assessments: Object.fromEntries(funds.map(({ id, revision }) => [id, Promise.resolve(assessment(revision))])),
  });
  const stats = statsResults(saved);
  assert.equal(stats.length, funds.length);
  for (const result of stats) assert.deepEqual(Object.keys(result).sort(), ["basis", "fund", "outcome"]);
});

test("a reopened check has the same summary, assessments and rule versions", async () => {
  const [first, second] = funds;
  const saved = await save({
    summary: Promise.resolve(summary), assessments: { [first.id]: Promise.resolve(assessment(first.revision)) },
  });
  const again = reopen(saved, "2026-12-28T00:00:00Z", en);
  assert.equal(again.text, idea);
  assert.equal(again.shortened, true);
  assert.equal(again.lang, "en");
  assert.deepEqual(again.summary, summary);
  assert.deepEqual(again.basic?.countries, ["Kenya"]);
  assert.deepEqual(again.assessments[first.id], assessment(first.revision));
  assert.equal(again.assessments[second.id], null);
  assert.equal(again.revisions[second.id], second.revision);
});

test("only a random UUID opens saved ideas", () => {
  assert.ok(isCode(crypto.randomUUID()));
  for (const code of [null, 7, "", "ideas", crypto.randomUUID() + " ", "00000000-0000-0000-0000-000000000000"]) {
    assert.equal(isCode(code), false);
  }
});
