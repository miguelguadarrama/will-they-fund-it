"use client";

import { useEffect, useRef, useState } from "react";
import { AI_NOTICE, DOCUMENT_PRIVACY } from "@/lib/copy";
import { DOCUMENT_TYPES, MAX_IDEA_LENGTH, readDocument } from "@/lib/read-document";
import { readSummary, type Reading } from "@/lib/read-summary";
import { Icon } from "./icon";
import { InfoDialog } from "./info-dialog";
import { StatusIcon } from "./status-icon";

type Stage = "reading" | "processing";

export function Upload({ disabled, onDocument }: {
  disabled: boolean;
  onDocument: (reading: Reading, shortened: boolean) => void;
}) {
  const input = useRef<HTMLInputElement>(null);
  const [hasFile, setHasFile] = useState(false);
  const [agreed, setAgreed] = useState(false);
  const [stage, setStage] = useState<Stage | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    // Wait for the file picker to be enabled again after a failed read.
    if (error) input.current?.focus();
  }, [error]);

  function reset() {
    if (input.current) input.current.value = "";
    setHasFile(false);
    setAgreed(false);
    setStage(null);
    setError(null);
  }

  async function check() {
    const file = input.current?.files?.[0];
    if (!file || !agreed || stage) return;
    // Closing the dialog or leaving the page cancels a pending check.
    const cancelled = () => input.current?.files?.[0] !== file || !input.current.closest("dialog")?.open;
    const fail = (message: string) => {
      reset();
      setError(message);
    };

    setStage("reading");
    const result = await readDocument(file);
    if (cancelled()) return;
    if (!result.ok) return fail(result.message);
    if (result.text.length < 20) {
      return fail("That document has too little text. Choose a file with at least a sentence or two.");
    }
    setStage("processing");
    const summary = await readSummary(result.text);
    if (cancelled()) return;
    reset();
    onDocument(summary, result.shortened);
  }

  return (
    <InfoDialog
      title={stage ? "Checking your document" : "Upload a document"}
      trigger={<><Icon name="upload" className="size-4.5" /> Upload</>}
      className="upload"
      disabled={disabled}
      onClose={reset}
    >
      <div role="status" aria-atomic="true">
        {stage && <DocumentProgress stage={stage} />}
      </div>
      <div id="upload-terms" hidden={!!stage} className="mt-4 space-y-3 text-soft">
        <p>{DOCUMENT_PRIVACY}</p>
        <p>We send the text to an AI model. {AI_NOTICE}</p>
        <p>You’ll see results for all funds and can correct the details afterwards.</p>
      </div>

      <form hidden={!!stage} className="mt-5 border-t border-line pt-5" onSubmit={(event) => {
        event.preventDefault();
        check();
      }}>
        <label className="block">
          <span className="block text-sm font-medium">PDF, Word (.docx), TXT or Markdown · Up to 10 MB</span>
          <input
            ref={input}
            type="file"
            required
            accept={DOCUMENT_TYPES}
            disabled={!!stage}
            aria-invalid={!!error}
            aria-describedby={error ? "upload-error upload-hint" : "upload-hint"}
            className="mt-2 w-full cursor-pointer rounded-xl border border-field pr-3 text-sm text-soft file:mr-3 file:min-h-11 file:cursor-pointer file:bg-accent-wash file:px-3 file:font-medium file:text-accent-deep hover:border-accent"
            onChange={(event) => {
              setHasFile(!!event.target.files?.length);
              if (hasFile) setAgreed(false);
              setError(null);
            }}
          />
        </label>
        <p id="upload-hint" className="mt-2 text-sm text-soft">
          We check up to the first {MAX_IDEA_LENGTH.toLocaleString("en")} characters. Remove sensitive details first.
        </p>
        {error && <p id="upload-error" role="alert" className="mt-3 text-sm font-medium text-missing">{error}</p>}
        <label className="my-3 flex min-h-11 items-center gap-3 text-sm font-medium">
          <input type="checkbox" required className="size-4.5 shrink-0 accent-accent" checked={agreed}
            aria-describedby="upload-terms" disabled={!!stage} onChange={(event) => setAgreed(event.target.checked)} />
          I’ve read and agree to these terms.
        </label>
        <button type="submit" className="btn w-full disabled:cursor-not-allowed disabled:bg-line disabled:text-soft"
          disabled={!hasFile || !agreed || !!stage}>
          Check document <Icon name="right" />
        </button>
      </form>
    </InfoDialog>
  );
}

function DocumentProgress({ stage }: { stage: Stage }) {
  const processing = stage === "processing";
  const spinner = <span aria-hidden className="size-5 rounded-full border-2 border-accent border-t-transparent motion-safe:animate-spin" />;
  return (
    <div className="document-progress">
      <div aria-hidden className="relative mx-auto my-8 grid size-28 place-items-center rounded-full bg-accent-wash text-accent">
        <svg viewBox="0 0 48 56" className="h-14" fill="white" stroke="currentColor" strokeWidth="2" strokeLinejoin="round">
          <path d="M8 2h20l16 16v31q0 5-5 5H9q-5 0-5-5V7q0-5 4-5Z" />
          <path d="M28 2v16h16M13 26h22M13 34h22M13 42h13" />
        </svg>
        <span className="document-scan absolute h-0.5 w-16 rounded-full bg-accent" />
      </div>
      <ol role="list" className="space-y-5 border-t border-line pt-6 pb-2">
        <li className="grid grid-cols-[auto_1fr] items-start gap-3">
          {processing ? <StatusIcon status="met" className="size-5" /> : spinner}
          <div>
            <p className="leading-5 font-semibold">{processing ? "Document read" : "Reading your document…"}</p>
            <p className="mt-1 text-sm text-soft">Your file stays on this device.</p>
          </div>
        </li>
        <li className={`grid grid-cols-[auto_1fr] items-start gap-3 ${processing ? "" : "text-soft"}`}>
          {processing ? spinner : <span aria-hidden className="size-5 rounded-full border border-field" />}
          <div>
            <p className="leading-5 font-semibold">{processing ? "Processing your idea…" : "Next up, checking your idea"}</p>
            <p className="mt-1 text-sm text-soft">We pick out the key details of your idea and check them against each fund’s rules.</p>
          </div>
        </li>
      </ol>
    </div>
  );
}
