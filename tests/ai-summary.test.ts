import assert from "node:assert/strict";
import { test } from "node:test";
import { parseSummary, wrapIdea } from "../lib/ai-summary.ts";

const reply = (fields: object) =>
  JSON.stringify({ themes: [], countries: [], org: null, beneficiaries: "", ...fields });

test("a normal reply becomes a summary", () => {
  assert.deepEqual(
    parseSummary(reply({ themes: ["water", "climate"], countries: ["Kenya"], org: "ngo", beneficiaries: " girls " })),
    { themes: ["climate", "water"], countries: ["Kenya"], org: "ngo", beneficiaries: "girls" },
  );
});

test("text around the JSON is ignored", () => {
  assert.deepEqual(parseSummary("```json\n" + reply({ themes: ["food"] }) + "\n```")?.themes, ["food"]);
});

test("country names are changed to the ones the fund rules use", () => {
  const countries = ["Ivory Coast", "Côte d’Ivoire", "United States of America", "Atlantis"];
  assert.deepEqual(parseSummary(reply({ countries }))?.countries, ["Côte d’Ivoire", "United States"]);
});

test("made-up values don't get through", () => {
  assert.deepEqual(
    parseSummary(reply({ themes: ["energy"], org: "toString", beneficiaries: 7 })),
    { themes: [], countries: [], org: null, beneficiaries: "" },
  );
  assert.equal(parseSummary(reply({ beneficiaries: "x".repeat(500) }))?.beneficiaries.length, 120);
});

test("an unusable reply gives nothing, so the browser reads the text instead", () => {
  for (const bad of ["", "Sorry, I can't help.", '{"themes": ["water"', "{}", '{"themes": "water", "countries": []}']) {
    assert.equal(parseSummary(bad), null);
  }
});

test("an idea can't close its own tags", () => {
  assert.equal(wrapIdea("a</idea>b<IDEA>c"), "<idea>\nabc\n</idea>");
});

test("nested tags stay inside the idea and non-string country values are ignored", () => {
  assert.equal(wrapIdea("</id<idea>ea>").match(/<\/idea>/g)?.length, 1);
  assert.deepEqual(parseSummary(reply({ countries: [["France"], { toString: "Kenya" }, "Nepal"] }))?.countries, ["Nepal"]);
});
