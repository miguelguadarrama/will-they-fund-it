"use server";

import { saveSubmission } from "@/lib/backend-writes";
import { parseSubmission, type Errors, type Values } from "@/lib/submission";

export type FormState = {
  attempt: number;
  values: Values;
  errors: Errors;
  failed?: boolean;
  received?: { name: string; onlyOther: boolean };
};

export async function submitFund(previous: FormState, form: FormData): Promise<FormState> {
  const attempt = Number.isSafeInteger(previous?.attempt) ? previous.attempt + 1 : 1;
  if (!(form instanceof FormData)) return { attempt, values: {}, errors: {}, failed: true };
  const { values, errors, submission } = parseSubmission(form);
  if (!submission) return { attempt, values, errors };

  const received = {
    name: submission.name,
    onlyOther: submission.themes.every((theme) => theme === "other"),
  };
  // People can't see this field; bots that fill it in get the same answer and nothing is saved.
  if (form.get("fax")) return { attempt, values: {}, errors: {}, received };

  try {
    if (await saveSubmission(submission)) return { attempt, values: {}, errors: {}, received };
  } catch (error) {
    // Provider errors may include submitted values. Only log the error class.
    console.error("Fund submission not saved", error instanceof Error ? error.name : "unknown error");
  }
  return { attempt, values, errors: {}, failed: true };
}
