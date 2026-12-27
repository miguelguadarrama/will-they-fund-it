const paths = {
  system: "M4 3h16a2 2 0 0 1 2 2v11a2 2 0 0 1-2 2H4a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2ZM12 18v4m-4 0h8",
  light: "M17 12a5 5 0 1 1-10 0 5 5 0 1 1 10 0ZM12 2v2m0 16v2M2 12h2m16 0h2M5 5l1.5 1.5m11 11L19 19M5 19l1.5-1.5m11-11L19 5",
  dark: "M21 13A9 9 0 1 1 11 3a7.5 7.5 0 0 0 10 10Z",
  globe: "M22 12a10 10 0 1 1-20 0 10 10 0 1 1 20 0M2 12h20M12 2c-6 5-6 15 0 20 6-5 6-15 0-20",
  chevron: "m6 9 6 6 6-6",
  partner: "M15 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2M12.5 7a4 4 0 1 1-8 0 4 4 0 1 1 8 0ZM17 3.5a4 4 0 0 1 0 7.5m1 4a4 4 0 0 1 4 4v2",
  clock: "M22 12a10 10 0 1 1-20 0 10 10 0 0 1 20 0M12 6v6l4 2",
  down: "M12 4v16m-7-7 7 7 7-7",
  up: "M12 20V4m-7 7 7-7 7 7",
  upload: "M12 15V3m-5 5 5-5 5 5M4 14v5a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2v-5",
  right: "M4 12h16m-7-7 7 7-7 7",
  external: "M5 19 19 5M6 5h13v13",
  close: "M6 6l12 12M18 6 6 18",
  help: "M22 12a10 10 0 1 1-20 0 10 10 0 0 1 20 0M9 9a3 3 0 1 1 4.5 2.6Q12 12.5 12 14m0 3v.15",
  lock: "M7 10V7a5 5 0 1 1 10 0v3M6 10h12a2 2 0 0 1 2 2v7a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2v-7a2 2 0 0 1 2-2Zm6 5v2",
  water: "M12 2C10 6 4.8 10.4 4.8 14.5a7.2 7.2 0 0 0 14.4 0C19.2 10.4 14 6 12 2ZM8 14.5a4 4 0 0 0 3 3.8",
  food: "M2 22 17 7m-1.3 1.3C14.9 4.5 17 2 22 2c0 5-2.5 7.1-6.3 6.3ZM12 12c-3-2-3.7-5-2-9 3.3 2.4 4.2 5.2 2 9Zm0 0c2 3 5 3.7 9 2-2.4-3.3-5.2-4.2-9-2ZM7 17c-3-2-3.7-5-2-9 3.3 2.4 4.2 5.2 2 9Zm0 0c2 3 5 3.7 9 2-2.4-3.3-5.2-4.2-9-2Z",
  climate: "M3 21 15 9m-9 9C2 11 6 5 12 5q6 0 9-3 1 11-4 15-5 4-11 1Z",
  theatre: "M3 4q9 4 18 0v6q0 8-9 12-9-4-9-12ZM7 11q1.5-2 3 0m4 0q1.5-2 3 0m-8 4q3 3 6 0",
};

export function Icon({ name, className = "size-5" }: { name: keyof typeof paths; className?: string }) {
  return (
    <svg aria-hidden viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8"
      strokeLinecap="round" strokeLinejoin="round" className={`shrink-0 ${className} ${name === "right" ? "rtl:-scale-x-100" : ""}`}>
      <path d={paths[name]} />
    </svg>
  );
}
