/** The short form in amplify.jsonc becomes part of the default public URL. */
export const APP_NAME = "Will They Fund It?";

export const APP_DESCRIPTION =
  "Describe your climate, food or water idea in your own words and see which major international funds could support it, which won’t, and why. Free, no account.";

/** What happens to the text people enter. Shown under the box and in “How it works”. */
export const PRIVACY_NOTICE = "We send the text of your idea to an AI model. We don’t save your idea or file.";

export const DOCUMENT_PRIVACY =
  "We extract the text and discard our copy of the file. Your original stays on your device.";

export const AI_NOTICE =
  "The AI model runs on Amazon Bedrock and picks out the theme, country, organisation and who benefits. AWS may process the text in another country.";

/** Shown when the AI model couldn't read the text, so the browser did. */
export const NO_AI_NOTICE =
  "The AI reader isn’t available right now, so we used a simpler one that only looks for key words.";

/** Shown with every result. The AI only fills in the summary; fixed rules write the results. */
export const RESULT_LABEL =
  "Automated initial check. Not an official assessment or a funding decision.";
