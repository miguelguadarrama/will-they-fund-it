export const THEMES = ["climate", "food", "water"] as const;
export type Theme = (typeof THEMES)[number];

export const ORGS = ["ngo", "producer", "public", "business"] as const;
export type Org = (typeof ORGS)[number];

export function isOrg(value: string): value is Org {
  return ORGS.some(org => org === value);
}

/** How far the text ties the problem and the work to climate. */
export const CLIMATE_LINKS = ["stated", "hazard", "seasonal", "none"] as const;
export type ClimateLink = (typeof CLIMATE_LINKS)[number];

/** What an idea says, noted once and used for every fund. */
export type Summary = {
  themes: Theme[];
  countries: string[];
  org: Org | null;
  beneficiaries: string;
  /** Only from the AI model. The key-word reader can't tell what a text means. */
  story?: { problem: string; cause: string; work: string; climate: ClimateLink };
};

export type Route = "direct" | "partner" | "delivery" | "no" | "unclear";

export type ApplicantRule = {
  route: Route;
  text: string;
  needs?: string;
  source?: string;
};

/** What the fund says a rule means. It's for the AI model and isn't shown. */
export type Guidance = { text: string; source: string };

/** One fund and its published rules, from the `funds` table. */
export type FundPack = {
  id: string;
  name: string;
  url: string;
  lastChecked: string;
  revision: string;
  reviewNote?: string;
  themes: {
    main: Theme[];
    also: Theme[];
    /** The published aims include work outside the directory's three themes. */
    otherPurposes?: boolean;
    text: string;
    needs: string;
    source: string;
    guidance?: Guidance;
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
  criteria: { text: string; source: string; guidance?: Guidance }[];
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
  guidanceSource?: string;
  /** From the AI model: why, and the words it relied on. */
  reason?: string;
  unverified?: boolean;
  quote?: string;
};

/** What the AI model found when it compared the applicant's text with one rule. */
export type Assessed<S extends string = Status> = {
  status: S;
  reason: string;
  unverified?: boolean;
  /** The applicant's own words. Only set when they really appear in the text. */
  quote?: string;
};

export type Verdict = "direct" | "partner" | "unclear" | "no";

/** How the AI model sees one idea against one fund. */
export type Assessment = {
  verdict: Verdict;
  summary: string;
  questions: string[];
  purpose: Assessed;
  /** Computed from the published rules, never supplied by the model. */
  place: { status: Status };
  applicant: { status: Status | "partner" };
  revision: string;
  /** In the order of the fund's criteria. "absent" means the text says nothing about it. */
  criteria: Assessed<Status | "absent">[];
};

export type Outcome = "closed" | "could-fit" | "with-partner" | "unclear" | "no-fit";

export type FundResult = {
  fund: FundPack;
  outcome: Outcome;
  route: Route;
  checks: Check[];
  /** Missing when the AI model couldn't assess this fund, and only the basic details were compared. */
  assessment?: Assessment;
};
