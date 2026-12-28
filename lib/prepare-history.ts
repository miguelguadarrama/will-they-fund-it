import { prepareIdeas } from "@/app/actions";
import { isCode } from "./browser-code";
import { settled } from "./settled";

function legacyCode() {
  try {
    const value = localStorage.getItem("ideas");
    return isCode(value) ? value : null;
  } catch {
    return null;
  }
}

/** Opening an empty history doesn't need a new identity. Only migrate an existing one. */
export async function prepareHistory(create: boolean): Promise<boolean> {
  async function prepare() {
    const old = legacyCode();
    if (!old && !create) return true;
    const confirmed = await settled(prepareIdeas(old));
    if (!old) return confirmed !== null;
    // A successful Set-Cookie response doesn't mean the browser accepted it.
    if (!confirmed && !await settled(prepareIdeas(old))) return false;
    try {
      if (legacyCode() === old) localStorage.removeItem("ideas");
    } catch {
      // Storage may be read-only. The cookie has already been confirmed.
    }
    return true;
  }

  // Concurrent first checks must agree on a single cookie before either starts saving.
  if (!navigator.locks) return prepare();
  return await settled(navigator.locks.request("idea-cookie", prepare)) ?? false;
}
