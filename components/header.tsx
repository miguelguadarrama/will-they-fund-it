"use client";

import Image from "next/image";
import Link from "next/link";
import mark from "@/app/icon.svg";
import { APP_NAME } from "@/lib/copy";
import { Icon } from "./icon";
import { InfoDialog } from "./info-dialog";
import { PrivacyNotice } from "./privacy-notice";
import { scrollToSection } from "./scroll";

/** Pages outside the checker leave out `onHome`, and the brand links to the home page. */
export function Header({ onHome, showFunds = false }: { onHome?: () => void; showFunds?: boolean }) {
  const brand = <><Image src={mark} alt="" width={38} height={38} />{APP_NAME}</>;
  return (
    <header id="top" tabIndex={-1} className="site-header">
      <a href="#main" className="skip-link" onClick={(event) => {
        // Keep the checker's draft and step history intact.
        event.preventDefault();
        const main = document.getElementById("main");
        main?.focus({ preventScroll: true });
        main?.scrollIntoView();
      }}>
        Skip to main content
      </a>
      {onHome
        ? <button type="button" className="brand" onClick={onHome}>{brand}</button>
        : <Link href="/" className="brand">{brand}</Link>}
      <nav className="flex items-center gap-7 text-[0.95rem] font-medium sm:gap-10">
        {showFunds && (
          <button type="button" className="hidden min-h-11 items-center gap-2 hover:text-accent sm:flex"
            onClick={() => scrollToSection("funds")}>
            Funds we check <Icon name="down" className="size-4" />
          </button>
        )}
        <InfoDialog title="How it works"
          trigger={<><Icon name="help" className="size-[1.15rem]" /> How it works</>}
          className="flex min-h-11 items-center gap-2 hover:text-accent">
          <ol className="mt-6 list-decimal space-y-5 pl-5 text-soft marker:font-semibold marker:text-accent">
            <li><strong className="block text-ink">Describe your idea or upload a document</strong>
              Include the problem, the country, who benefits and your organisation.</li>
            <li><strong className="block text-ink">Review your details</strong>
              For typed ideas, correct the summary and choose funds. Documents go straight to results for all funds.</li>
            <li><strong className="block text-ink">Compare the results</strong>
              See where your idea fits, what’s missing and where to find the published rules.</li>
          </ol>
          <div className="mt-6 border-t border-line pt-5 text-sm text-soft">
            <PrivacyNotice />
          </div>
        </InfoDialog>
      </nav>
    </header>
  );
}
