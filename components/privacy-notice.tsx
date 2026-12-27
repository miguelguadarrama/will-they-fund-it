import { AI_NOTICE, DOCUMENT_PRIVACY, PRIVACY_NOTICE } from "@/lib/copy";
import { InfoDialog } from "./info-dialog";

export function PrivacyNotice() {
  return (
    <>
      {PRIVACY_NOTICE}{" "}
      <InfoDialog title="Privacy & terms" trigger="Privacy & terms" className="link min-h-6">
        <div className="mt-6 text-soft">
          <h3 className="font-semibold text-ink">Privacy policy</h3>
          <p className="mt-1">
            {DOCUMENT_PRIVACY} {PRIVACY_NOTICE}
          </p>
          <p className="mt-3">{AI_NOTICE} Remove sensitive details before you submit.</p>
          <h3 className="mt-5 font-semibold text-ink">Terms of use</h3>
          <p className="mt-1">
            This app gives you an initial check. Each fund decides who qualifies.
            Review the fund’s published rules before you apply.
          </p>
          <h3 className="mt-5 font-semibold text-ink">Adding a fund</h3>
          <p className="mt-1">
            If you submit a fund for review, we store the listing and your contact details
            so we can review it and follow up. Your contact details stay private.
          </p>
        </div>
      </InfoDialog>
    </>
  );
}
