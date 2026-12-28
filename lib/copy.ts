/** The short form in amplify.jsonc becomes part of the default public URL. */
export const APP_NAME = "Will They Fund It?";

/** Shown in the footer and on the privacy page. */
export const CONTACT_EMAIL = "contact@willthey.fund";

/**
 * The source for what the privacy page says about storage, review and training. It covers Amazon Nova 2 Lite
 * only. Some Bedrock models keep text for up to 30 days, so check both when changing the model.
 */
export const AI_PRIVACY_URL = "https://docs.aws.amazon.com/ai/responsible-ai/nova-2-lite/overview.html";

/**
 * How long an idea and its results are kept, in days. The privacy text shows this number. Each saved
 * idea keeps the date it was promised, so a change here applies to new ideas only.
 */
export const RETENTION_DAYS = 30;
