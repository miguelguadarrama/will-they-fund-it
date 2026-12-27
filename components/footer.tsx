"use client";

import { CONTACT_EMAIL } from "@/lib/copy";
import { pathFor, type Page } from "@/lib/i18n";
import { useLanguage } from "./language";
import { Icon } from "./icon";
import { scrollToSection } from "./scroll";

export function Footer({ page }: { page?: Page }) {
  const { lang, t } = useLanguage();
  return (
    <footer className="border-t border-line bg-card">
      <div className="site-footer">
        <p className="max-w-2xl">
          {t.footer}
        </p>
        <div className="flex flex-wrap items-center gap-x-6">
          {/* A new tab keeps the draft and results, which are only in memory. */}
          {page !== "privacy" && (
            <a href={pathFor(lang, "privacy")} target="_blank" className="btn-quiet">
              {t.terms}<span className="sr-only"> {t.tab}</span>
            </a>
          )}
          <a href={`mailto:${CONTACT_EMAIL}`} dir="ltr" className="btn-quiet">{CONTACT_EMAIL}</a>
          <button type="button" className="btn-quiet gap-2"
            onClick={() => scrollToSection("top")}>
            {t.top} <Icon name="up" className="size-4" />
          </button>
        </div>
      </div>
    </footer>
  );
}
