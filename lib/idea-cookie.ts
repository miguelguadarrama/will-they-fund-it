import "server-only";
import { cookies } from "next/headers";
import { isCode } from "./browser-code";
import { RETENTION_DAYS } from "./copy";

const NAME = "__Host-ideas";

/** Read only the incoming cookie. Never save against a code the browser hasn't sent back. */
export async function browserCode(): Promise<string | null> {
  const value = (await cookies()).get(NAME)?.value;
  return isCode(value) ? value : null;
}

/** Refresh on each check so the cookie lasts as long as the newest idea. */
export async function setBrowserCode(code: string) {
  (await cookies()).set(NAME, code, {
    path: "/", httpOnly: true, secure: true, sameSite: "lax",
    maxAge: RETENTION_DAYS * 86400,
  });
}
