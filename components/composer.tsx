"use client";

import { useDeferredValue, useMemo, useRef, useState } from "react";
import { MAX_IDEA_LENGTH } from "@/lib/read-document";
import { readIdea } from "@/lib/read-idea";
import type { Reading } from "@/lib/read-summary";
import { SAMPLES } from "@/lib/samples";
import { Icon } from "./icon";
import { PrivacyNotice } from "./privacy-notice";
import { scrollToSection, useLandingScroll } from "./scroll";
import { StatusIcon } from "./status-icon";
import { Upload } from "./upload";

const MIN_IDEA_LENGTH = 20;

const sampleIcons = {
  "Rainwater tanks": "water",
  "Hardier crops": "food",
  Mangroves: "climate",
  "Youth theatre": "theatre",
} as const;

export function Composer({
  text,
  reading,
  onChange,
  onSubmit,
  onDocument,
}: {
  text: string;
  reading: boolean;
  onChange: (text: string) => void;
  onSubmit: () => void;
  onDocument: (reading: Reading, shortened: boolean) => void;
}) {
  const [tooShort, setTooShort] = useState(false);
  const field = useRef<HTMLTextAreaElement>(null);
  useLandingScroll();

  // Reading a long text takes a moment, so typing never waits for these hints to catch up.
  const settled = useDeferredValue(text);
  const read = useMemo(() => readIdea(settled), [settled]);
  const prompts = [
    { label: "The problem", done: text.trim().length >= 60 },
    { label: "The country", done: read.countries.length > 0 },
    { label: "Who benefits", done: read.beneficiaries !== "" },
    { label: "Who you are", done: read.org !== null },
  ];

  function edit(next: string) {
    setTooShort(false);
    onChange(next);
  }

  function submit() {
    if (reading) return;
    if (text.trim().length < MIN_IDEA_LENGTH) {
      setTooShort(true);
      field.current?.focus();
      return;
    }
    onSubmit();
  }

  return (
    <section className="hero">
      <div className="landscape" aria-hidden="true" />
      <div className="hero-content">
        <h1 data-step-heading tabIndex={-1} className="display">
          Which funds fit <em>your idea?</em>
        </h1>
        <p className="hero-description">
          Check your climate, food or water idea against major international funds.
        </p>

        <div className="composer">
          <form
            id="idea-form"
            noValidate
            onSubmit={(event) => {
              event.preventDefault();
              submit();
            }}
          >
            <div className="idea-label">
              <label htmlFor="idea" className="text-sm text-soft">Describe your idea in your own words</label>
              {/* Both messages size the same grid cell, even when one wraps. */}
              <div className="grid text-sm sm:text-right [&>span]:col-start-1 [&>span]:row-start-1">
                <span id="idea-length" className={tooShort ? "invisible" : "text-soft"}>
                  {MIN_IDEA_LENGTH}–{MAX_IDEA_LENGTH.toLocaleString("en")} characters
                </span>
                <span id="idea-error" role="alert" className={`font-medium text-missing ${tooShort ? "" : "invisible"}`}>
                  Enter at least {MIN_IDEA_LENGTH} characters
                </span>
              </div>
            </div>
            <textarea
              ref={field}
              id="idea"
              value={text}
              rows={3}
              required
              minLength={MIN_IDEA_LENGTH}
              readOnly={reading}
              maxLength={MAX_IDEA_LENGTH}
              aria-invalid={tooShort}
              aria-describedby={tooShort ? "idea-error idea-prompts" : "idea-length idea-prompts"}
              onChange={(event) => edit(event.target.value)}
              onKeyDown={(event) => {
                if (event.key === "Enter" && (event.metaKey || event.ctrlKey)) {
                  event.preventDefault();
                  submit();
                }
              }}
            />
          </form>
          <div className="composer-tools">
            <ul id="idea-prompts" role="list">
              {prompts.map(({ label, done }) => (
                <li key={label} className={`flex items-center gap-2 ${done ? "text-met" : "text-soft"}`}>
                  {done ? (
                    <StatusIcon status="met" />
                  ) : (
                    <span aria-hidden className="size-4 rounded-full border-[1.5px] border-dashed border-field" />
                  )}
                  {label}
                  {done && <span className="sr-only"> (included)</span>}
                </li>
              ))}
            </ul>
            <div className="composer-actions">
              <Upload disabled={reading} onDocument={onDocument} />
              <button type="submit" form="idea-form" className="btn" aria-disabled={reading} aria-live="polite"
                aria-describedby="idea-privacy">
                {reading ? "Reading your idea…" : <>Check my idea <Icon name="right" /></>}
              </button>
            </div>
          </div>
        </div>

        <div className="samples">
          <p className="text-soft">Try an example</p>
          {SAMPLES.map((sample) => {
            const [idea, country] = sample.label.split(", ");
            const icon = sampleIcons[idea as keyof typeof sampleIcons];
            return (
              <button
                key={sample.label}
                aria-label={sample.label}
                type="button"
                disabled={reading}
                onClick={() => {
                  edit(sample.text);
                  field.current?.focus();
                }}
              >
                {icon && <Icon name={icon} className={`size-[1.15rem] theme-${icon}`} />}
                <span>
                  {idea}
                  {country && <span className="max-[30rem]:hidden">, {country}</span>}
                </span>
              </button>
            );
          })}
        </div>

        <div id="idea-privacy" className="privacy">
          <Icon name="lock" className="mr-1.5 inline size-4 align-text-bottom" />
          Free, no account. <PrivacyNotice />
        </div>
      </div>

      <button type="button" className="explore" aria-label="Explore the funds"
        onClick={() => scrollToSection("funds")}>
        <Icon name="down" />
      </button>
    </section>
  );
}
