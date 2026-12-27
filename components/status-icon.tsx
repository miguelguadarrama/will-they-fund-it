import type { Status } from "@/lib/types";

const SHAPES: Record<Status | "absent", { fill: string; path: string }> = {
  met: { fill: "var(--color-met)", path: "M4.6 8.3l2.3 2.3 4.5-5" },
  unclear: { fill: "var(--color-unclear)", path: "M6 6.2a2 2 0 1 1 2.9 1.8c-.6.3-.9.6-.9 1.2M8 11.6v.1" },
  absent: { fill: "var(--color-soft)", path: "M5 8h6" },
  missing: { fill: "var(--color-missing)", path: "M5.4 5.4l5.2 5.2M10.6 5.4l-5.2 5.2" },
};

/** Decorative: always sits next to a word that says the same thing. */
export function StatusIcon({ status, className = "size-4" }: { status: Status | "absent"; className?: string }) {
  const { fill, path } = SHAPES[status];
  return (
    <svg viewBox="0 0 16 16" aria-hidden className={`shrink-0 ${className}`}>
      <circle cx="8" cy="8" r="8" fill={fill} />
      <path d={path} fill="none" stroke="var(--color-card)" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}
