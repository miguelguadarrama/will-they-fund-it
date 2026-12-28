"use server";

import { browserHash, listChecks, readCheck, recordRun, removeChecks } from "@/lib/backend-writes";
import { bedrockReader, MODEL_ID } from "@/lib/bedrock";
import { checkWithAI, type IdeaCheck } from "@/lib/ai-assessment";
import { isCode } from "@/lib/browser-code";
import { browserCode, setBrowserCode } from "@/lib/idea-cookie";
import { getFunds } from "@/lib/funds";
import { isLocale, type Locale } from "@/lib/i18n";
import { messages } from "@/lib/i18n/server";
import { offerSave } from "@/lib/offer-save";
import { MAX_IDEA_LENGTH } from "@/lib/read-document";
import { reopen, savedCheck, statsResults, type Reopened, type SavedIdea } from "@/lib/saved-check";

/** Set by Amplify's Bedrock integration, or in .env.local. With no region, the AI model is off. */
const REGION = process.env.BEDROCK_REGION;
const ask = REGION ? bedrockReader(REGION) : null;

/** Provider errors may include what was sent. Only log the error class. */
function report(what: string, error: unknown): null {
  console.error(what, error instanceof Error ? error.name : "unknown error");
  return null;
}

/** A separate round trip lets the check work even when the browser refuses cookies.
 * Only accept a legacy code when there is no cookie. Never replace an existing identity.
 * True confirms the browser has already returned the matching cookie. */
export async function prepareIdeas(legacy: string | null): Promise<boolean> {
  if (legacy !== null && !isCode(legacy)) return false;
  const current = await browserCode();
  if (current && legacy && current !== legacy) return false;
  await setBrowserCode(current ?? legacy ?? crypto.randomUUID());
  return current !== null;
}

/**
 * Stream the summary and each fund as soon as they're ready. Without a model the
 * browser can still perform its basic check. Keep recording usage even on cancellation.
 * The browser invokes the returned save action only when it reaches results.
 */
export async function checkIdea(
  idea: string, lang: Locale = "en", shortened = false,
): Promise<(IdeaCheck & { id: string; save: Promise<(() => Promise<boolean>) | null> }) | null> {
  if (typeof lang !== "string" || !isLocale(lang)) return null;
  if (typeof idea !== "string" || idea.length > MAX_IDEA_LENGTH || idea.trim().length < 20) return null;
  const started = performance.now();

  try {
    const id = crypto.randomUUID();
    const code = await browserCode();
    // The model reads the original English rules, which the translations are based on.
    const funds = await getFunds("en");
    const usage = { calls: 0, input: 0, output: 0 };
    const check: IdeaCheck = ask
      ? checkWithAI(idea, funds, lang, (request) => ask(request, usage))
      : { summary: Promise.resolve(null), assessments: {} };

    const finish = async () => {
      try {
        const result = await savedCheck(check, idea, shortened === true, funds, lang, await messages(lang));
        const duration = Math.round(performance.now() - started);
        // Keep the request open until recording finishes. Amplify can stop work left to after().
        await recordRun({ duration, model: ask && MODEL_ID, usage, results: statsResults(result) })
          .catch((error) => report("Run not recorded:", error));
        return code ? offerSave(browserHash(code), id, result) : null;
      } catch (error) {
        return report("Check not saved:", error);
      }
    };

    return { ...check, id, save: finish() };
  } catch (error) {
    return report("Funds not loaded for a check:", error);
  }
}

const isId = (id: unknown): id is string => typeof id === "string" && /^[\da-f]{8}(-[\da-f]{4}){3}-[\da-f]{12}$/.test(id);

/** This browser's saved ideas, newest first. Null if they can't be loaded. */
export async function listIdeas(): Promise<SavedIdea[] | null> {
  const code = await browserCode();
  if (!code) return [];
  return listChecks(code).catch((error) => report("Ideas not listed:", error));
}

export async function openIdea(id: string): Promise<Reopened | null> {
  const code = await browserCode();
  if (!code || !isId(id)) return null;
  try {
    const row = await readCheck(code, id);
    return row && reopen(row, row.created_at, await messages(row.lang));
  } catch (error) {
    return report("Idea not opened:", error);
  }
}

/** Removes one saved idea, or all of this browser's with a null `id`. Returns the removed IDs. */
export async function removeIdeas(id: string | null): Promise<string[] | null> {
  const code = await browserCode();
  if (!code || (id !== null && !isId(id))) return null;
  return removeChecks(code, id).catch((error) => report("Ideas not removed:", error));
}
