"use client";

import { useState } from "react";
import { Icon } from "./icon";
import { InfoDialog } from "./info-dialog";
import { useLanguage } from "./language";

const themes = ["system", "light", "dark"] as const;

export function Appearance() {
  const { t } = useLanguage();
  const [theme, setTheme] = useState("system");

  function choose(value: typeof themes[number]) {
    setTheme(value);
    const root = document.documentElement;
    if (value === "system") delete root.dataset.theme;
    else root.dataset.theme = value;
    try {
      if (value === "system") localStorage.removeItem("theme");
      else localStorage.setItem("theme", value);
    } catch {
      // The choice still applies to this page when browser storage is blocked.
    }
  }

  return (
    <InfoDialog title={t.appearance} className="grid size-11 place-items-center rounded-full hover:bg-accent-wash hover:text-accent"
      onOpen={() => setTheme(document.documentElement.dataset.theme ?? "system")}
      trigger={<>
        <svg aria-hidden viewBox="0 0 24 24" className="size-5">
          <title>{t.appearance}</title>
          <circle cx="12" cy="12" r="10" fill="none" stroke="currentColor" strokeWidth="1.8" />
          <path fill="currentColor" d="M12 2a10 10 0 0 0 0 20Z" />
        </svg>
        <span className="sr-only">{t.appearance}</span>
      </>}>
      <fieldset className="mt-6 grid gap-3">
        <legend className="sr-only">{t.appearance}</legend>
        {themes.map(value => (
          <label key={value} className="choice gap-3 py-3">
            <Icon name={value} />
            <span className="grow">{t.colorScheme[value]}</span>
            <input type="radio" name="appearance" value={value} checked={theme === value}
              onChange={() => choose(value)} />
          </label>
        ))}
      </fieldset>
    </InfoDialog>
  );
}
