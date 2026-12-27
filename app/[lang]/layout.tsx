export { default, viewport } from "../_layout";
import { languages } from "@/lib/i18n";

export const dynamicParams = false;

export function generateStaticParams() {
  return Object.keys(languages).filter(lang => lang !== "en").map(lang => ({ lang }));
}
