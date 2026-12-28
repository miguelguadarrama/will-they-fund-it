const KEY = "ideas";

/** Made by crypto.randomUUID(). It is the only thing that gives access to a browser's saved ideas. */
export const isCode = (value: unknown): value is string =>
  typeof value === "string" && /^[\da-f]{8}-[\da-f]{4}-4[\da-f]{3}-[89ab][\da-f]{3}-[\da-f]{12}$/.test(value);

/** The random code that connects this browser with its saved ideas, or null if there isn't one yet. */
export function browserCode(): string | null {
  try {
    const code = localStorage.getItem(KEY);
    return isCode(code) ? code : null;
  } catch {
    return null;
  }
}

/** Makes a code for the first check. With browser storage blocked there is none, and the idea isn't saved. */
export function ensureBrowserCode(): string | null {
  const existing = browserCode();
  if (existing) return existing;
  try {
    localStorage.setItem(KEY, crypto.randomUUID());
  } catch {
    // Checking still works without it.
  }
  return browserCode();
}
