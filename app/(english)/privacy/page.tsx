export { default, generateMetadata } from "../../_privacy";

/**
 * The text only changes with a deploy. Rebuilding it daily keeps these pages out of the list of static
 * files that Amplify's adapter puts in one route. With them that route passed 2,048 characters and
 * Amplify refused the deploy.
 */
export const revalidate = 86400;
