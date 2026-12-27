"use client";

import { format } from "@/lib/i18n";
import { useHome, useLanguage } from "./language";
import { useDeferredValue, useMemo, useRef, useState } from "react";
import { MAX_IDEA_LENGTH } from "@/lib/read-document";
import { readIdea } from "@/lib/read-idea";
import type { Reading } from "@/lib/read-summary";
import { Emphasis } from "./emphasis";
import { Icon } from "./icon";
import { PrivacyNotice } from "./privacy-notice";
import { scrollToSection, useLandingScroll } from "./scroll";
import { StatusIcon } from "./status-icon";
import { Upload } from "./upload";

const MIN_IDEA_LENGTH = 20;

const sampleIcons = ["water", "food", "climate", "theatre"] as const;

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
  const { lang } = useLanguage();
  const t = useHome();
  const min = MIN_IDEA_LENGTH.toLocaleString(lang);
  const [tooShort, setTooShort] = useState(false);
  const field = useRef<HTMLTextAreaElement>(null);
  useLandingScroll();

  // Reading a long text takes a moment, so typing never waits for these hints to catch up.
  const settled = useDeferredValue(text);
  const read = useMemo(() => readIdea(settled, lang, t.reader), [settled, lang, t.reader]);
  const prompts = [
    { label: t.problem, done: text.trim().length >= 60 },
    { label: t.country, done: read.countries.length > 0 },
    { label: t.benefit, done: read.beneficiaries !== "" },
    { label: t.who, done: read.org !== null },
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
          <Emphasis text={t.intro} />
        </h1>
        <p className="hero-description">
          {t.description}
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
              <label htmlFor="idea" className="text-sm text-soft">{t.label}</label>
              {/* Both messages size the same grid cell, even when one wraps. */}
              <div className="grid text-sm sm:text-end [&>span]:col-start-1 [&>span]:row-start-1">
                <span id="idea-length" className={tooShort ? "invisible" : "text-soft"}>
                  {format(t.length, { min, max: MAX_IDEA_LENGTH.toLocaleString(lang) })}
                </span>
                <span id="idea-error" role="alert" className={`font-medium text-missing ${tooShort ? "" : "invisible"}`}>
                  {format(t.short, { min })}
                </span>
              </div>
            </div>
            <textarea
              ref={field}
              id="idea"
              dir="auto"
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
                  {done && <span className="sr-only"> ({t.included})</span>}
                </li>
              ))}
            </ul>
            <div className="composer-actions">
              <Upload disabled={reading} onDocument={onDocument} />
              <button type="submit" form="idea-form" className="btn" aria-disabled={reading} aria-live="polite"
                aria-describedby="idea-privacy">
                {reading ? t.reading : <>{t.check} <Icon name="right" /></>}
              </button>
            </div>
          </div>
        </div>

        <div className="samples">
          <p className="text-soft">{t.try}</p>
          {t.samples.map((sample, index) => {
            const [idea, location] = sample.label.split(/(?=[,،，])/);
            const icon = sampleIcons[index];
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
                  <span className="max-[30rem]:hidden">{location}</span>
                </span>
              </button>
            );
          })}
        </div>

        <div id="idea-privacy" className="privacy">
          <Icon name="lock" className="me-1.5 inline size-4 align-text-bottom" />
          {t.free} <PrivacyNotice />
        </div>
      </div>

      <button type="button" className="explore" aria-label={t.explore}
        onClick={() => scrollToSection("funds")}>
        <Icon name="down" />
      </button>
    </section>
  );
}
