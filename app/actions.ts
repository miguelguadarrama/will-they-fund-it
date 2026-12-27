"use server";

import { bedrockReader } from "@/lib/bedrock";
import { checkWithAI, type IdeaCheck } from "@/lib/ai-assessment";
import { getFunds } from "@/lib/funds";
import { isLocale, type Locale } from "@/lib/i18n";
import { MAX_IDEA_LENGTH } from "@/lib/read-document";

/** Set by Amplify's Bedrock integration, or in .env.local. With no region, the AI model is off. */
const REGION = process.env.BEDROCK_REGION;
const ask = REGION ? bedrockReader(REGION) : null;

/**
 * Compares the applicant's full text with every listed fund. Each part of the answer is sent to the
 * browser as soon as it's ready. Returns null when the AI model is off. Anyone can send a request
 * here, so the text is checked first and the fund rules always come from our own list.
 */
export async function checkIdea(idea: string, lang: Locale = "en"): Promise<IdeaCheck | null> {
  if (!ask || typeof lang !== "string" || !isLocale(lang)) return null;
  if (typeof idea !== "string" || idea.length > MAX_IDEA_LENGTH || idea.trim().length < 20) return null;

  try {
    // The model reads the original English rules, which the translations are based on.
    return checkWithAI(idea, await getFunds("en"), lang, ask);
  } catch (error) {
    console.error("Funds not loaded for a check:", error instanceof Error ? error.name : "unknown error");
    return null;
  }
}
