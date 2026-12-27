/** Translators place emphasis around a phrase in its natural word order. */
export function Emphasis({ text }: { text: string }) {
  const [before, highlight, after] = text.split("*");
  return <>{before}<em className="text-accent">{highlight}</em>{after}</>;
}
