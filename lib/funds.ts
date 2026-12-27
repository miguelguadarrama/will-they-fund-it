import "server-only";
import { localizeFund } from "./i18n/funds.ts";
import type { Locale } from "./i18n/index.ts";
import { createClientFromEnv } from "@aws-amplifygen3/backend-client-js";
import { toFundPack, type FundRow } from "./fund-pack.ts";
import type { FundPack } from "./types.ts";

/**
 * How long the fund list is reused, in seconds. A page that calls getFunds() takes on the same
 * lifetime: it stays static, and a visit after this long makes Next.js rebuild it in the background.
 */
const ONE_DAY = 86400;

/** Refreshes those pages early: `aws amplifygen3 cache revalidate --tag funds`. */
const FUNDS_TAG = "funds";

/**
 * Every listed fund, in alphabetical order.
 *
 * Runs when a page is built or refreshed, not when someone visits it. It throws rather than
 * return a short list: a failed build keeps the last deployment live, and a failed refresh
 * keeps the last good page.
 */
export async function getFunds(lang: Locale): Promise<FundPack[]> {
  const backend = createClientFromEnv({
    global: {
      fetch: (input, init) =>
        fetch(input, { ...init, next: { revalidate: ONE_DAY, tags: [FUNDS_TAG] } }),
    },
  });

  const { data, error } = await backend
    .from("funds")
    .select("id, name, url, last_checked, review_note, rules")
    .returns<FundRow[]>();

  if (error) throw new Error(`Funds not loaded: ${error.code} ${error.message}`);
  // A missing access policy also reads as an empty list, with no error.
  if (!data.length) throw new Error("Funds not loaded: the list is empty");

  return data.map(row => localizeFund(toFundPack(row), lang)).sort((a, b) => a.name.localeCompare(b.name, "en"));
}
