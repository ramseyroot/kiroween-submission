// The Check and Results pages' decisions as plain functions, so they can be tested without a browser: addresses,
// labels, badge shapes, read times, summaries and error texts. The page shows what the API returns. It holds no
// product data, no ranking and no verdict of its own (design brief, rule 1). Nothing here imports React.

import { COUNTRIES, DEFAULT_COUNTRY, countryInfo } from "../../../shared/countries.ts";
import type { CountryCode } from "../../../shared/countries.ts";
import type { BadgeShape } from "../../../shared/ui/StatusBadge/StatusBadge.tsx";

export type Country = CountryCode;
export { COUNTRIES, DEFAULT_COUNTRY, countryInfo };

/**
 * The API's query limit and categories. Copied here, not imported, because the products domain file uses
 * node:crypto, which cannot run in the browser. check-view.test.ts fails if they drift from the domain.
 */
export const MAX_QUERY_LENGTH = 100;
export const CATEGORIES = ["food", "drug", "cosmetic", "device", "other"] as const;
export type Category = (typeof CATEGORIES)[number];

/** The fields of a search result the page shows: the API's product view plus `score` and `matchedOn`. */
export type Hit = {
  id: string;
  country: string;
  regNo: string;
  name: string;
  category: string;
  synonym: string | null;
  ingredients?: string | null;
  form: string | null;
  strength: string | null;
  applicant: string | null;
  approvedOn: string | null;
  expiresOn: string | null;
  status: string;
  source: string;
  sourceUrl: string;
  fetchedAt?: string | null;
  tlsVerified: boolean;
  score?: number;
  matchedOn?: string;
};

/** The fixed wording for a search with no result (design brief, rule 3). Never change it here alone. */
export const MISS_TEXT = "Not found in our copy of the register. This does not tell you whether the product is genuine. Check with NAFDAC or Ghana FDA.";

/** Four searches that show what the check can do, each with what it shows. */
export const EXAMPLES: readonly { q: string; hint: string }[] = [
  { q: "paracetmol", hint: "typo" },
  { q: "acetaminophen", hint: "common name" },
  { q: "panadol", hint: "brand" },
  { q: "A4-1001", hint: "reg. number" },
];

export const SEARCH_TIPS: readonly string[] = [
  "Check the spelling on the pack, or try fewer words.",
  "Try the registration number printed on the label.",
  "Try the active ingredient instead of the brand name.",
];

const enc = encodeURIComponent;

export type Search = { country: string; q: string; category?: string | null };

/** The address of the public search API for a search. */
export function searchUrl(input: Search): string {
  const cat = input.category ? `&category=${enc(input.category)}` : "";
  return `/api/v1/public/search?country=${enc(input.country)}&q=${enc(input.q)}${cat}`;
}

/** The shareable address of a search. An empty box gives the plain Check page. */
export function pageUrl(input: Search): string {
  const q = input.q.trim();
  const cat = input.category ? `&category=${enc(input.category)}` : "";
  if (q === "") return input.country === DEFAULT_COUNTRY ? "/check" : `/check?country=${enc(input.country)}`;
  return `/check?country=${enc(input.country)}&q=${enc(q)}${cat}`;
}

type Params = { get(name: string): string | null } | Record<string, string | string[] | undefined>;

function read(params: Params, name: string): string {
  if (typeof (params as { get?: unknown }).get === "function") return (params as { get(n: string): string | null }).get(name) ?? "";
  const v = (params as Record<string, string | string[] | undefined>)[name];
  return (Array.isArray(v) ? v[0] : v) ?? "";
}

/** Reads `country`, `q` and `category` from the address. An unknown country becomes NG; `q` is cut to the API's limit. */
export function parsePageParams(params: Params): { country: Country; q: string; category: Category | null } {
  const c = read(params, "country").trim().toUpperCase();
  const country = (COUNTRIES.find((x) => x.code === c)?.code ?? DEFAULT_COUNTRY) as Country;
  const cat = read(params, "category").trim().toLowerCase();
  const category = (CATEGORIES as readonly string[]).includes(cat) ? (cat as Category) : null;
  return { country, q: read(params, "q").trim().slice(0, MAX_QUERY_LENGTH), category };
}

export function statusLabel(status: string): string {
  switch (status) {
    case "active":
      return "Active";
    case "expired":
      return "Expired";
    case "withdrawn":
      return "Withdrawn";
    default:
      return "Status unknown";
  }
}

/** Status is told apart by shape: solid Active, outline Expired, struck Withdrawn, dashed Status unknown. */
export function badgeShape(status: string): BadgeShape {
  switch (status) {
    case "active":
      return "solid";
    case "expired":
      return "outline";
    case "withdrawn":
      return "struck";
    default:
      return "dashed";
  }
}

const CATEGORY_LABELS: Record<string, string> = { food: "Food", drug: "Drug", cosmetic: "Cosmetic", device: "Device", other: "Other" };

export function categoryLabel(category: string): string {
  return CATEGORY_LABELS[category] ?? category;
}

/** The category filter: All, then each category, in the brief's order. */
export const CATEGORY_FILTER: readonly { value: Category | null; label: string }[] = [
  { value: null, label: "All" },
  ...(["drug", "food", "cosmetic", "device", "other"] as const).map((c) => ({ value: c, label: CATEGORY_LABELS[c]! })),
];

/** Labelled facts, only the ones the entry has, in a fixed order. The registration number is shown in mono. */
export function factsOf(hit: Pick<Hit, "regNo" | "applicant" | "form" | "strength" | "approvedOn" | "expiresOn">): { label: string; value: string; mono?: boolean }[] {
  const rows: [string, string | null, boolean][] = [
    ["Registration number", hit.regNo, true],
    ["Company", hit.applicant, false],
    ["Form", hit.form, false],
    ["Strength", hit.strength, false],
    ["Approved", hit.approvedOn, false],
    ["Expires", hit.expiresOn, false],
  ];
  return rows
    .filter((r): r is [string, string, boolean] => r[1] !== null && r[1].trim() !== "")
    .map(([label, value, mono]) => (mono ? { label, value, mono } : { label, value }));
}

/** The line under the name: the common name, else the ingredients, else nothing. */
export function subtitleOf(hit: Pick<Hit, "synonym" | "ingredients">): string | null {
  if (hit.synonym && hit.synonym.trim() !== "") return hit.synonym.trim();
  if (hit.ingredients && hit.ingredients.trim() !== "") return hit.ingredients.trim();
  return null;
}

const MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];

/** When the register was read, in UTC: "Read 3 Dec 2026, 14:10 UTC". Null when the time is missing or unreadable. */
export function readTime(fetchedAt: string | null | undefined): string | null {
  if (!fetchedAt) return null;
  const d = new Date(fetchedAt);
  if (Number.isNaN(d.getTime())) return null;
  const hh = String(d.getUTCHours()).padStart(2, "0");
  const mm = String(d.getUTCMinutes()).padStart(2, "0");
  return `Read ${d.getUTCDate()} ${MONTHS[d.getUTCMonth()]} ${d.getUTCFullYear()}, ${hh}:${mm} UTC`;
}

const MATCH_LABELS: Record<string, string> = {
  regNo: "registration number",
  name: "product name",
  synonym: "common name",
  ingredients: "ingredient",
  alias: "brand or alias",
};

/** Why a result matched, in words. Null when the API did not say. */
export function matchLabel(matchedOn: string | null | undefined): string | null {
  return matchedOn ? (MATCH_LABELS[matchedOn] ?? null) : null;
}

/** "4 results in the Ghana FDA register", "1 result in the NAFDAC Greenbook". */
export function summaryLine(count: number, country: string): string {
  return `${count} ${count === 1 ? "result" : "results"} in the ${countryInfo(country).register}`;
}

/** The label of the search box: it names the register. */
export function searchLabel(country: string): string {
  return `Search the ${countryInfo(country).register.replace(/ register$/, "")} register`;
}

/** The register to suggest after a miss: the next one in the list. */
export function otherCountry(country: string): Country {
  const i = COUNTRIES.findIndex((c) => c.code === country);
  return COUNTRIES[(i + 1) % COUNTRIES.length]!.code;
}

/** A readable message for a failed search. `body` is the parsed JSON of the answer, if there was one. */
export function errorText(status: number, body: unknown, retryAfterSeconds?: number | null): string {
  if (status === 0) return "The search could not reach the server. Check your connection and try again.";
  if (status === 429) {
    const wait = retryAfterSeconds !== undefined && retryAfterSeconds !== null && retryAfterSeconds > 0 ? ` Try again in ${Math.ceil(retryAfterSeconds)} seconds.` : " Try again in a minute.";
    return `Too many searches from this address.${wait}`;
  }
  if (status >= 500) return "Something went wrong on our side. Please try again.";
  const message = (body as { error?: { message?: unknown } } | null)?.error?.message;
  if (status === 400 && typeof message === "string" && message !== "") return message;
  return "The search could not be completed.";
}

/** The 429 wait bar: seconds left and the share of the wait still to go (1 at the start, 0 when done). */
export function retryState(totalSeconds: number, elapsedSeconds: number): { left: number; fraction: number; done: boolean } {
  const total = Math.max(1, Math.ceil(totalSeconds));
  const left = Math.max(0, total - Math.floor(elapsedSeconds));
  return { left, fraction: left / total, done: left === 0 };
}
