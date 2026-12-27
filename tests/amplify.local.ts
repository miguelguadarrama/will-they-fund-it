// Opt in with pnpm test:amplify. Never take a target or credentials from .env.
import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import { test } from "node:test";
import { createClient } from "@aws-amplifygen3/backend-client-js";
import { toFundPack, type FundRow } from "../lib/fund-pack.ts";

function local(...args: string[]) {
  const result = execFileSync("aws", ["amplifygen3", "local", ...args, "--output", "json"], {
    encoding: "utf8",
  });
  return JSON.parse(result);
}

const { data } = local("status");
assert.equal(data.local, "running", "Start the Docker backend with aws amplifygen3 local run");
assert.ok(["localhost", "127.0.0.1", "[::1]"].includes(new URL(data.endpoint).hostname));
const visitor = createClient(data.endpoint, data.publishable_key);

test("the public Data API returns complete, listed funds only", async () => {
  const { data: funds, error } = await visitor.from("funds").select("*").returns<(FundRow & { listed: boolean })[]>();
  assert.equal(error, null);
  assert.ok(funds?.length);
  const sgp = funds.find((fund) => fund.id === "gef-small-grants-programme");
  assert.equal(sgp?.rules.themes.otherPurposes, true);
  assert.ok(sgp.rules.themes.guidance?.source);
  for (const fund of funds) {
    assert.equal(fund.listed, true);
    toFundPack(fund);
  }
});

test("the publishable key cannot read private data or reserve model calls", async () => {
  for (const table of ["fund_submissions", "ai_calls"]) {
    const response = await visitor.from(table).select("*", { head: true });
    assert.equal(response.status, 401, table);
  }
  assert.equal((await visitor.rpc("claim_ai_call")).status, 401);
});

test("only the server can write, and the quota stops at 1,400 per UTC day", () => {
  // One SQL session. Other callers never see the test counter.
  const results = local("db", "query", `
    begin;
    select has_any_column_privilege('anon', 'public.fund_submissions', 'INSERT') as public_insert,
           has_function_privilege('service_role', 'public.claim_ai_call()', 'EXECUTE') as server_claim;
    insert into public.ai_calls (day, calls) values ((now() at time zone 'utc')::date, 1399)
      on conflict (day) do update set calls = 1399;
    select public.claim_ai_call() as last_slot;
    select public.claim_ai_call() as over_limit;
    rollback;
  `, "--all-results");
  assert.deepEqual(results[1].rows, [{ public_insert: "f", server_claim: "t" }]);
  assert.deepEqual(results[3].rows, [{ last_slot: "t" }]);
  assert.deepEqual(results[4].rows, [{ over_limit: "f" }]);
  assert.equal(results[5].command, "ROLLBACK");
});
