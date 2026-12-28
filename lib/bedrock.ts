import "server-only";
import { BedrockRuntimeClient, ConverseCommand } from "@aws-sdk/client-bedrock-runtime";
import type { AiRequest } from "./ai-form.ts";
import { claimAiCall } from "./backend-writes.ts";

// Honour the profile pinned by Amplify. The default keeps local Nova development simple.
const MODEL = process.env.BEDROCK_MODEL_ID ?? "global.amazon.nova-2-lite-v1:0";

/** Its ID in `ai_models`. Amplify can pin the model as an ARN, which includes the AWS account number. */
export const MODEL_ID = MODEL.split("/").at(-1)!;

/** What Bedrock reported over one check. A call that fails or times out reports nothing. */
export type Usage = { calls: number; input: number; output: number };

/** For each call. People are waiting, and a check makes two rounds of calls. */
const TIMEOUT_MS = 15_000;

/**
 * The live evaluation uses the same quota, timeout and response checks as the app.
 * `total` adds up the tokens of one check.
 */
export function bedrockReader(region: string) {
  const bedrock = new BedrockRuntimeClient({ region, maxAttempts: 1 });
  return async (request: AiRequest, total?: Usage): Promise<unknown> => {
    try {
      // One reservation per attempt, including failed calls. Never retry a billed operation.
      const signal = AbortSignal.timeout(TIMEOUT_MS);
      if (!(await claimAiCall()) || signal.aborted) return null;

      const { output, stopReason, usage } = await bedrock.send(
        new ConverseCommand({ modelId: MODEL, ...request }),
        { abortSignal: signal },
      );
      if (total && usage) {
        total.calls++;
        total.input += usage.inputTokens ?? 0;
        total.output += usage.outputTokens ?? 0;
      }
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
