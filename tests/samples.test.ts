import assert from "node:assert/strict";
import { test } from "node:test";
import en from "../lib/i18n/en.json" with { type: "json" };
import { checkFund as check } from "../lib/check.ts";
import { COUNTRIES, DEVELOPING, findCountries } from "../lib/countries.ts";
import { toFundPack, type FundRow } from "../lib/fund-pack.ts";
import { climateHint, readIdea as read } from "../lib/read-idea.ts";
import rows from "./fixtures/funds.json" with { type: "json" };

// The first six funds as they were on 27 December 2026, so changes to the live list don't affect these.
const readIdea = (text: string) => read(text, "en", en.home.reader);
const checkFund = (summary: ReturnType<typeof readIdea>, fund: ReturnType<typeof toFundPack>) =>
  check(summary, fund, { lang: "en", themes: en.common.themes, checks: en.home.checks });
const funds = (rows as FundRow[]).map(toFundPack);
const sample = (label: string) => en.home.samples.find((s) => s.label.startsWith(label))!.text;
const outcomes = (text: string) =>
  Object.fromEntries(funds.map((f) => [f.id, checkFund(readIdea(text), f).outcome]));

test("water: rainwater tanks in Kenya", () => {
  const text = sample("Rainwater");
  assert.deepEqual(readIdea(text), {
    themes: ["water"],
    countries: ["Kenya"],
    org: "ngo",
    beneficiaries: "children",
  });
  assert.deepEqual(outcomes(text), {
    "adaptation-fund": "unclear",
    "african-water-facility": "no-fit",
    gafsp: "no-fit",
    "gef-small-grants-programme": "unclear",
    "green-climate-fund": "unclear",
    "world-food-programme": "no-fit",
  });
});

test("food and climate: hardier crops in Nepal", () => {
  assert.deepEqual(outcomes(sample("Hardier")), {
    "adaptation-fund": "with-partner",
    "african-water-facility": "no-fit",
    gafsp: "closed",
    "gef-small-grants-programme": "could-fit",
    "green-climate-fund": "with-partner",
    "world-food-programme": "with-partner",
  });
});

test("climate: mangroves in Fiji", () => {
  const text = sample("Mangroves");
  assert.equal(readIdea(text).org, "ngo");
  assert.deepEqual(readIdea(text).themes, ["climate"]);
  assert.equal(outcomes(text)["world-food-programme"], "no-fit");
  assert.equal(outcomes(text)["gef-small-grants-programme"], "could-fit");
  assert.equal(outcomes(text)["african-water-facility"], "no-fit");
});

test("no fund fits: youth theatre in Peru", () => {
  const summary = readIdea(sample("Youth theatre"));
  assert.deepEqual(summary.themes, []);
  assert.ok(funds.every((f) => checkFund(summary, f).outcome === "no-fit"));
});

test("a possible climate link is mentioned, never assumed", () => {
  const text = "Our village wells run dry in every drought.";
  assert.equal(climateHint(text, en.home.reader), "drought");
  assert.ok(!readIdea(text).themes.includes("climate"));
});

test("similar country names are told apart", () => {
  assert.deepEqual(findCountries("South Sudan"), ["South Sudan"]);
  assert.deepEqual(findCountries("Nigeria and Niger"), ["Nigeria", "Niger"]);
  assert.deepEqual(findCountries("Papua New Guinea"), ["Papua New Guinea"]);
  assert.deepEqual(findCountries("we live in kenya with Jordan"), ["Kenya", "Jordan"]);
  assert.deepEqual(findCountries("a turkey farm"), []);
});

test("country lists match the UN climate convention's groups", () => {
  assert.equal(DEVELOPING.length, 155);
  assert.equal(new Set(COUNTRIES).size, COUNTRIES.length);
});

test("an idea outside developing countries doesn't fit the climate funds", () => {
  const result = outcomes("We are an NGO in France working on climate adaptation.");
  assert.equal(result["green-climate-fund"], "no-fit");
  assert.equal(result["adaptation-fund"], "no-fit");
});

test("a closed call cannot become a direct or partner recommendation", () => {
  const water = readIdea("We are a municipality building water tanks in Kenya.");
  const awf = funds.find((f) => f.id === "african-water-facility")!;
  assert.equal(checkFund(water, awf).outcome, "closed");
  assert.equal(checkFund(water, { ...awf, call: { ...awf.call, status: "open" } }).outcome, "could-fit");
});
