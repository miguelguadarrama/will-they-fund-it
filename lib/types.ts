export const THEMES = ["climate", "food", "water"] as const;
export type Theme = (typeof THEMES)[number];

export const ORGS = {
  ngo: "NGO or community group",
  producer: "Farmer or producer organisation",
  public: "Government or public body",
  business: "Business",
} as const;
export type Org = keyof typeof ORGS;

/** The editable details of an idea used to check each fund. */
export type Summary = {
  themes: Theme[];
  countries: string[];
  org: Org | null;
  beneficiaries: string;
};

export type Route = "direct" | "partner" | "delivery" | "no" | "unclear";

export type ApplicantRule = {
  route: Route;
  text: string;
  needs?: string;
  source?: string;
};

/** One fund and its published rules, from the `funds` table. */
export type FundPack = {
  id: string;
  name: string;
  url: string;
  lastChecked: string;
  reviewNote?: string;
  themes: {
    main: Theme[];
    also: Theme[];
    text: string;
    needs: string;
    source: string;
  };
  region: {
    scope: "africa" | "developing" | "varies";
    text: string;
    source: string;
  };
  applicants: { source: string; default: ApplicantRule } & Partial<
    Record<Org | "unknown", ApplicantRule>
  >;
  call: {
    status: "open" | "closed" | "rolling" | "varies";
    text: string;
    source: string;
  };
  size?: { text: string; source: string };
  criteria: { text: string; source: string }[];
};

export type Status = "met" | "unclear" | "missing";

export type Check = {
  label: string;
  status: Status;
  /** A short explanation for the fund overview when this check affects the outcome. */
  hint?: string;
  text: string;
  needs?: string;
  source: string;
};

export type Outcome = "closed" | "could-fit" | "with-partner" | "unclear" | "no-fit";

export type FundResult = {
  fund: FundPack;
  outcome: Outcome;
  route: Route;
  checks: Check[];
};
