"use client";

import type { ReactNode } from "react";
import { useLanguage } from "./language";
import { languages, pathFor, type Locale, type Page } from "@/lib/i18n";
import Image from "next/image";
import Link from "next/link";
import mark from "@/app/icon.svg";
import { APP_NAME } from "@/lib/copy";
import { Icon } from "./icon";
import { InfoDialog } from "./info-dialog";
import { PrivacyNotice } from "./privacy-notice";
import { Appearance } from "./appearance";
import { scrollToSection } from "./scroll";

/** Pages outside the checker pass `page` and leave out `onHome`, so the brand links to the home page. */
export function Header({ page, onHome, showFunds = false, dirty = false, children }: {
  page?: Page; onHome?: () => void; showFunds?: boolean; dirty?: boolean;
  /** Extra buttons, shown before the appearance one. */
  children?: ReactNode;
}) {
  const { lang, t } = useLanguage();
  function onSwitch(event: React.MouseEvent<HTMLAnchorElement>) {
    if (event.metaKey || event.ctrlKey || event.shiftKey) return;
    const form = document.querySelector<HTMLFormElement>("#fund-form");
    const edited = form && [...new FormData(form)].some(([key, value]) => !key.startsWith("$") && value);
    if ((dirty || edited) && !confirm(t.switchWarning)) event.preventDefault();
  }

  const brand = <><Image src={mark} alt="" width={38} height={38} /><span lang="en" dir="ltr">{APP_NAME}</span></>;
  return (
    <header id="top" tabIndex={-1} className="site-header">
      <a href="#main" className="skip-link" onClick={(event) => {
        // Keep the checker's draft and step history intact.
        event.preventDefault();
        const main = document.getElementById("main");
        main?.focus({ preventScroll: true });
        main?.scrollIntoView();
      }}>
        {t.skip}
      </a>
      {onHome
        ? <button type="button" className="brand" onClick={onHome}>{brand}</button>
        : <Link href={pathFor(lang)} prefetch={false} className="brand">{brand}</Link>}
      <nav className="flex flex-wrap items-center text-[0.95rem] font-medium sm:gap-x-1 md:gap-x-4 lg:gap-x-7">
        {showFunds && (
          <button type="button" className="hidden min-h-11 items-center gap-2 hover:text-accent sm:flex"
            onClick={() => scrollToSection("funds")}>
            {t.funds} <Icon name="down" className="size-4" />
          </button>
        )}
        <InfoDialog title={t.how}
          trigger={<><Icon name="help" className="size-[1.15rem]" /> <span className="max-[56rem]:sr-only">{t.how}</span></>}
          className="flex min-h-11 items-center gap-2 hover:text-accent">
          <ol className="mt-6 list-decimal space-y-5 ps-5 text-soft marker:font-semibold marker:text-accent">
            <li><strong className="block text-ink">{t.describe}</strong>
              {t.include}</li>
            <li><strong className="block text-ink">{t.review}</strong>
              {t.reviewHelp}</li>
            <li><strong className="block text-ink">{t.compare}</strong>
              {t.compareHelp}</li>
          </ol>
          <div className="mt-6 border-t border-line pt-5 text-sm text-soft">
            <PrivacyNotice />
          </div>
        </InfoDialog>
        <InfoDialog title={t.language} className="flex min-h-11 items-center gap-1.5 hover:text-accent"
          trigger={<><Icon name="globe" /><span className="sr-only">{t.language} </span>
            <span className="max-md:hidden">{languages[lang]}</span>
            <span className="uppercase max-[24.25rem]:hidden md:hidden">{lang}</span></>}>
          <ul role="list" className="mt-4 divide-y divide-line">
            {Object.entries(languages).map(([code, name]) => (
              <li key={code} lang={code} dir={code === "ar" ? "rtl" : "ltr"}>
                {code === lang
                  ? <span aria-current="page" className="block py-3 font-semibold">{name} ✓</span>
                  : <a className="link block py-3" hrefLang={code} href={pathFor(code as Locale, page)}
                      onClick={onSwitch}>{name}</a>}
              </li>
            ))}
          </ul>
        </InfoDialog>
        {children}
        <Appearance />
      </nav>
    </header>
  );
}
