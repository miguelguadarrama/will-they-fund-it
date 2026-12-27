import { ORGS, THEMES } from "./types.ts";

/** What a fund tells us so it can be reviewed and added to the list. */
export type Submission = {
  name: string;
  description: string;
  themes: string[];
  other_theme: string | null;
  website_url: string;
  guidance_url: string;
  regions: string;
  applicants: string[];
  call_status: string;
  closes_on: string | null;
  grant_size: string | null;
  contact_name: string;
  contact_email: string;
};

export type Field = keyof Submission | "authority";
export type Errors = Partial<Record<Field, string>>;
/** The form as typed, so nothing is lost when something needs fixing. */
export type Values = Partial<Record<Field, string | string[]>>;

export const SUBMISSION_THEMES = [...THEMES, "other"] as const;

export const APPLICANTS: Record<string, string> = {
  ...ORGS,
  partner: "Only through an accredited or partner organisation",
};

export const CALLS: Record<string, string> = {
  open: "Open now, with a closing date",
  rolling: "Open all year",
  closed: "Closed for now",
  varies: "It varies by country or programme",
};

export const LIMITS = {
  name: 120,
  description: 300,
  other_theme: 80,
  website_url: 500,
  guidance_url: 500,
  regions: 200,
  grant_size: 120,
  contact_name: 120,
  contact_email: 254,
} as const;

/**
 * Reject IP addresses and local-looking hosts. A domain can still redirect or
 * resolve to a private address. No automatic server-side fetches of submitted URLs.
 */
export function publicUrl(input: string): string | null {
  const text = input.trim();
  if (!text || /\s/.test(text)) return null;
  try {
    const url = new URL(/^[a-z][a-z\d+.-]*:/i.test(text) ? text : `https://${text}`);
    const host = url.hostname.toLowerCase();
    if (!["http:", "https:"].includes(url.protocol)) return null;
    if (url.username || url.password || url.port) return null;
    // Needs a real domain ending, which also rules out localhost and IP addresses.
    if (!/^([a-z\d]([a-z\d-]*[a-z\d])?\.)+(xn--[a-z\d-]+|[a-z]{2,})$/.test(host)) return null;
    if (/\.(local|localhost|internal|lan|home|corp|test|example|invalid)$/.test(host)) return null;
    return url.href.length <= LIMITS.website_url ? url.href : null;
  } catch {
    return null;
  }
}

export function parseSubmission(
  form: FormData,
  today = new Date(),
): { values: Values; errors: Errors; submission: Submission | null } {
  const text = (field: Field) => {
    const value = form.get(field);
    return typeof value === "string" ? value.trim() : "";
  };
  const list = (field: Field, allowed: readonly string[]) =>
    allowed.filter((option) => form.getAll(field).includes(option));

  const themes = list("themes", SUBMISSION_THEMES);
  const applicants = list("applicants", Object.keys(APPLICANTS));
  const values: Values = {
    name: text("name"),
    description: text("description"),
    themes,
    other_theme: text("other_theme"),
    website_url: text("website_url"),
    guidance_url: text("guidance_url"),
    regions: text("regions"),
    applicants,
    call_status: text("call_status"),
    closes_on: text("closes_on"),
    grant_size: text("grant_size"),
    contact_name: text("contact_name"),
    contact_email: text("contact_email"),
    authority: text("authority"),
  };

  const errors: Errors = {};
  const website = publicUrl(text("website_url"));
  const guidance = publicUrl(text("guidance_url"));
  const badUrl = "Enter a public web address, like https://www.yourfund.org.";

  if (text("name").length < 2) errors.name = "Enter the fund’s name.";
  if (text("description").length < 20) errors.description = "Describe the fund in a sentence or two.";
  if (!themes.length) errors.themes = "Choose at least one theme.";
  if (themes.includes("other") && !text("other_theme")) errors.other_theme = "Tell us the other theme.";
  if (!website) errors.website_url = badUrl;
  if (!guidance) errors.guidance_url = "Enter the public web address of the page or document with your rules.";
  if (text("regions").length < 2) errors.regions = "Tell us where you fund ideas.";
  if (!applicants.length) errors.applicants = "Choose at least one.";
  if (!Object.hasOwn(CALLS, text("call_status"))) errors.call_status = "Choose the option that fits best.";
  if (text("call_status") === "open") {
    const date = text("closes_on");
    // A day of slack, so "today" works in every time zone.
    const earliest = new Date(today.getTime() - 86_400_000).toISOString().slice(0, 10);
    const parsed = new Date(date);
    if (!Number.isFinite(parsed.getTime()) || parsed.toISOString().slice(0, 10) !== date) {
      errors.closes_on = "Enter the closing date.";
    } else if (date < earliest) {
      errors.closes_on = "This date has passed. Enter a later one, or choose “Closed for now”.";
    }
  }
  if (text("contact_name").length < 2) errors.contact_name = "Enter your name.";
  if (!/^[^@\s]+@[^@\s.]+(\.[^@\s.]+)+$/.test(text("contact_email"))) {
    errors.contact_email = "Enter an email address, like name@yourfund.org.";
  }
  if (text("authority") !== "yes") errors.authority = "Only someone who can speak for the fund can add it.";

  for (const [field, max] of Object.entries(LIMITS) as [keyof typeof LIMITS, number][]) {
    if (text(field).length > max) errors[field] = `Keep this under ${max} characters.`;
  }

  if (Object.keys(errors).length) return { values, errors, submission: null };
  return {
    values,
    errors,
    submission: {
      name: text("name"),
      description: text("description"),
      themes,
      other_theme: themes.includes("other") ? text("other_theme") : null,
      website_url: website!,
      guidance_url: guidance!,
      regions: text("regions"),
      applicants,
      call_status: text("call_status"),
      closes_on: text("call_status") === "open" ? text("closes_on") : null,
      grant_size: text("grant_size") || null,
      contact_name: text("contact_name"),
      contact_email: text("contact_email"),
    },
  };
}
