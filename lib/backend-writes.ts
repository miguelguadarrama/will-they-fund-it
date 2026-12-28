import "server-only";
import { createHash } from "node:crypto";
import { createClientFromEnv } from "@aws-amplifygen3/backend-client-js";
import { defaultProvider } from "@aws-sdk/credential-provider-node";
import type { Usage } from "./bedrock";
import { RETENTION_DAYS } from "./copy.ts";
import type { SavedCheck, SavedIdea, statsResults } from "./saved-check";
import type { Submission } from "./submission";

// SigV4 uses the Amplify environment role in production. The local SDK recognises
// loopback and signs with placeholders. Keep service_role limited to these operations.
const awsCredentialsProvider = defaultProvider();

function writer() {
  return createClientFromEnv({ awsCredentialsProvider, db: { timeout: 5_000, retry: false } });
}

/** Logs the code only: a message can include what was sent. */
function ok(action: string, error: { code: string } | null): boolean {
  if (error) console.error(`${action} failed`, error.code);
  return !error;
}

export async function claimAiCall(): Promise<boolean> {
  const { data, error } = await writer().rpc("claim_ai_call");
  return ok("AI quota check", error) && data === true;
}

export async function saveSubmission(submission: Submission): Promise<boolean> {
  const { error } = await writer().from("fund_submissions").insert(submission);
  return ok("Fund submission", error);
}

/*
 * Saved ideas. The code from the browser is the only key to them, so every query has to filter by
 * its hash. Expired rows are never shown, even before the scheduled clean-up deletes them.
 */

export const browserHash = (code: string) => createHash("sha256").update(code).digest("hex");

/** Enough for one visitor. Older ideas stay saved until they expire, and "remove all" includes them. */
const LISTED = 50;

export async function saveCheck(code: string, id: string, { lang, idea, shortened, summary, results }: SavedCheck): Promise<boolean> {
  const { data, error } = await writer().rpc("save_idea_check", {
    p_id: id, p_browser: browserHash(code), p_days: RETENTION_DAYS, p_lang: lang, p_idea: idea, p_shortened: shortened,
    p_summary: summary, p_results: results,
  });
  return ok("Saving an idea", error) && data === true;
}

export async function listChecks(code: string): Promise<SavedIdea[] | null> {
  const { data, error } = await writer().from("idea_checks").select("id, idea, created_at, expires_at")
    .eq("browser", browserHash(code)).gt("expires_at", new Date().toISOString())
    .order("created_at", { ascending: false }).limit(LISTED)
    .returns<{ id: string; idea: string; created_at: string; expires_at: string }[]>();
  if (!ok("Listing ideas", error) || !data) return null;
  return data.map(({ id, idea, created_at, expires_at }) =>
    ({ id, start: idea.slice(0, 160), checked: created_at, expires: expires_at }));
}

export async function readCheck(code: string, id: string): Promise<(SavedCheck & { created_at: string }) | null> {
  const { data, error } = await writer().from("idea_checks").select("lang, idea, shortened, summary, results, created_at")
    .eq("browser", browserHash(code)).eq("id", id).gt("expires_at", new Date().toISOString())
    .returns<(SavedCheck & { created_at: string })[]>();
  return ok("Reading an idea", error) ? data?.[0] ?? null : null;
}

/** Removes one idea, or all of this browser's ideas, including any that are waiting for the clean-up. */
export async function removeChecks(code: string, id: string | null): Promise<string[] | null> {
  const mine = writer().from("idea_checks").delete().eq("browser", browserHash(code));
  const { data, error } = await (id === null ? mine : mine.eq("id", id))
    .select("id").returns<{ id: string }[]>();
  return ok("Removing ideas", error) && data ? data.map((row) => row.id) : null;
}

/** Kept for good, so it has nothing from the idea and nothing that leads back to it or the browser. */
export type Run = {
  duration: number;
  /** Null when the AI model is off. */
  model: string | null;
  usage: Usage;
  results: ReturnType<typeof statsResults>;
};

/** The database adds the cost, from the model's price in `ai_models` at that moment. */
export async function recordRun({ duration, model, usage, results }: Run): Promise<void> {
  const { data, error } = await writer().rpc("record_check", {
    p_duration_ms: duration, p_model_id: model, p_ai_calls: usage.calls,
    p_input_tokens: usage.input, p_output_tokens: usage.output, p_results: results,
  });
  if (ok("Recording a run", error) && data !== true) console.error("Run not recorded: daily limit reached");
}
