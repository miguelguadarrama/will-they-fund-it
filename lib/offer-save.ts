import "server-only";
import { browserHash, saveCheck } from "./backend-writes";
import { browserCode } from "./idea-cookie";
import type { SavedCheck } from "./saved-check";

/** Next encrypts the captured result. Only the original browser can commit it, and only
 * shortly after the check. Never accept a client-supplied assessment or browser code. */
export function offerSave(owner: string, id: string, result: SavedCheck) {
  const until = Date.now() + 5 * 60_000;
  return async function save() {
    "use server";
    const code = await browserCode();
    if (!code || browserHash(code) !== owner || Date.now() > until) return false;
    return saveCheck(code, id, result).catch((error) => {
      console.error("Idea not saved:", error instanceof Error ? error.name : "unknown error");
      return false;
    });
  };
}
