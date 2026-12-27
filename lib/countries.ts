const split = (names: string) => names.split(",").map((name) => name.trim());

export const AFRICA = split(
  "Algeria, Angola, Benin, Botswana, Burkina Faso, Burundi, Cabo Verde, Cameroon, Central African Republic, Chad, Comoros, Congo, Côte d’Ivoire, Democratic Republic of the Congo, Djibouti, Egypt, Equatorial Guinea, Eritrea, Eswatini, Ethiopia, Gabon, Gambia, Ghana, Guinea, Guinea-Bissau, Kenya, Lesotho, Liberia, Libya, Madagascar, Malawi, Mali, Mauritania, Mauritius, Morocco, Mozambique, Namibia, Niger, Nigeria, Rwanda, São Tomé and Príncipe, Senegal, Seychelles, Sierra Leone, Somalia, South Africa, South Sudan, Sudan, Tanzania, Togo, Tunisia, Uganda, Zambia, Zimbabwe",
);

/** With Africa, the parties to the UN climate convention outside Annex I ("developing countries"). */
const OTHER_DEVELOPING = split(
  "Afghanistan, Albania, Andorra, Antigua and Barbuda, Argentina, Armenia, Azerbaijan, Bahamas, Bahrain, Bangladesh, Barbados, Belize, Bhutan, Bolivia, Bosnia and Herzegovina, Brazil, Brunei, Cambodia, Chile, China, Colombia, Cook Islands, Costa Rica, Cuba, Dominica, Dominican Republic, Ecuador, El Salvador, Fiji, Georgia, Grenada, Guatemala, Guyana, Haiti, Holy See, Honduras, India, Indonesia, Iran, Iraq, Israel, Jamaica, Jordan, Kazakhstan, Kiribati, Kuwait, Kyrgyzstan, Laos, Lebanon, Malaysia, Maldives, Marshall Islands, Mexico, Micronesia, Moldova, Mongolia, Montenegro, Myanmar, Nauru, Nepal, Nicaragua, Niue, North Korea, North Macedonia, Oman, Pakistan, Palau, Palestine, Panama, Papua New Guinea, Paraguay, Peru, Philippines, Qatar, Saint Kitts and Nevis, Saint Lucia, Saint Vincent and the Grenadines, Samoa, San Marino, Saudi Arabia, Serbia, Singapore, Solomon Islands, South Korea, Sri Lanka, Suriname, Syria, Tajikistan, Thailand, Timor-Leste, Tonga, Trinidad and Tobago, Turkmenistan, Tuvalu, United Arab Emirates, Uruguay, Uzbekistan, Vanuatu, Venezuela, Vietnam, Yemen",
);

const ANNEX_I = split(
  "Australia, Austria, Belarus, Belgium, Bulgaria, Canada, Croatia, Cyprus, Czechia, Denmark, Estonia, Finland, France, Germany, Greece, Hungary, Iceland, Ireland, Italy, Japan, Latvia, Liechtenstein, Lithuania, Luxembourg, Malta, Monaco, Netherlands, New Zealand, Norway, Poland, Portugal, Romania, Russia, Slovakia, Slovenia, Spain, Sweden, Switzerland, Türkiye, Ukraine, United Kingdom, United States",
);

export const DEVELOPING = [...AFRICA, ...OTHER_DEVELOPING];
export const COUNTRIES = [...DEVELOPING, ...ANNEX_I].sort((a, b) =>
  a.localeCompare(b, "en"),
);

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

/** Longest first, so "South Sudan" is read before "Sudan". */
const MATCHERS = [...COUNTRIES.map((c) => [c, c]), ...Object.entries(ALIASES)]
  .sort((a, b) => b[0].length - a[0].length)
  .map(([name, country]) => ({
    country,
    pattern: new RegExp(
      `(?<![\\p{L}])${name.replace(/[.]/g, "\\.")}(?![\\p{L}])`,
      CASE_SENSITIVE.has(name) ? "gu" : "giu",
    ),
  }));

/** Countries named in the text, in the order they appear. */
export function findCountries(text: string): string[] {
  const found = new Map<string, number>();
  let rest = text;
  for (const { country, pattern } of MATCHERS) {
    rest = rest.replace(pattern, (match, offset: number) => {
      found.set(country, Math.min(offset, found.get(country) ?? Infinity));
      return "#".repeat(match.length);
    });
  }
  return [...found].sort((a, b) => a[1] - b[1]).map(([country]) => country);
}
