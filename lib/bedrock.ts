import "server-only";
import { BedrockRuntimeClient, ConverseCommand } from "@aws-sdk/client-bedrock-runtime";
import type { Ask } from "./ai-form.ts";
import { claimAiCall } from "./backend-writes.ts";

// Honour the profile pinned by Amplify. The default keeps local Nova development simple.
const MODEL = process.env.BEDROCK_MODEL_ID ?? "global.amazon.nova-2-lite-v1:0";

/** For each call. People are waiting, and a check makes two rounds of calls. */
const TIMEOUT_MS = 15_000;

/** The live evaluation uses the same quota, timeout and response checks as the app. */
export function bedrockReader(region: string): Ask {
  const bedrock = new BedrockRuntimeClient({ region, maxAttempts: 1 });
  return async (request) => {
    try {
      // One reservation per attempt, including failed calls. Never retry a billed operation.
      const signal = AbortSignal.timeout(TIMEOUT_MS);
      if (!(await claimAiCall()) || signal.aborted) return null;

      const { output, stopReason, usage } = await bedrock.send(
        new ConverseCommand({ modelId: MODEL, ...request }),
        { abortSignal: signal },
      );
      // Token counts only: never the idea or the answer.
      console.info(`AI call: stop ${stopReason}, ${usage?.inputTokens} tokens in, ${usage?.outputTokens} out`);
      if (stopReason !== "tool_use") return null;
      const name = request.toolConfig?.toolChoice?.tool?.name;
      const answer = output?.message?.content?.find((block) => block.toolUse?.name === name);
      return answer?.toolUse?.input ?? null;
    } catch (error) {
      console.error("AI call failed:", error instanceof Error ? error.name : "unknown error");
      return null;
    }
  };
}
