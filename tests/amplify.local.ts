// Opt in with pnpm test:amplify. Never take a target or credentials from .env.
import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import { test } from "node:test";
import { createClient } from "@aws-amplifygen3/backend-client-js";
import { listChecks, readCheck, removeChecks, saveCheck } from "../lib/backend-writes.ts";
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
// The server-only history helpers use these settings. Always override any inherited target.
process.env.AMPLIFY_BACKEND_URL = data.endpoint;
process.env.AMPLIFY_BACKEND_PUBLISHABLE_KEY = data.publishable_key;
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
  for (const table of ["fund_submissions", "ai_calls", "idea_checks", "check_stats", "ai_models"]) {
    const response = await visitor.from(table).select("*", { head: true });
    assert.equal(response.status, 401, table);
  }
  assert.equal((await visitor.rpc("claim_ai_call")).status, 401);
  const check = { p_browser: "0".repeat(64), p_days: 30, p_lang: "en", p_idea: "A fictional idea", p_shortened: false, p_summary: {}, p_results: [] };
  assert.equal((await visitor.rpc("save_idea_check", check)).status, 401);
  const run = { p_duration_ms: 1, p_model_id: null, p_ai_calls: 0, p_input_tokens: 0, p_output_tokens: 0, p_results: [] };
  assert.equal((await visitor.rpc("record_check", run)).status, 401);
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

test("ideas are kept for the promised time, up to 500 per UTC day", () => {
  const save = "public.save_idea_check(repeat('0', 64), 30, 'en', 'A fictional idea', false, '{}', '[]')";
  const results = local("db", "query", `
    begin;
    delete from public.idea_checks;
    insert into public.idea_checks (browser, expires_at, lang, idea, summary, results)
      select repeat('0', 64), now() + interval '1 day', 'en', 'A fictional idea', '{}', '[]' from generate_series(1, 499);
    select ${save} as last_slot;
    select ${save} as over_limit;
    select count(*) as promised from public.idea_checks where expires_at = created_at + interval '30 days';
    rollback;
  `, "--all-results");
  assert.deepEqual(results[3].rows, [{ last_slot: "t" }]);
  assert.deepEqual(results[4].rows, [{ over_limit: "f" }]);
  assert.deepEqual(results[5].rows, [{ promised: "1" }]);
  assert.equal(results[6].command, "ROLLBACK");
});

test("runs are recorded with the model's price at the time, and the server can't change them", () => {
  const nova = "global.amazon.nova-2-lite-v1:0";
  const record = (model: string) => `select public.record_check(8000, ${model}, 7, 20000, 5000, '[]')`;
  const results = local("db", "query", `
    begin;
    create temp table before on commit drop as select coalesce(max(id), 0) as id from public.check_stats;
    ${record(`'${nova}'`)};
    update public.ai_models set input_usd_per_million = 100 where id = '${nova}';
    ${record("'a-new-model'")};
    ${record("null")};
    select model_id, cost_usd from public.check_stats where id > (select id from before) order by id;
    select has_table_privilege('service_role', 'public.check_stats', 'INSERT') as can_add,
           has_table_privilege('service_role', 'public.check_stats', 'UPDATE, DELETE, TRUNCATE') as can_change;
    rollback;
  `, "--all-results");
  assert.deepEqual(results[6].rows, [
    // 20,000 x $0.32 + 5,000 x $2.63, per million.
    { model_id: nova, cost_usd: "0.019550" },
    { model_id: "a-new-model", cost_usd: null },
    { model_id: null, cost_usd: "0.000000" },
  ]);
  assert.deepEqual(results[7].rows, [{ can_add: "t", can_change: "f" }]);
  assert.equal(results[8].command, "ROLLBACK");
});

test("at most 10,000 runs are recorded per UTC day", () => {
  const record = "select public.record_check(1, null, 0, 0, 0, '[]') as recorded";
  const results = local("db", "query", `
    begin;
    insert into public.check_stats (duration_ms, ai_calls, input_tokens, output_tokens, results)
      select 1, 0, 0, 0, '[]' from generate_series(1, 9999 - (
        select count(*) from public.check_stats
        where created_at >= date_trunc('day', now() at time zone 'utc') at time zone 'utc'));
    ${record};
    ${record};
    rollback;
  `, "--all-results");
  assert.deepEqual(results[2].rows, [{ recorded: "t" }]);
  assert.deepEqual(results[3].rows, [{ recorded: "f" }]);
  assert.equal(results[4].command, "ROLLBACK");
});

test("a row ID alone cannot read or remove another browser's check", async (t) => {
  const a = crypto.randomUUID();
  const b = crypto.randomUUID();
  const id = crypto.randomUUID();
  const other = crypto.randomUUID();
  t.after(async () => {
    await removeChecks(a, null);
    await removeChecks(b, null);
  });
  const check = {
    lang: "en" as const, idea: "A fictional idea for growing rice.", shortened: false,
    summary: { themes: [], countries: [], org: null, beneficiaries: "" }, results: [],
  };
  assert.ok(await saveCheck(a, id, check));
  assert.equal(await saveCheck(a, id, check), false);
  assert.ok(await saveCheck(b, other, check));
  assert.deepEqual((await listChecks(b))?.map((row) => row.id), [other]);
  assert.equal(await readCheck(b, id), null);
  assert.deepEqual(await removeChecks(b, id), []);
  assert.deepEqual(await removeChecks(b, null), [other]);
  assert.ok(await readCheck(a, id));
  assert.deepEqual(await removeChecks(a, id), [id]);
  assert.deepEqual(await listChecks(a), []);
});
