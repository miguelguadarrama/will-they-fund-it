/** Made by crypto.randomUUID(). It is the only thing that gives access to a browser's saved ideas. */
export const isCode = (value: unknown): value is string =>
  typeof value === "string" && /^[\da-f]{8}-[\da-f]{4}-4[\da-f]{3}-[89ab][\da-f]{3}-[\da-f]{12}$/.test(value);
