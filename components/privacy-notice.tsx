import { RETENTION_DAYS } from "@/lib/copy";
import { format, pathFor } from "@/lib/i18n";
import { useLanguage } from "./language";
import { InfoDialog } from "./info-dialog";

/** The essentials only. Everything else belongs on the privacy page. */
export function PrivacyNotice() {
  const { lang, t } = useLanguage();
  const privacy = format(t.privacy, { days: String(RETENTION_DAYS) });
  return (
    <>
      {privacy}{" "}
      <InfoDialog title={t.terms} trigger={t.terms} className="link min-h-6">
        <div className="mt-6 text-soft">
          <h3 className="font-semibold text-ink">{t.policy}</h3>
          <p className="mt-1">
            {privacy} {t.sensitive}
          </p>
          <h3 className="mt-5 font-semibold text-ink">{t.use}</h3>
          <p className="mt-1">
            {t.termsBody}
          </p>
          {/* A new tab keeps the draft, which is only in memory. */}
          <a href={pathFor(lang, "privacy")} target="_blank" className="link mt-5 inline-block">
            {t.full}<span className="sr-only"> {t.tab}</span>
          </a>
        </div>
      </InfoDialog>
    </>
  );
}
