import assert from "node:assert/strict";
import { test } from "node:test";
import { assessmentRequest } from "../lib/ai-assessment.ts";
import { summaryRequest } from "../lib/ai-summary.ts";
import { checkFund } from "../lib/check.ts";
import { COUNTRIES, countryNames, findCountries } from "../lib/countries.ts";
import { toFundPack, type FundRow } from "../lib/fund-pack.ts";
import { isLocale, languages, pathFor, type Messages } from "../lib/i18n/index.ts";
import { localizeFund } from "../lib/i18n/funds.ts";
import en from "../lib/i18n/en.json" with { type: "json" };
import { readIdea } from "../lib/read-idea.ts";
import rows from "./fixtures/funds.json" with { type: "json" };

const funds = (rows as FundRow[]).map(toFundPack);

function structure(value: unknown): unknown {
  if (typeof value === "string") {
    assert.ok(value.trim());
    return value.match(/\{[a-z]+\}/g)?.sort() ?? [];
  }
  if (Array.isArray(value)) return value.map(structure);
  return Object.fromEntries(Object.entries(value as object).map(([key, item]) => [key, structure(item)]));
}

test("the original URLs stay English and only registered languages are accepted", () => {
  assert.equal(pathFor("en"), "/");
  assert.equal(pathFor("en", "add-fund"), "/add-fund");
  assert.equal(pathFor("ar", "add-fund"), "/ar/add-fund");
  assert.equal(pathFor("en", "privacy"), "/privacy");
  for (const invalid of ["", "constructor", "toString", "xx"]) assert.equal(isLocale(invalid), false);
});

for (const lang of Object.keys(languages)) {
  if (!isLocale(lang)) throw new Error(lang);
  const t: Messages = (await import(`../lib/i18n/${lang}.json`, { with: { type: "json" } })).default;

  test(`${lang}: messages, placeholders and country labels`, () => {
    const summary = { themes: [], countries: [], org: null, beneficiaries: "" };
    for (const { system } of [summaryRequest("An idea", lang), assessmentRequest("An idea", summary, funds[0], lang)]) {
      assert.ok(system?.[0].text?.includes("in " + languages[lang] + ","));
    }
    assert.deepEqual(structure(t), structure(en));
    for (const phrase of [t.home.intro, t.directory.run, t.home.result.single, t.home.result.multiple]) {
      assert.equal(phrase.split("*").length, 3);
    }
    const labels = countryNames(lang);
    for (const country of COUNTRIES) {
      assert.deepEqual(findCountries(labels[country], lang), [country], country);
    }
  });

  test(`${lang}: local readings and outcomes agree across all four examples`, () => {
    for (const [i, sample] of t.home.samples.entries()) {
      const expected = readIdea(en.home.samples[i].text, "en", en.home.reader);
      const summary = readIdea(sample.text, lang, t.home.reader);
      assert.ok(summary.beneficiaries);
      assert.deepEqual({ ...summary, beneficiaries: "" }, { ...expected, beneficiaries: "" });
      for (const fund of funds) {
        const result = checkFund(summary, localizeFund(fund, lang), {
          lang, checks: t.home.checks, themes: t.common.themes,
        });
        const original = checkFund(expected, fund, {
          lang: "en", checks: en.home.checks, themes: en.common.themes,
        });
        assert.equal(result.outcome, original.outcome);
        assert.deepEqual(result.checks.map(c => c.source), original.checks.map(c => c.source));
      }
    }
  });

  if (lang === "en") continue;
  test(`${lang}: all published guidance is translated and new wording wins over translations`, () => {
    for (const fund of funds) {
      const localized = localizeFund(fund, lang);
      assert.equal(localized.name, fund.name);
      assert.equal(localized.url, fund.url);
      const original = JSON.stringify(fund);
      JSON.stringify(localized, (key, value) => {
        if (["text", "needs", "reviewNote"].includes(key) && value) {
          assert.ok(!original.includes(JSON.stringify(value)), value);
        }
        return value;
      });
      const changed = { ...fund, call: { ...fund.call, text: "New deadline" } };
      assert.equal(localizeFund(changed, lang).call.text, "New deadline");
    }
  });
}
