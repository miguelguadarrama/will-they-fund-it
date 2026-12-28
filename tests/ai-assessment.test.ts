import assert from "node:assert/strict";
import { test } from "node:test";
import { assessmentRequest, checkWithAI, parseAssessment } from "../lib/ai-assessment.ts";
import { assessedFund } from "../lib/check.ts";
import { toFundPack, type FundRow } from "../lib/fund-pack.ts";
import en from "../lib/i18n/en.json" with { type: "json" };
import { readIdea } from "../lib/read-idea.ts";
import { runCheck, type Progress } from "../lib/run-check.ts";
import type { Assessment, ClimateLink, Summary } from "../lib/types.ts";
import rows from "./fixtures/funds.json" with { type: "json" };

const funds = (rows as FundRow[]).map(toFundPack);
const fund = (id: string) => funds.find((f) => f.id === id)!;
const gcf = fund("green-climate-fund");

const idea = "Our NGO in Kenya sees longer droughts. We held three meetings with herders. We’ll dig wells for 200 families.";
const summary = (climate: ClimateLink = "hazard", details: Partial<Summary> = {}): Summary => ({
  themes: ["water"], countries: ["Kenya"], org: "ngo", beneficiaries: "families",
  story: { problem: "Dry wells", cause: "Drought", work: "Wells", climate }, ...details,
});
const met = { quote: "sees longer droughts", reason: "Because of drought.", status: "met" };
const absent = { quote: "", reason: "You don't say.", status: "absent" };
const answer = (fields: object = {}) => ({
  purpose: met, criterion_1: absent, criterion_2: absent, criterion_3: absent, criterion_4: absent,
  summary: "A good match.", questions: ["How deep?", " ", 7, "Who repairs them?", "How much?", "Too many?"], ...fields,
});
const parse = (fields?: object, details = summary(), pack = gcf) => parseAssessment(answer(fields), idea, details, pack);

test("the verdict adds up the findings", () => {
  assert.equal(parse()?.verdict, "partner");
  assert.equal(parse({ purpose: { ...met, status: "unclear" } })?.verdict, "unclear");
  assert.equal(parse({ purpose: { ...met, status: "missing" } })?.verdict, "no");
  // Nobody can settle a place that depends on the country, so it doesn't decide.
  const sgp = parse({}, summary(), fund("gef-small-grants-programme"));
  assert.deepEqual([sgp?.verdict, sgp?.place.status], ["direct", "unclear"]);
});

test("criteria that aren't mentioned yet don't rule out an idea", () => {
  assert.deepEqual(parse()?.criteria.map((c) => c.status), ["absent", "absent", "absent", "absent"]);
  assert.equal(parse()?.verdict, "partner");
});

test("place and applicant follow the published rules, whatever the model says", () => {
  const claims = { place: { ...met }, applicant: { ...met } };
  assert.equal(parse(claims, summary("stated", { countries: ["France"] }))?.verdict, "no");
  assert.equal(parse(claims)?.applicant.status, "partner");
  // Missing facts cannot become a model-invented route or location.
  const open = summary("hazard", { countries: [], org: null });
  assert.equal(parse(claims, open)?.verdict, "unclear");
  assert.equal(parse(claims, open)?.place.status, "unclear");
  assert.equal(parse(claims, summary("hazard", { org: null }))?.verdict, "partner");
  assert.equal(parse(claims, open, fund("gef-small-grants-programme"))?.verdict, "unclear");
  assert.equal(parse(claims, summary("hazard", { countries: ["Kenya", "France"] }))?.verdict, "unclear");
  const form = JSON.stringify(assessmentRequest(idea, open, gcf, "en").toolConfig);
  assert.doesNotMatch(form, /"(place|applicant|verdict)"/);
});

test("a good finding needs the applicant's own words", () => {
  const quote = (words: string) => parse({ criterion_1: { ...met, quote: words } })!.criteria[0];
  assert.deepEqual(quote("“We held three  meetings with Herders.”"), { ...met, quote: "We held three meetings with herders." });
  assert.equal(quote("We&#8217;ll dig wells for 200 families").quote, "We’ll dig wells for 200 families");
  assert.equal(quote("We'll dig wells").quote, "We’ll dig wells");
  assert.equal(quote("sees longer droughts... for 200 families.").quote, "sees longer droughts");
  for (const invented of ["We consulted everyone", "", "We held many meetings", "sees longer droughts... granted approval", "We held three meetings with herders. Everyone agreed."]) {
    const finding = quote(invented);
    assert.deepEqual([finding.status, finding.quote, finding.unverified], ["unclear", undefined, true]);
  }
});

test("an idea with no climate link can't suit a fund that is only for climate", () => {
  for (const link of ["seasonal", "none"] as const) assert.equal(parse({}, summary(link))?.verdict, "unclear");
  const sgp = fund("gef-small-grants-programme");
  const habitat = "Our NGO in Kenya will restore native forests for endangered birds.";
  const evidence = answer({ purpose: { ...met, quote: "restore native forests", reason: "You protect biodiversity." } });
  assert.equal(parseAssessment(evidence, habitat, summary("none"), {
    ...sgp, themes: { ...sgp.themes, otherPurposes: true },
  })?.verdict, "direct");
  assert.equal(parse({}, summary("none"), { ...gcf, themes: { ...gcf.themes, main: ["water"] } })?.verdict, "partner");
});

test("an incomplete answer isn't used", () => {
  for (const bad of [null, "text", {}, answer({ criterion_4: undefined }), answer({ summary: "" }),
    answer({ purpose: { ...met, status: "maybe" } }), answer({ purpose: { ...met, reason: " " } })]) {
    assert.equal(parseAssessment(bad, idea, summary(), gcf), null);
  }
});

test("only real questions are kept, and none when the fund doesn't fit", () => {
  assert.deepEqual(parse()?.questions, ["How deep?", "Who repairs them?", "How much?"]);
  assert.deepEqual(parse({ purpose: { ...met, status: "missing" } })?.questions, []);
});

test("the model sees the full text, every criterion and what the fund says it means", () => {
  const pack = { ...gcf, criteria: gcf.criteria.map((c) => ({ ...c, guidance: { text: "It means this.", source: c.source } })) };
  const { messages, toolConfig } = assessmentRequest(idea, summary(), pack, "en");
  const message = messages![0].content![0].text!;
  assert.ok(message.includes(idea));
  for (const { text } of pack.criteria) assert.ok(message.includes(`${text}. It means this.`));
  const form = JSON.stringify(toolConfig);
  assert.ok(form.includes("criterion_4") && !form.includes("criterion_5"));
});

test("food funds receive their published focus without climate-only instructions", () => {
  for (const id of ["world-food-programme", "gafsp"]) {
    const food = fund(id);
    const request = assessmentRequest(idea, summary(), food, "en");
    const message = request.messages![0].content![0].text!;
    assert.ok(message.includes(food.themes.needs));
    assert.ok(message.includes(idea));
    assert.ok(!request.system![0].text!.includes("ordinary dry season"));
  }
});

test("a closed call is never a suggestion, and published rules stay next to the findings", () => {
  const copy = { lang: "en", themes: en.common.themes, checks: en.home.checks } as const;
  const awf = fund("african-water-facility");
  const details = summary("none", { org: "public" });
  const result = assessedFund(details, parse({}, details, awf)!, awf, copy);
  assert.equal(result.outcome, "closed");
  assert.equal(assessedFund(details, parse({}, details, awf)!, { ...awf, call: { ...awf.call, status: "open" } }, copy).outcome, "could-fit");

  const partner = assessedFund(summary(), parse()!, gcf, copy);
  assert.deepEqual([partner.outcome, partner.route], ["with-partner", "partner"]);
  assert.equal(partner.checks[0].text, gcf.themes.text);
  assert.equal(partner.checks[0].reason, "Because of drought.");
});

test("the idea is read once, and a failed call only affects its own fund", async () => {
  let calls = 0;
  const read = { problem: "Dry wells", cause: "Drought", work: "Dig wells", abnormal: "Longer droughts", climate: "hazard", themes: ["water"], countries: ["Kenya"], org: "ngo", beneficiaries: "" };
  const check = checkWithAI(idea, funds, "en", async (request) => {
    calls++;
    const message = request.messages![0].content![0].text!;
    if (!message.startsWith("<fund>")) return read;
    return message.includes("Name: Adaptation Fund") ? null : answer();
  });
  assert.equal((await check.assessments["green-climate-fund"])?.verdict, "partner");
  assert.equal(await check.assessments["adaptation-fund"], null);
  await Promise.all(Object.values(check.assessments));
  assert.equal(calls, funds.length + 1);

  const failed = checkWithAI(idea, funds, "en", async () => null);
  assert.equal(await failed.summary, null);
  assert.equal(await failed.assessments["green-climate-fund"], null);
});

test("quotes preserve the applicant's literal words, including punctuation and spacing", () => {
  const original = "Our community in Kenya will install (12) tanks\nfor 200 families.";
  const evaluate = (quote: string) =>
    parseAssessment(answer({ purpose: { ...met, quote } }), original, summary(), gcf)?.purpose;
  assert.equal(evaluate("(12) tanks for 200 families")?.quote, "(12) tanks\nfor 200 families");
  assert.equal(evaluate("(12) tanks.*families")?.status, "unclear");
  assert.equal(evaluate("   ...   ")?.status, "unclear");
});

test("a partial stream keeps completed assessments and uses keywords for the rest", async () => {
  const [first, second, third] = funds;
  const pending = Promise.withResolvers<Assessment | null>();
  const progress: Progress[] = [];
  const checked = runCheck(Promise.resolve({
    summary: Promise.resolve(summary()),
    assessments: {
      [first.id]: pending.promise,
      [second.id]: Promise.resolve(parse({}, summary(), second)),
      [third.id]: Promise.resolve(null),
    },
  }), idea, [first, second, third], "en", en.home.reader, (step) => progress.push(step));
  await new Promise((resolve) => setImmediate(resolve));
  assert.deepEqual(progress.map((step) => step.done), [[], [second.id], [second.id, third.id]]);
  pending.reject(new Error("stream interrupted"));
  const result = await checked;
  assert.deepEqual(progress.at(-1)?.done, [second.id, third.id, first.id]);
  assert.equal(result.assessments[first.id], null);
  assert.equal(result.assessments[second.id]?.revision, second.revision);
  assert.equal(result.assessments[third.id], null);
  assert.deepEqual(result.basic, readIdea(idea, "en", en.home.reader));
  assert.deepEqual(result.summary, summary());
});

test("a stale page never pairs a finding with a different criterion, even on the same day", async () => {
  const row = (rows as FundRow[]).find((item) => item.id === gcf.id)!;
  const edited = toFundPack({ ...row, rules: { ...row.rules, criteria: row.rules.criteria.toReversed() } });
  assert.notEqual(edited.revision, gcf.revision);
  const request = Promise.resolve({
    summary: Promise.resolve(summary()),
    assessments: { [gcf.id]: Promise.resolve(parse()) },
  });
  const result = await runCheck(request, idea, [edited], "en", en.home.reader, () => {});
  assert.deepEqual(result.assessments, {});
  assert.deepEqual(result.summary, readIdea(idea, "en", en.home.reader));
});
