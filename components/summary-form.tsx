"use client";

import { useRef, useState } from "react";
import { NO_AI_NOTICE } from "@/lib/copy";
import { COUNTRIES } from "@/lib/countries";
import { climateHint } from "@/lib/read-idea";
import { ORGS, THEMES, type FundPack, type Org, type Summary } from "@/lib/types";

const THEME_LABEL = { climate: "Climate", food: "Food", water: "Water" } as const;

export function SummaryForm({
  text,
  ai,
  summary,
  onSummary,
  funds,
  selected,
  onSelected,
  onEdit,
  onSubmit,
}: {
  text?: string;
  ai: boolean;
  summary: Summary;
  onSummary: (summary: Summary) => void;
  funds: FundPack[];
  selected: string[];
  onSelected: (ids: string[]) => void;
  onEdit: () => void;
  onSubmit: () => void;
}) {
  const [error, setError] = useState(false);
  const countrySelect = useRef<HTMLSelectElement>(null);
  const firstFund = useRef<HTMLInputElement>(null);

  const hint = !text || summary.themes.includes("climate") ? null : climateHint(text);
  const update = (change: Partial<Summary>) => onSummary({ ...summary, ...change });
  const allSelected = selected.length === funds.length;

  return (
    <section className="step">
      <h1 data-step-heading tabIndex={-1} className="display">
        Did we get this right?
      </h1>
      <p className="mt-3 text-lg text-soft">Correct anything that’s wrong. The check uses these details.</p>
      {!ai && (
        <p className="mt-4 rounded-xl bg-unclear-wash px-5 py-3">{NO_AI_NOTICE} Please look over each answer.</p>
      )}

      {text && (
        <>
          <blockquote className="mt-6 border-l-3 border-line pl-4 text-soft">
            <p className="line-clamp-3 whitespace-pre-line">{text}</p>
          </blockquote>
          <button type="button" className="btn-quiet mt-1 ml-4" onClick={onEdit}>
            Edit your text
          </button>
        </>
      )}

      <form
        className="panel mt-6 space-y-7"
        onSubmit={(event) => {
          event.preventDefault();
          if (!selected.length) {
            setError(true);
            firstFund.current?.focus({ preventScroll: true });
            firstFund.current?.scrollIntoView({ block: "center" });
            return;
          }
          onSubmit();
        }}
      >
        <div className="grid gap-7 md:grid-cols-2">
          <fieldset>
            <legend className="font-bold">What is it about?</legend>
            <div className="mt-2 flex flex-wrap gap-2">
              {THEMES.map((theme) => (
                <label key={theme} className="choice grow justify-center max-sm:gap-1.5 max-sm:px-2 max-sm:text-sm">
                  <input
                    type="checkbox"
                    checked={summary.themes.includes(theme)}
                    onChange={(event) =>
                      update({
                        themes: THEMES.filter((t) =>
                          t === theme ? event.target.checked : summary.themes.includes(t),
                        ),
                      })
                    }
                  />
                  {THEME_LABEL[theme]}
                </label>
              ))}
            </div>
            {!summary.themes.length && (
              <p className="mt-2 text-base text-soft">
                We didn’t find a climate, food or water theme. If there isn’t one, leave these empty.
              </p>
            )}
            {hint && (
              <p className="mt-2 text-base text-soft">
                You mention “{hint}”. That can be climate work, but only choose Climate if dealing
                with climate change is a real aim of your idea.
              </p>
            )}
          </fieldset>

          <div>
            <label htmlFor="country" className="font-bold">
              Where is it?
            </label>
            <select
              ref={countrySelect}
              id="country"
              className="field mt-2"
              value=""
              aria-describedby="selected-countries"
              onChange={(event) => {
                const country = event.target.value;
                if (!country) return;
                update({ countries: [...summary.countries, country] });
              }}
            >
              <option value="">{summary.countries.length ? "Add another country" : "Choose a country"}</option>
              {COUNTRIES.filter((c) => !summary.countries.includes(c)).map((country) => (
                <option key={country}>{country}</option>
              ))}
            </select>
            <p id="selected-countries" role="status" className="sr-only">
              {summary.countries.length ? `Selected: ${summary.countries.join(", ")}` : "No countries selected."}
            </p>
            {summary.countries.length > 0 && (
              <ul role="list" className="mt-2 flex flex-wrap gap-2">
                {summary.countries.map((country) => (
                  <li key={country} className="inline-flex items-center rounded-lg border border-accent bg-accent-wash pl-3.5">
                    {country}
                    <button
                      type="button"
                      aria-label={`Remove ${country}`}
                      className="grid size-11 shrink-0 place-items-center rounded-lg text-xl leading-none hover:text-missing"
                      onClick={() => {
                        update({ countries: summary.countries.filter((c) => c !== country) });
                        requestAnimationFrame(() => countrySelect.current?.focus());
                      }}
                    >
                      <span aria-hidden>×</span>
                    </button>
                  </li>
                ))}
              </ul>
            )}
          </div>
        </div>

        <div className="grid gap-7 md:grid-cols-2">
          <div>
            <label htmlFor="org" className="font-bold">
              What kind of organisation are you?
            </label>
            <select
              id="org"
              className="field mt-2"
              value={summary.org ?? ""}
              onChange={(event) => update({ org: (event.target.value || null) as Org | null })}
            >
              <option value="">Not sure or something else</option>
              {Object.entries(ORGS).map(([value, label]) => (
                <option key={value} value={value}>
                  {label}
                </option>
              ))}
            </select>
          </div>
          <div>
            <label htmlFor="beneficiaries" className="font-bold">
              Who benefits?
            </label>
            <input
              id="beneficiaries"
              className="field mt-2"
              maxLength={120}
              autoComplete="off"
              value={summary.beneficiaries}
              onChange={(event) => update({ beneficiaries: event.target.value })}
            />
          </div>
        </div>

        <fieldset className="border-t border-line pt-6" aria-invalid={error}
          aria-describedby={error ? "funds-error" : undefined}>
          <legend className="sr-only">Funds to check</legend>
          <div className="flex flex-wrap items-center justify-between gap-x-4">
            <p aria-hidden className="font-bold">
              Funds to check
            </p>
            <button
              type="button"
              className="btn-quiet"
              onClick={() => {
                setError(false);
                onSelected(allSelected ? [] : funds.map((f) => f.id));
              }}
            >
              {allSelected ? "Clear all" : "Select all"}
            </button>
          </div>
          {error && (
            <p id="funds-error" role="alert" className="mb-3 font-semibold text-missing">
              Choose at least one fund to check.
            </p>
          )}
          <div className="mt-1 grid gap-2 sm:grid-cols-2">
            {funds.map((fund, index) => (
              <label key={fund.id} className="choice py-2 leading-snug">
                <input
                  ref={index === 0 ? firstFund : undefined}
                  type="checkbox"
                  checked={selected.includes(fund.id)}
                  onChange={(event) => {
                    setError(false);
                    onSelected(
                      event.target.checked
                        ? [...selected, fund.id]
                        : selected.filter((id) => id !== fund.id),
                    );
                  }}
                />
                {fund.name}
              </label>
            ))}
          </div>
        </fieldset>

        <div>
          <button type="submit" className="btn w-full sm:w-auto">
            {selected.length === 1 ? "Check 1 fund" : selected.length ? `Check ${selected.length} funds` : "Check funds"}
          </button>
        </div>
      </form>
    </section>
  );
}
