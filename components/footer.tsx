"use client";

import { useLanguage } from "./language";
import { Icon } from "./icon";
import { scrollToSection } from "./scroll";

export function Footer() {
  const { t } = useLanguage();
  return (
    <footer className="border-t border-line bg-card">
      <div className="site-footer">
        <p className="max-w-2xl">
          {t.footer}
        </p>
        <button type="button" className="btn-quiet gap-2"
          onClick={() => scrollToSection("top")}>
          {t.top} <Icon name="up" className="size-4" />
        </button>
      </div>
    </footer>
  );
}
