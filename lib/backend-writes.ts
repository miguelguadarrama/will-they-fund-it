import "server-only";
import { createClientFromEnv } from "@aws-amplifygen3/backend-client-js";
import { defaultProvider } from "@aws-sdk/credential-provider-node";
import type { Submission } from "./submission";

// SigV4 uses the Amplify environment role in production. The local SDK recognises
// loopback and signs with placeholders. Keep service_role limited to these operations.
const awsCredentialsProvider = defaultProvider();

function writer() {
  return createClientFromEnv({ awsCredentialsProvider, db: { timeout: 5_000, retry: false } });
}

export async function claimAiCall(): Promise<boolean> {
  const { data, error } = await writer().rpc("claim_ai_call");
  if (error) {
    console.error("AI quota check failed", error.code);
    return false;
  }
  return data === true;
}

export async function saveSubmission(submission: Submission): Promise<boolean> {
  const { error } = await writer().from("fund_submissions").insert(submission);
  if (error) console.error("Fund submission failed", error.code);
  return !error;
}
