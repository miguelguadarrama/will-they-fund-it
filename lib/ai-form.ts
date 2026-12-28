import type { ConverseCommandInput, Tool } from "@aws-sdk/client-bedrock-runtime";

/*
 * The AI model answers by filling in a form, sent as a tool it has to call. The schema requests
 * a complete set of fields and limits choices. The parser still checks the response.
 */

/** Everything in a Bedrock request except the model, which depends on where the app runs. */
export type AiRequest = Omit<ConverseCommandInput, "modelId">;

/** Sends a request and returns the filled-in form, or null if there isn't one. */
export type Ask = (request: AiRequest) => Promise<unknown>;

export const text = (description?: string) => ({ type: "string", ...(description && { description }) });
export const oneOf = (values: readonly string[], description?: string) => ({ ...text(description), enum: [...values] });
export const listOf = (items: object, description?: string) => ({ type: "array", items, ...(description && { description }) });
export const object = (properties: Record<string, object>) => ({ type: "object", properties, required: Object.keys(properties) });

export function formRequest(instructions: string, message: string, form: object, maxTokens: number): AiRequest {
  const name = "record_answer";
  const tool = { toolSpec: { name, description: "Records your answer.", inputSchema: { json: form } } } as Tool;
  return {
    system: [{ text: instructions }],
    messages: [{ role: "user", content: [{ text: message }] }],
    toolConfig: { tools: [tool], toolChoice: { tool: { name } } },
    // Always set a maximum: the default reserves the model's own and can hit the account's quota.
    // Temperature 0 keeps the answer for the same idea as steady as possible.
    inferenceConfig: { maxTokens, temperature: 0 },
  };
}

/** The tags mark where the idea starts and ends, so the text can't contain them itself. */
export const wrapIdea = (idea: string) => `<idea>\n${idea.replace(/<\/?idea>/gi, "").replaceAll("<", "&lt;")}\n</idea>`;

export const record = (value: unknown) => (value && typeof value === "object" ? value : {}) as Record<string, unknown>;

const ENTITIES: Record<string, string> = {
  rsquo: "’", lsquo: "‘", rdquo: "”", ldquo: "“", quot: '"', apos: "'", amp: "&", nbsp: " ",
  lt: "<", gt: ">", ndash: "–", mdash: "—", hellip: "…",
};

/** Models sometimes write a character as code, such as &rsquo;, &#8217;, &#x2019; or \\u2019. */
export const decoded = (value: string) => value
  .replace(/\\u([\da-f]{4})/gi, (_, hex) => String.fromCharCode(parseInt(hex, 16)))
  .replace(/&(?:#x([\da-f]+)|#(\d+)|(\w+));/gi, (match, hex, decimal, name) => {
    if (name) return Object.hasOwn(ENTITIES, name) ? ENTITIES[name] : match;
    const code = hex ? parseInt(hex, 16) : Number(decimal);
    // Leave control characters and impossible numbers as they are.
    return code >= 32 && code <= 0x10ffff ? String.fromCodePoint(code) : match;
  });

/** Text for people to read. */
export const prose = (value: unknown, max: number) =>
  typeof value !== "string" ? "" : decoded(value).trim().slice(0, max);
