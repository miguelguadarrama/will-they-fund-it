/**
 * Waits for one part of the answer, or returns null if it failed. The streamed parts are React's own
 * thenables: calling `.catch()` on one returns undefined straight away, so they must be awaited.
 */
export async function settled<T>(part: Promise<T> | undefined): Promise<T | null> {
  try {
    return await part ?? null;
  } catch {
    return null;
  }
}
