import { useLanguage } from "./language";
import { InfoDialog } from "./info-dialog";

export function PrivacyNotice() {
  const { t } = useLanguage();
  return (
    <>
      {t.privacy}{" "}
      <InfoDialog title={t.terms} trigger={t.terms} className="link min-h-6">
        <div className="mt-6 text-soft">
          <h3 className="font-semibold text-ink">{t.policy}</h3>
          <p className="mt-1">
            {t.document} {t.privacy}
          </p>
          <p className="mt-3">{t.ai} {t.sensitive}</p>
          <h3 className="mt-5 font-semibold text-ink">{t.use}</h3>
          <p className="mt-1">
            {t.termsBody}
          </p>
          <h3 className="mt-5 font-semibold text-ink">{t.adding}</h3>
          <p className="mt-1">
            {t.store}
          </p>
        </div>
      </InfoDialog>
    </>
  );
}
