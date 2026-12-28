import { pathFor } from "@/lib/i18n";
import { useLanguage } from "./language";
import { InfoDialog } from "./info-dialog";

/** Opens in a new tab to keep the draft, which is only in memory. */
export function PolicyLink() {
  const { lang, t } = useLanguage();
  return (
    <a href={pathFor(lang, "privacy")} target="_blank" className="link">
      {t.full}<span className="sr-only"> {t.tab}</span>
    </a>
  );
}

/** The essentials only. Everything else, including how long ideas are kept, belongs on the privacy page. */
export function PrivacyNotice() {
  const { t } = useLanguage();
  return (
    <>
      {t.privacy}{" "}
      <InfoDialog title={t.terms} trigger={t.terms} className="link min-h-6">
        <div className="mt-6 text-soft">
          <h3 className="font-semibold text-ink">{t.policy}</h3>
          <p className="mt-1">
            {t.privacy} {t.sensitive}
          </p>
          <h3 className="mt-5 font-semibold text-ink">{t.use}</h3>
          <p className="mt-1">
            {t.termsBody}
          </p>
          <p className="mt-5"><PolicyLink /></p>
        </div>
      </InfoDialog>
    </>
  );
}
