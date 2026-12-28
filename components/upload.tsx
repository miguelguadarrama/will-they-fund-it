"use client";

import { useEffect, useRef, useState } from "react";
import { RETENTION_DAYS } from "@/lib/copy";
import { format } from "@/lib/i18n";
import { useHome, useLanguage } from "./language";
import { DOCUMENT_TYPES, MAX_IDEA_LENGTH, readDocument } from "@/lib/read-document";
import { Icon } from "./icon";
import { InfoDialog } from "./info-dialog";

export function Upload({ onDocument }: { onDocument: (text: string, shortened: boolean) => void }) {
  const { lang, t } = useLanguage();
  const { upload: u } = useHome();
  const input = useRef<HTMLInputElement>(null);
  const [hasFile, setHasFile] = useState(false);
  const [agreed, setAgreed] = useState(false);
  const [reading, setReading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    // Wait for the file picker to be enabled again after a failed read.
    if (error) input.current?.focus();
  }, [error]);

  function reset() {
    if (input.current) input.current.value = "";
    setHasFile(false);
    setAgreed(false);
    setReading(false);
    setError(null);
  }

  async function check() {
    const file = input.current?.files?.[0];
    if (!file || !agreed || reading) return;
    // Closing the dialog or leaving the page cancels a pending check.
    const cancelled = () => input.current?.files?.[0] !== file || !input.current.closest("dialog")?.open;
    const fail = (message: string) => {
      reset();
      setError(message);
    };

    setReading(true);
    const result = await readDocument(file, u);
    if (cancelled()) return;
    if (!result.ok) return fail(result.message);
    if (result.text.length < 20) {
      return fail(u.short);
    }
    reset();
    onDocument(result.text, result.shortened);
  }

  return (
    <InfoDialog
      title={u.title}
      trigger={<><Icon name="upload" className="size-4.5" /> {u.open}</>}
      className="upload"
      onClose={reset}
    >
      <div role="status" aria-atomic="true">
        {reading && <DocumentProgress />}
      </div>
      <div id="upload-terms" hidden={reading} className="mt-4 space-y-3 text-soft">
        <p>{t.document}</p>
        <p>{format(u.send, { days: String(RETENTION_DAYS) })} {t.ai}</p>
        <p>{u.all}</p>
      </div>

      <form hidden={reading} className="mt-5 border-t border-line pt-5" onSubmit={(event) => {
        event.preventDefault();
        check();
      }}>
        <label className="block">
          <span className="block text-sm font-medium">{u.files}</span>
          <input
            ref={input}
            type="file"
            required
            accept={DOCUMENT_TYPES}
            disabled={reading}
            aria-invalid={!!error}
            aria-describedby={error ? "upload-error upload-hint" : "upload-hint"}
            className="mt-2 w-full cursor-pointer rounded-xl border border-field pe-3 text-sm text-soft file:me-3 file:min-h-11 file:cursor-pointer file:bg-accent-wash file:px-3 file:font-medium file:text-accent-deep hover:border-accent"
            onChange={(event) => {
              setHasFile(!!event.target.files?.length);
              if (hasFile) setAgreed(false);
              setError(null);
            }}
          />
        </label>
        <p id="upload-hint" className="mt-2 text-sm text-soft">
          {format(u.limit, { max: MAX_IDEA_LENGTH.toLocaleString(lang) })}
        </p>
        {error && <p id="upload-error" role="alert" className="mt-3 text-sm font-medium text-missing">{error}</p>}
        <label className="my-3 flex min-h-11 items-center gap-3 text-sm font-medium">
          <input type="checkbox" required className="size-4.5 shrink-0 accent-accent" checked={agreed}
            aria-describedby="upload-terms" disabled={reading} onChange={(event) => setAgreed(event.target.checked)} />
          {u.agree}
        </label>
        <button type="submit" className="btn w-full disabled:cursor-not-allowed disabled:bg-line disabled:text-soft"
          disabled={!hasFile || !agreed || reading}>
          {u.submit} <Icon name="right" />
        </button>
      </form>
    </InfoDialog>
  );
}

/** The text comes out of the file in the browser. The check itself has its own progress page. */
function DocumentProgress() {
  const { upload: u } = useHome();
  return (
    <div className="document-progress pb-2 text-center">
      <div aria-hidden className="relative mx-auto my-8 grid size-28 place-items-center rounded-full bg-accent-wash text-accent">
        <svg viewBox="0 0 48 56" className="h-14 fill-card" stroke="currentColor" strokeWidth="2" strokeLinejoin="round">
          <path d="M8 2h20l16 16v31q0 5-5 5H9q-5 0-5-5V7q0-5 4-5Z" />
          <path d="M28 2v16h16M13 26h22M13 34h22M13 42h13" />
        </svg>
        <span className="document-scan absolute h-0.5 w-16 rounded-full bg-accent" />
      </div>
      <p className="font-semibold">{u.read}</p>
      <p className="mt-1 text-sm text-soft">{u.local}</p>
    </div>
  );
}
