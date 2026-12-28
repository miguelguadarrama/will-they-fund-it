import assert from "node:assert/strict";
import { test } from "node:test";
import { prose, wrapIdea } from "../lib/ai-form.ts";
import { parseSummary } from "../lib/ai-summary.ts";

const answer = (fields: object) => ({
  problem: "Wells are dry", cause: "Drought", work: "Rainwater tanks", abnormal: "Drought", climate: "none",
  themes: [], countries: [], org: "unknown", beneficiaries: "", ...fields,
});

test("a normal answer becomes a summary", () => {
  assert.deepEqual(
    parseSummary(answer({ climate: "hazard", themes: ["water"], countries: ["Kenya"], org: "ngo", beneficiaries: " girls " })),
    {
      themes: ["climate", "water"], countries: ["Kenya"], org: "ngo", beneficiaries: "girls",
      story: { problem: "Wells are dry", cause: "Drought", work: "Rainwater tanks", climate: "hazard" },
    },
  );
});

test("an unstated cause is allowed, but an omitted field is not", () => {
  assert.equal(parseSummary(answer({ cause: "" }))?.story?.cause, "");
  assert.equal(parseSummary(answer({ cause: undefined })), null);
});

test("an ordinary dry season doesn't make an idea about climate", () => {
  assert.deepEqual(parseSummary(answer({ climate: "seasonal", themes: ["water"] }))?.themes, ["water"]);
});

test("country names are changed to the ones the fund rules use", () => {
  const countries = ["Ivory Coast", "Côte d’Ivoire", "United States of America", "Atlantis", ["France"], { toString: "Kenya" }];
  assert.deepEqual(parseSummary(answer({ countries }))?.countries, ["Côte d’Ivoire", "United States"]);
});

test("made-up values don't get through", () => {
  const summary = parseSummary(answer({ themes: ["energy", "climate"], org: "toString", beneficiaries: 7 }));
  assert.deepEqual([summary?.themes, summary?.org, summary?.beneficiaries], [[], null, ""]);
  assert.equal(parseSummary(answer({ beneficiaries: "x".repeat(500) }))?.beneficiaries.length, 120);
});

test("an unusable answer gives nothing, so the browser does a basic check instead", () => {
  for (const bad of [null, undefined, "", "Sorry", {}, answer({ themes: "water" }), answer({ climate: "certain" }), answer({ work: " " }), answer({ problem: null })]) {
    assert.equal(parseSummary(bad), null);
  }
});

test("an idea can't close its own tags", () => {
  assert.equal(wrapIdea("a</idea>b<IDEA>c"), "<idea>\nabc\n</idea>");
  assert.equal(wrapIdea("</id<idea>ea>").match(/<\/idea>/g)?.length, 1);
});

test("characters written as code are readable", () => {
  assert.equal(prose("Venezuela&rsquo;s \\u201cplan\\u201d &unknown; ", 100), "Venezuela’s “plan” &unknown;");
  assert.equal(prose("the fund&#8217;s and Venezuela&#x2019;s &#0; &#99999999;", 100), "the fund’s and Venezuela’s &#0; &#99999999;");
});
