"use client";

import { format, pathFor, type Messages } from "@/lib/i18n";
import { useLanguage } from "./language";
import Link from "next/link";
import { useActionState, useEffect, useRef, type ReactNode } from "react";
import { submitFund, type FormState } from "@/app/add-fund/actions";
import { LIMITS, SUBMISSION_THEMES, type Field } from "@/lib/submission";
import { Icon } from "./icon";

const START: FormState = { attempt: 0, values: {}, errors: {} };

export function FundForm({ t }: { t: Messages["form"] }) {
  const { lang, t: common } = useLanguage();
  const [state, action, pending] = useActionState(submitFund, START);
  const root = useRef<HTMLDivElement>(null);

  // After each attempt, go to what needs attention: the first error, or the message.
  useEffect(() => {
    if (!state.attempt) return;
    const target =
      root.current?.querySelector<HTMLElement>("[aria-invalid=true]:is(input, textarea, select), fieldset[aria-invalid=true] input") ??
      root.current?.querySelector<HTMLElement>("[data-message]");
    target?.focus();
    target?.scrollIntoView({ block: "center" });
  }, [state.attempt]);

  if (state.received) {
    return (
      <div ref={root}>
        <h1 data-message tabIndex={-1} className="display">{t.thanks}</h1>
        <p className="mt-4 max-w-2xl text-lg text-soft">
          {format(state.received.onlyOther ? t.only : t.received, { name: state.received.name })}
        </p>
        <Link href={pathFor(lang)} prefetch={false} className="btn mt-8">{t.back}</Link>
      </div>
    );
  }

  const { values } = state;
  const errors: Partial<Record<Field, string>> = {};
  for (const field of Object.keys(state.errors) as Field[]) {
    const code = state.errors[field];
    errors[field] = code === "limit"
      ? format(t.error.limit, { max: LIMITS[field as keyof typeof LIMITS].toLocaleString(lang) })
      : code === "past" ? t.error.past : t.error[field as keyof typeof t.error];
  }
  const text = (field: Field) => (values[field] as string | undefined) ?? "";
  const has = (field: Field, option: string) => (values[field] ?? []).includes(option);
  /** Everything an input needs to keep its value and point to its own hint and error. */
  const bind = (field: Field, hint = false) => ({
    id: field,
    name: field,
    defaultValue: text(field),
    required: field !== "grant_size",
    maxLength: LIMITS[field as keyof typeof LIMITS],
    "aria-invalid": !!errors[field],
    "aria-describedby": [hint && `${field}-hint`, errors[field] && `${field}-error`].filter(Boolean).join(" ") || undefined,
  });
  const count = Object.keys(errors).length;

  return (
    <div ref={root}>
      <h1 className="display">{common.add}</h1>
      <p className="mt-3 max-w-2xl text-lg text-soft">
        {t.intro}
      </p>

      {/* Remounting on each attempt puts back what was typed, selects included. */}
      <form id="fund-form" key={state.attempt} action={action} noValidate className="panel group mt-8 space-y-10">
        {count > 0 && (
          <p role="alert" className="rounded-xl bg-missing-wash px-5 py-3 font-medium text-missing">
            {format(t.errors, { n: count.toLocaleString(lang) })}
          </p>
        )}
        {state.failed && (
          <p role="alert" data-message tabIndex={-1} className="rounded-xl bg-missing-wash px-5 py-3 font-medium text-missing">
            {t.failed}
          </p>
        )}

        <Section title={t.fund}>
          <Question id="name" label={t.name} error={errors.name}>
            <input className="field" {...bind("name")} />
          </Question>
          <Question id="description" label={t.short} error={errors.description}
            hint={t.describe}>
            <textarea className="field block py-3" rows={3} {...bind("description", true)} />
          </Question>
          <Choices id="themes" label={t.themes} error={errors.themes}>
            {SUBMISSION_THEMES.map((theme) => (
              <label key={theme} className="choice capitalize">
                <input type="checkbox" name="themes" value={theme} id={`theme-${theme}`} defaultChecked={has("themes", theme)} />
                {theme === "other" ? t.other : common.themes[theme]}
              </label>
            ))}
          </Choices>
          <div className="hidden group-has-[#theme-other:checked]:block">
            <Question id="other_theme" label={t.which} error={errors.other_theme}
              hint={t.scope}>
              <input className="field" {...bind("other_theme", true)} />
            </Question>
          </div>
          <Question id="website_url" label={t.website} error={errors.website_url}>
            <input className="field" type="url" dir="ltr" inputMode="url" placeholder="https://" {...bind("website_url")} />
          </Question>
        </Section>

        <Section title={t.eligibility}>
          <Question id="guidance_url" label={t.rules} error={errors.guidance_url}
            hint={t.guidance}>
            <input className="field" type="url" dir="ltr" inputMode="url" placeholder="https://" {...bind("guidance_url", true)} />
          </Question>
          <Question id="regions" label={t.regions} error={errors.regions}
            hint={t.examples}>
            <input className="field" {...bind("regions", true)} />
          </Question>
          <Choices id="applicants" label={t.who} error={errors.applicants}>
            {Object.entries({ ...common.orgs, partner: t.partner }).map(([value, label]) => (
              <label key={value} className="choice py-2 leading-snug">
                <input type="checkbox" name="applicants" value={value} defaultChecked={has("applicants", value)} />
                {label}
              </label>
            ))}
          </Choices>
          <div className="grid grid-cols-1 gap-7 md:grid-cols-2">
            <Question id="call_status" label={t.now} error={errors.call_status}>
              <select className="field" {...bind("call_status")}>
                <option value="">{t.choose}</option>
                {Object.entries(t.calls).map(([value, label]) => (
                  <option key={value} value={value}>{label}</option>
                ))}
              </select>
            </Question>
            <div className="hidden group-has-[option[value=open]:checked]:block">
              <Question id="closes_on" label={t.date} error={errors.closes_on}>
                <input className="field" type="date" {...bind("closes_on")} />
              </Question>
            </div>
          </div>
          <Question id="grant_size" label={t.size} optional={t.optional} error={errors.grant_size}
            hint={t.range}>
            <input className="field" {...bind("grant_size", true)} />
          </Question>
        </Section>

        <Section title={t.contact}>
          <p id="contact-note" className="flex items-start gap-2 text-soft">
            <Icon name="lock" className="mt-1 size-4" />
            {t.private}
          </p>
          <div className="grid gap-7 md:grid-cols-2">
            <Question id="contact_name" label={t.person} error={errors.contact_name}>
              <input className="field" autoComplete="name" {...bind("contact_name")} />
            </Question>
            <Question id="contact_email" label={t.email} error={errors.contact_email}>
              <input className="field" type="email" dir="ltr" autoComplete="email" {...bind("contact_email")} />
            </Question>
          </div>
          <div>
            <label className="flex items-start gap-3">
              <input type="checkbox" name="authority" value="yes" required className="mt-1 size-4.5 shrink-0 accent-accent"
                defaultChecked={!!text("authority")} aria-invalid={!!errors.authority}
                aria-describedby={errors.authority && "authority-error"} />
              {t.authority}
            </label>
            <ErrorText id="authority" error={errors.authority} />
          </div>
        </Section>

        <div className="hidden" aria-hidden>
          <label>Leave this empty <input name="fax" tabIndex={-1} autoComplete="off" /></label>
        </div>

        <button type="submit" disabled={pending} aria-live="polite" className="btn w-full disabled:opacity-60 sm:w-auto">
          {pending ? t.sending : t.submit}
        </button>
      </form>
    </div>
  );
}

function Section({ title, children }: { title: string; children: ReactNode }) {
  return (
    <section className="space-y-7 [&+section]:border-t [&+section]:border-line [&+section]:pt-9">
      <h2 className="text-xl font-semibold tracking-tight">{title}</h2>
      {children}
    </section>
  );
}

function Question({ id, label, hint, optional, error, children }: {
  id: Field; label: string; hint?: string; optional?: string; error?: string; children: ReactNode;
}) {
  return (
    <div>
      <label htmlFor={id} className="font-bold">
        {label}
        {optional && <span className="font-normal text-soft"> ({optional})</span>}
      </label>
      {hint && <p id={`${id}-hint`} className="text-soft">{hint}</p>}
      <div className="mt-2">{children}</div>
      <ErrorText id={id} error={error} />
    </div>
  );
}

function Choices({ id, label, error, children }: { id: Field; label: string; error?: string; children: ReactNode }) {
  return (
    <fieldset aria-invalid={!!error} aria-describedby={error && `${id}-error`}>
      <legend className="font-bold">{label}</legend>
      <div className="mt-2 flex flex-wrap gap-2">{children}</div>
      <ErrorText id={id} error={error} />
    </fieldset>
  );
}

function ErrorText({ id, error }: { id: Field; error?: string }) {
  return error ? <p id={`${id}-error`} className="mt-2 font-medium text-missing">{error}</p> : null;
}
