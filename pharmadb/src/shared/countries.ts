// The registers PharmaDB reads, one entry per country. Pages draw tiles, chips and footer links from this list,
// so a third country is one more entry (design brief, rule 9). Flag colours are used only on country tiles.

export type CountryCode = "NG" | "GH";

export type CountryInfo = {
  code: CountryCode;
  name: string;
  /** The register's own name. */
  register: string;
  /** The regulator, as named in the miss wording. */
  regulator: string;
  /** The regulator's public register site. */
  site: string;
  siteLabel: string;
  /** Flag bands, in order, and whether they run in vertical or horizontal bands. */
  flag: { bands: readonly string[]; direction: "vertical" | "horizontal" };
  /** The country landing page. */
  page: string;
};

export const COUNTRIES: readonly CountryInfo[] = [
  {
    code: "NG",
    name: "Nigeria",
    register: "NAFDAC Greenbook",
    regulator: "NAFDAC",
    site: "https://greenbook.nafdac.gov.ng/",
    siteLabel: "greenbook.nafdac.gov.ng",
    flag: { bands: ["#008751", "#FFFFFF", "#008751"], direction: "vertical" },
    page: "/ng",
  },
  {
    code: "GH",
    name: "Ghana",
    register: "Ghana FDA register",
    regulator: "Ghana FDA",
    site: "http://verifypermit.fdaghana.gov.gh/",
    siteLabel: "verifypermit.fdaghana.gov.gh",
    flag: { bands: ["#CE1126", "#FCD116", "#006B3F"], direction: "horizontal" },
    page: "/gh",
  },
];

export const DEFAULT_COUNTRY: CountryCode = "NG";

export function countryInfo(code: string): CountryInfo {
  return COUNTRIES.find((c) => c.code === code) ?? COUNTRIES[0]!;
}
