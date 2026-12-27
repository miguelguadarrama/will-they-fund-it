"use server";

import { BedrockRuntimeClient, ConverseCommand } from "@aws-sdk/client-bedrock-runtime";
import { instructions, parseSummary, wrapIdea } from "@/lib/ai-summary";
import { claimAiCall } from "@/lib/backend-writes";
import { isLocale, type Locale } from "@/lib/i18n";
import { MAX_IDEA_LENGTH } from "@/lib/read-document";
import type { Summary } from "@/lib/types";

/** Set by Amplify's Bedrock integration, or in .env.local. With no region, the AI reader is off. */
const REGION = process.env.BEDROCK_REGION;
// Honour the profile pinned by Amplify. The default keeps local Nova development simple.
const MODEL = process.env.BEDROCK_MODEL_ID ?? "global.amazon.nova-2-lite-v1:0";

/** People are waiting, and the browser can read the text itself if this takes too long. */
const TIMEOUT_MS = 15_000;

const bedrock = REGION ? new BedrockRuntimeClient({ region: REGION, maxAttempts: 1 }) : null;

/**
 * Asks the AI model for a summary of the idea. Returns null when it can't give one: it is off,
 * today's calls are used up, or the call failed. Anyone can send a request here, so the text is
 * checked and a call is claimed before anything is spent.
 */
export async function readWithAI(text: string, lang: Locale = "en"): Promise<Summary | null> {
  if (!bedrock || typeof lang !== "string" || !isLocale(lang)) return null;
  if (typeof text !== "string" || text.length > MAX_IDEA_LENGTH || text.trim().length < 20) return null;

  try {
    // One reservation per attempt, including failed calls. Never retry a billed operation.
    const signal = AbortSignal.timeout(TIMEOUT_MS);
    if (!(await claimAiCall()) || signal.aborted) return null;

    const { output, stopReason, usage } = await bedrock.send(
      new ConverseCommand({
        modelId: MODEL,
        system: [{ text: instructions(lang) }],
        messages: [{ role: "user", content: [{ text: wrapIdea(text) }] }],
        // Always set: the default reserves the model's maximum and can hit the account's quota.
        // Temperature 0 keeps the summary of the same idea as steady as possible.
        inferenceConfig: { maxTokens: 250, temperature: 0 },
      }),
      { abortSignal: signal },
    );

    const reply = output?.message?.content?.map((block) => block.text ?? "").join("") ?? "";
    const summary = stopReason === "end_turn" ? parseSummary(reply) : null;
    // Token counts and the outcome only: never the idea or the reply.
    console.info(
      `AI reader: ${summary ? "ok" : "unusable reply"}, stop ${stopReason}, ${usage?.inputTokens} tokens in, ${usage?.outputTokens} out`,
    );
    return summary;
  } catch (error) {
    console.error("AI reader failed:", error instanceof Error ? error.name : "unknown error");
    return null;
  }
}
