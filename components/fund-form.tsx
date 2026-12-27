"use client";

import Link from "next/link";
import { useActionState, useEffect, useRef, type ReactNode } from "react";
import { submitFund, type FormState } from "@/app/add-fund/actions";
import { APPLICANTS, CALLS, LIMITS, SUBMISSION_THEMES, type Field } from "@/lib/submission";
import { Icon } from "./icon";

const START: FormState = { attempt: 0, values: {}, errors: {} };

export function FundForm() {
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
        <h1 data-message tabIndex={-1} className="display">Thank you. We have your details.</h1>
        <p className="mt-4 max-w-2xl text-lg text-soft">
          {state.received.onlyOther
            ? `We only check climate, food and water ideas today, so we can’t list ${state.received.name} yet. We’ll email you if that changes.`
            : `We’ll check ${state.received.name} against its published rules and email you with any questions. It joins the list once that’s done.`}
        </p>
        <Link href="/" className="btn mt-8">Back to the checker</Link>
      </div>
    );
  }

  const { values, errors } = state;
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
      <h1 className="display">Add your fund</h1>
      <p className="mt-3 max-w-2xl text-lg text-soft">
        Tell us the basics and link to your published rules. We check every fund before listing it,
        and all funds are treated the same. A listing is free and isn’t an endorsement.
        Please answer every question unless it’s marked optional.
      </p>

      {/* Remounting on each attempt puts back what was typed, selects included. */}
      <form key={state.attempt} action={action} noValidate className="panel group mt-8 space-y-10">
        {count > 0 && (
          <p role="alert" className="rounded-xl bg-missing-wash px-5 py-3 font-medium text-missing">
            {count === 1 ? "One answer needs" : `${count} answers need`} your attention.
          </p>
        )}
        {state.failed && (
          <p role="alert" data-message tabIndex={-1} className="rounded-xl bg-missing-wash px-5 py-3 font-medium text-missing">
            We couldn’t save your details. Your answers are still here, so please try again in a few minutes.
          </p>
        )}

        <Section title="The fund">
          <Question id="name" label="Fund name" error={errors.name}>
            <input className="field" {...bind("name")} />
          </Question>
          <Question id="description" label="Short description" error={errors.description}
            hint="What it supports and who it’s for, in one or two sentences.">
            <textarea className="field block py-3" rows={3} {...bind("description", true)} />
          </Question>
          <Choices id="themes" label="What does it fund?" error={errors.themes}>
            {SUBMISSION_THEMES.map((theme) => (
              <label key={theme} className="choice capitalize">
                <input type="checkbox" name="themes" value={theme} id={`theme-${theme}`} defaultChecked={has("themes", theme)} />
                {theme}
              </label>
            ))}
          </Choices>
          <div className="hidden group-has-[#theme-other:checked]:block">
            <Question id="other_theme" label="Which other theme?" error={errors.other_theme}
              hint="We only check climate, food and water ideas today.">
              <input className="field" {...bind("other_theme", true)} />
            </Question>
          </div>
          <Question id="website_url" label="Website" error={errors.website_url}>
            <input className="field" type="url" inputMode="url" placeholder="https://" {...bind("website_url")} />
          </Question>
        </Section>

        <Section title="Who can get funding">
          <Question id="guidance_url" label="Link to your rules" error={errors.guidance_url}
            hint="The public page or document that says who can apply and how ideas are chosen. The more specific, the better.">
            <input className="field" type="url" inputMode="url" placeholder="https://" {...bind("guidance_url", true)} />
          </Question>
          <Question id="regions" label="Where do you fund ideas?" error={errors.regions}
            hint="For example: developing countries, East Africa, or a list of countries.">
            <input className="field" {...bind("regions", true)} />
          </Question>
          <Choices id="applicants" label="Who can apply?" error={errors.applicants}>
            {Object.entries(APPLICANTS).map(([value, label]) => (
              <label key={value} className="choice py-2 leading-snug">
                <input type="checkbox" name="applicants" value={value} defaultChecked={has("applicants", value)} />
                {label}
              </label>
            ))}
          </Choices>
          <div className="grid grid-cols-1 gap-7 md:grid-cols-2">
            <Question id="call_status" label="Can people apply now?" error={errors.call_status}>
              <select className="field" {...bind("call_status")}>
                <option value="">Choose one</option>
                {Object.entries(CALLS).map(([value, label]) => (
                  <option key={value} value={value}>{label}</option>
                ))}
              </select>
            </Question>
            <div className="hidden group-has-[option[value=open]:checked]:block">
              <Question id="closes_on" label="Closing date" error={errors.closes_on}>
                <input className="field" type="date" {...bind("closes_on")} />
              </Question>
            </div>
          </div>
          <Question id="grant_size" label="Usual grant size" optional error={errors.grant_size}
            hint="For example, $25,000 to $50,000.">
            <input className="field" {...bind("grant_size", true)} />
          </Question>
        </Section>

        <Section title="Your contact details">
          <p id="contact-note" className="flex items-start gap-2 text-soft">
            <Icon name="lock" className="mt-1 size-4" />
            We only use these to contact you about this listing. They’re never shown in the app.
          </p>
          <div className="grid gap-7 md:grid-cols-2">
            <Question id="contact_name" label="Your name" error={errors.contact_name}>
              <input className="field" autoComplete="name" {...bind("contact_name")} />
            </Question>
            <Question id="contact_email" label="Work email" error={errors.contact_email}>
              <input className="field" type="email" autoComplete="email" {...bind("contact_email")} />
            </Question>
          </div>
          <div>
            <label className="flex items-start gap-3">
              <input type="checkbox" name="authority" value="yes" required className="mt-1 size-4.5 shrink-0 accent-accent"
                defaultChecked={!!text("authority")} aria-invalid={!!errors.authority}
                aria-describedby={errors.authority && "authority-error"} />
              I work for this fund or can speak for it.
            </label>
            <ErrorText id="authority" error={errors.authority} />
          </div>
        </Section>

        <div className="hidden" aria-hidden>
          <label>Leave this empty <input name="fax" tabIndex={-1} autoComplete="off" /></label>
        </div>

        <button type="submit" disabled={pending} aria-live="polite" className="btn w-full disabled:opacity-60 sm:w-auto">
          {pending ? "Sending…" : "Send for review"}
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
  id: Field; label: string; hint?: string; optional?: boolean; error?: string; children: ReactNode;
}) {
  return (
    <div>
      <label htmlFor={id} className="font-bold">
        {label}
        {optional && <span className="font-normal text-soft"> (optional)</span>}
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
