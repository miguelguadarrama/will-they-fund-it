import assert from "node:assert/strict";
import { test } from "node:test";
import { toFundPack, type FundRow } from "../lib/fund-pack.ts";
import rows from "./fixtures/funds.json" with { type: "json" };

const [row] = rows as FundRow[];

test("a complete row becomes a fund", () => {
  const fund = toFundPack(row);
  assert.equal(fund.id, row.id);
  assert.equal(fund.lastChecked, row.last_checked);
  assert.deepEqual(fund.themes, row.rules.themes);
});

test("a fund with a missing rule or source is refused, and says why", () => {
  const { call, ...withoutCall } = row.rules;
  assert.throws(() => toFundPack({ ...row, rules: withoutCall as FundRow["rules"] }), /call\.status, call\.source/);
  assert.throws(
    () => toFundPack({ ...row, rules: { ...row.rules, call: { ...call, source: "http://fund.org" } } }),
    /"adaptation-fund" needs a valid: call\.source/,
  );
});

test("invalid nested rules cannot reach the results page", () => {
  const { rules } = row;
  const replace = (changes: object) => toFundPack({ ...row, rules: { ...rules, ...changes } });
  assert.throws(() => replace({ themes: { ...rules.themes, main: ["space"] } }), /themes/);
  assert.throws(() => replace({ themes: { ...rules.themes, otherPurposes: "false" } }), /themes.otherPurposes/);
  assert.throws(() => replace({ themes: { ...rules.themes, guidance: { text: "No source" } } }), /themes.guidance/);
  assert.throws(() => replace({ criteria: [{ ...rules.criteria[0], guidance: { text: " ", source: row.url } }] }), /criteria\[0\].guidance/);
  assert.throws(() => replace({ criteria: [null] }), /criteria\[0\].text/);
  assert.throws(() => replace({ size: { text: " ", source: "https://" } }), /size.text, size.source/);
  assert.throws(() => replace({
    applicants: { ...rules.applicants, ngo: { route: "maybe", text: "Apply", source: "http://fund.org" } },
  }), /applicants.ngo.route, applicants.ngo.source/);
});
