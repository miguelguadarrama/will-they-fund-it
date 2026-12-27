import type { Locale } from "./i18n/index.ts";

const africa = {
  DZ: "Algeria",
  AO: "Angola",
  BJ: "Benin",
  BW: "Botswana",
  BF: "Burkina Faso",
  BI: "Burundi",
  CV: "Cabo Verde",
  CM: "Cameroon",
  CF: "Central African Republic",
  TD: "Chad",
  KM: "Comoros",
  CG: "Congo",
  CI: "Côte d’Ivoire",
  CD: "Democratic Republic of the Congo",
  DJ: "Djibouti",
  EG: "Egypt",
  GQ: "Equatorial Guinea",
  ER: "Eritrea",
  SZ: "Eswatini",
  ET: "Ethiopia",
  GA: "Gabon",
  GM: "Gambia",
  GH: "Ghana",
  GN: "Guinea",
  GW: "Guinea-Bissau",
  KE: "Kenya",
  LS: "Lesotho",
  LR: "Liberia",
  LY: "Libya",
  MG: "Madagascar",
  MW: "Malawi",
  ML: "Mali",
  MR: "Mauritania",
  MU: "Mauritius",
  MA: "Morocco",
  MZ: "Mozambique",
  NA: "Namibia",
  NE: "Niger",
  NG: "Nigeria",
  RW: "Rwanda",
  ST: "São Tomé and Príncipe",
  SN: "Senegal",
  SC: "Seychelles",
  SL: "Sierra Leone",
  SO: "Somalia",
  ZA: "South Africa",
  SS: "South Sudan",
  SD: "Sudan",
  TZ: "Tanzania",
  TG: "Togo",
  TN: "Tunisia",
  UG: "Uganda",
  ZM: "Zambia",
  ZW: "Zimbabwe",
};

/** With Africa, the parties to the UN climate convention outside Annex I ("developing countries"). */
const otherDeveloping = {
  AF: "Afghanistan",
  AL: "Albania",
  AD: "Andorra",
  AG: "Antigua and Barbuda",
  AR: "Argentina",
  AM: "Armenia",
  AZ: "Azerbaijan",
  BS: "Bahamas",
  BH: "Bahrain",
  BD: "Bangladesh",
  BB: "Barbados",
  BZ: "Belize",
  BT: "Bhutan",
  BO: "Bolivia",
  BA: "Bosnia and Herzegovina",
  BR: "Brazil",
  BN: "Brunei",
  KH: "Cambodia",
  CL: "Chile",
  CN: "China",
  CO: "Colombia",
  CK: "Cook Islands",
  CR: "Costa Rica",
  CU: "Cuba",
  DM: "Dominica",
  DO: "Dominican Republic",
  EC: "Ecuador",
  SV: "El Salvador",
  FJ: "Fiji",
  GE: "Georgia",
  GD: "Grenada",
  GT: "Guatemala",
  GY: "Guyana",
  HT: "Haiti",
  VA: "Holy See",
  HN: "Honduras",
  IN: "India",
  ID: "Indonesia",
  IR: "Iran",
  IQ: "Iraq",
  IL: "Israel",
  JM: "Jamaica",
  JO: "Jordan",
  KZ: "Kazakhstan",
  KI: "Kiribati",
  KW: "Kuwait",
  KG: "Kyrgyzstan",
  LA: "Laos",
  LB: "Lebanon",
  MY: "Malaysia",
  MV: "Maldives",
  MH: "Marshall Islands",
  MX: "Mexico",
  FM: "Micronesia",
  MD: "Moldova",
  MN: "Mongolia",
  ME: "Montenegro",
  MM: "Myanmar",
  NR: "Nauru",
  NP: "Nepal",
  NI: "Nicaragua",
  NU: "Niue",
  KP: "North Korea",
  MK: "North Macedonia",
  OM: "Oman",
  PK: "Pakistan",
  PW: "Palau",
  PS: "Palestine",
  PA: "Panama",
  PG: "Papua New Guinea",
  PY: "Paraguay",
  PE: "Peru",
  PH: "Philippines",
  QA: "Qatar",
  KN: "Saint Kitts and Nevis",
  LC: "Saint Lucia",
  VC: "Saint Vincent and the Grenadines",
  WS: "Samoa",
  SM: "San Marino",
  SA: "Saudi Arabia",
  RS: "Serbia",
  SG: "Singapore",
  SB: "Solomon Islands",
  KR: "South Korea",
  LK: "Sri Lanka",
  SR: "Suriname",
  SY: "Syria",
  TJ: "Tajikistan",
  TH: "Thailand",
  TL: "Timor-Leste",
  TO: "Tonga",
  TT: "Trinidad and Tobago",
  TM: "Turkmenistan",
  TV: "Tuvalu",
  AE: "United Arab Emirates",
  UY: "Uruguay",
  UZ: "Uzbekistan",
  VU: "Vanuatu",
  VE: "Venezuela",
  VN: "Vietnam",
  YE: "Yemen",
};

const annexI = {
  AU: "Australia",
  AT: "Austria",
  BY: "Belarus",
  BE: "Belgium",
  BG: "Bulgaria",
  CA: "Canada",
  HR: "Croatia",
  CY: "Cyprus",
  CZ: "Czechia",
  DK: "Denmark",
  EE: "Estonia",
  FI: "Finland",
  FR: "France",
  DE: "Germany",
  GR: "Greece",
  HU: "Hungary",
  IS: "Iceland",
  IE: "Ireland",
  IT: "Italy",
  JP: "Japan",
  LV: "Latvia",
  LI: "Liechtenstein",
  LT: "Lithuania",
  LU: "Luxembourg",
  MT: "Malta",
  MC: "Monaco",
  NL: "Netherlands",
  NZ: "New Zealand",
  NO: "Norway",
  PL: "Poland",
  PT: "Portugal",
  RO: "Romania",
  RU: "Russia",
  SK: "Slovakia",
  SI: "Slovenia",
  ES: "Spain",
  SE: "Sweden",
  CH: "Switzerland",
  TR: "Türkiye",
  UA: "Ukraine",
  GB: "United Kingdom",
  US: "United States",
};

const regions = Object.entries({ ...africa, ...otherDeveloping, ...annexI });
export const AFRICA = Object.values(africa);
export const DEVELOPING = [...AFRICA, ...Object.values(otherDeveloping)];
export const COUNTRIES = regions.map(([, name]) => name).sort((a, b) => a.localeCompare(b, "en"));

const names = new Map<Locale, Record<string, string>>();

/** Keep canonical names for eligibility and use the platform's localized labels for display. */
export function countryNames(lang: Locale): Record<string, string> {
  const cached = names.get(lang);
  if (cached) return cached;
  const labels = new Intl.DisplayNames(lang, { type: "region" });
  const collator = new Intl.Collator(lang);
  const result = Object.fromEntries(regions
    .map(([code, name]) => [name, lang === "en" ? name : labels.of(code) ?? name])
    .sort((a, b) => collator.compare(a[1], b[1])));
  names.set(lang, result);
  return result;
}

const ALIASES: Record<string, string> = {
  "Cape Verde": "Cabo Verde",
  "Ivory Coast": "Côte d’Ivoire",
  "Cote d'Ivoire": "Côte d’Ivoire",
  "Côte d'Ivoire": "Côte d’Ivoire",
  DRC: "Democratic Republic of the Congo",
  "DR Congo": "Democratic Republic of the Congo",
  "Democratic Republic of Congo": "Democratic Republic of the Congo",
  Swaziland: "Eswatini",
  "Sao Tome": "São Tomé and Príncipe",
  Bosnia: "Bosnia and Herzegovina",
  Burma: "Myanmar",
  "East Timor": "Timor-Leste",
  "Kyrgyz Republic": "Kyrgyzstan",
  "Lao PDR": "Laos",
  "Viet Nam": "Vietnam",
  "St Lucia": "Saint Lucia",
  "St. Lucia": "Saint Lucia",
  "St Vincent": "Saint Vincent and the Grenadines",
  Trinidad: "Trinidad and Tobago",
  Turkey: "Türkiye",
  "Czech Republic": "Czechia",
  UAE: "United Arab Emirates",
  UK: "United Kingdom",
  England: "United Kingdom",
  Scotland: "United Kingdom",
  Wales: "United Kingdom",
  USA: "United States",
};

/** Names that are also ordinary words or first names: only match them capitalised. */
const CASE_SENSITIVE = new Set(["Chad", "Turkey", "Jordan", "Georgia", "Mali", "Niger", "DRC", "UAE", "UK", "USA"]);

const aliases: Partial<Record<Locale, Record<string, string>>> = {
  es: { Fiyi: "Fiji", Perú: "Peru" },
  ru: { Кении: "Kenya", Непале: "Nepal", России: "Russia", Индии: "India", Франции: "France" },
};

/** Compile once per language. Match longer names first so South Sudan wins over Sudan. */
function matcher(lang: Locale) {
  const lookup = new Map<string, { country: string; exact?: string }>();
  function add(name: string, country: string) {
    lookup.set(name.toLowerCase(), { country, exact: CASE_SENSITIVE.has(name) ? name : undefined });
  }
  for (const country of COUNTRIES) add(country, country);
  for (const [alias, country] of Object.entries({ ...ALIASES, ...aliases[lang] })) add(alias, country);
  for (const [country, label] of Object.entries(countryNames(lang))) add(label, country);
  const choices = [...lookup.keys()].sort((a, b) => b.length - a.length)
    .map(name => name.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")).join("|");
  // Chinese country names occur without surrounding spaces.
  const pattern = lang === "zh" ? choices : "(?<!\\p{L})(?:" + choices + ")(?!\\p{L})";
  return { lookup, pattern: new RegExp(pattern, "giu") };
}

const matchers = new Map<Locale, ReturnType<typeof matcher>>();

export function findCountries(text: string, lang: Locale = "en"): string[] {
  if (!text) return [];
  const current = matchers.get(lang) ?? matcher(lang);
  matchers.set(lang, current);
  const found = new Set<string>();
  for (const [match] of text.matchAll(current.pattern)) {
    const entry = current.lookup.get(match.toLowerCase());
    if (entry && (!entry.exact || entry.exact === match)) found.add(entry.country);
  }
  return [...found];
}
