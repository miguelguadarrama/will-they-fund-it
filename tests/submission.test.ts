import assert from "node:assert/strict";
import { test } from "node:test";
import { parseSubmission, publicUrl } from "../lib/submission.ts";

const TODAY = new Date("2026-12-27T12:00:00Z");
const VALID: Record<string, string | string[]> = {
  name: "River Fund",
  description: "Small grants for community water ideas.",
  themes: ["water"],
  website_url: "www.riverfund.org",
  guidance_url: "https://riverfund.org/files/guidelines.pdf",
  regions: "East Africa",
  applicants: ["ngo"],
  call_status: "rolling",
  contact_name: "Sam Lee",
  contact_email: "sam@riverfund.org",
  authority: "yes",
};

function parse(changes: Record<string, string | string[]> = {}) {
  const form = new FormData();
  for (const [key, value] of Object.entries({ ...VALID, ...changes })) {
    for (const item of [value].flat()) form.append(key, item);
  }
  return parseSubmission(form, TODAY);
}

test("a complete submission is accepted, and its web address tidied", () => {
  const { submission, errors } = parse();
  assert.deepEqual(errors, {});
  assert.equal(submission?.website_url, "https://www.riverfund.org/");
  assert.equal(submission?.grant_size, null);
});

test("an empty form names every required answer", () => {
  assert.deepEqual(Object.keys(parseSubmission(new FormData(), TODAY).errors).sort(), [
    "applicants", "authority", "call_status", "contact_email", "contact_name", "description",
    "guidance_url", "name", "regions", "themes", "website_url",
  ]);
});

test("follow-up answers are only needed when they apply", () => {
  assert.ok(parse({ themes: ["other"] }).errors.other_theme);
  assert.ok(parse({ call_status: "open" }).errors.closes_on);
  assert.ok(parse({ call_status: "open", closes_on: "2026-11-01" }).errors.closes_on);
  assert.equal(parse({ call_status: "open", closes_on: "2027-03-01" }).submission?.closes_on, "2027-03-01");
  assert.equal(parse({ closes_on: "2027-03-01" }).submission?.closes_on, null);
});

test("made-up options and overlong answers are refused", () => {
  assert.ok(parse({ themes: ["space"] }).errors.themes);
  assert.ok(parse({ call_status: "toString" }).errors.call_status);
  assert.ok(parse({ description: "a".repeat(301) }).errors.description);
});

test("only public web addresses are accepted", () => {
  for (const ok of ["fund.org", "http://fund.org/a b".replace(" ", "%20"), "https://www.fund.org/rules.pdf#p=2"]) {
    assert.ok(publicUrl(ok), ok);
  }
  for (const bad of [
    "", "fund", "localhost:3000", "http://localhost/", "http://127.0.0.1/", "http://169.254.169.254/latest/meta-data",
    "http://2130706433/", "http://[::1]/", "https://db.internal/", "https://user:pass@fund.org", "https://fund.org:8443/",
    "javascript:alert(1)", "file:///etc/passwd", "ftp://fund.org",
  ]) {
    assert.equal(publicUrl(bad), null, bad);
  }
});

test("invalid calendar days, false declarations and oversized normalised links fail before saving", () => {
  assert.ok(parse({ call_status: "open", closes_on: "2027-02-29" }).errors.closes_on);
  assert.ok(parse({ authority: "no" }).errors.authority);
  assert.ok(parse({ website_url: "fund.org/" + "é".repeat(100) }).errors.website_url);
});
