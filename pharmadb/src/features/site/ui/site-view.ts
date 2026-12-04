// The Landing and API & services pages' content as data, so the pages only draw it and tests can check it.
// Limits here are copies of the stored plans and the anonymous rule; tests/e2e/ui-copy.test.ts fails if they drift.

export type Service = {
  id: string;
  /** The name on API & services. */
  name: string;
  /** The shorter name on the Landing grid. */
  short: string;
  live: boolean;
  description: string;
  endpoint: string | null;
  gives: string;
  gets: string;
  access: string;
  limit: string;
  /** Requests per minute, for the copy test: [lowest, highest]. */
  perMinute: readonly [number, number];
  cta: { label: string; href: string };
};

/** One entry per service. A new health API is one more entry; no layout changes. */
export const SERVICES: readonly Service[] = [
  {
    id: "check",
    name: "Register check (web)",
    short: "Product check",
    live: true,
    description: "Pick a country, search once, and read what the register lists. Built for phones.",
    endpoint: null,
    gives: "A country, and a name, brand, ingredient or registration number",
    gets: "Up to 20 register entries, each linked to its source",
    access: "Free, no account",
    limit: "20/min per address",
    perMinute: [20, 20],
    cta: { label: "Check a product", href: "/check" },
  },
  {
    id: "search",
    name: "Public search API",
    short: "Public search API",
    live: true,
    description: "The same search as the web check, as JSON. Typos, common names and brands work.",
    endpoint: "GET /api/v1/public/search?country=&q=",
    gives: "country (NG or GH), q, and an optional category",
    gets: "Up to 20 results, best first, with why each matched",
    access: "Free, no key",
    limit: "20/min per address",
    perMinute: [20, 20],
    cta: { label: "Read the docs", href: "/docs#search" },
  },
  {
    id: "lookup",
    name: "Product lookup API",
    short: "Product lookup API",
    live: true,
    description: "Look up one registration number. A number we do not hold is a normal answer, not an error.",
    endpoint: "GET /api/v1/products/{country}/{regNo}",
    gives: "A country and a registration number",
    gets: "found or not_found, with the product when found",
    access: "API key, Free or Pro",
    limit: "60 to 600/min",
    perMinute: [60, 600],
    cta: { label: "Get API key", href: "/signup" },
  },
];

export const PRINCIPLES: readonly { title: string; text: string }[] = [
  { title: "Copied as published", text: "Records are shown exactly as the regulator publishes them, errors included." },
  { title: "One country at a time", text: "You choose the register first. Nigeria and Ghana never share one result list." },
  { title: "Always linked to the source", text: "Every result links to the register page it came from, with the time it was read." },
  { title: "No verdicts", text: "PharmaDB shows what the register lists. It never tells you what to think of a product." },
];

export type PlanPreview = { name: string; perMinute: number; perMonth: number };

/** Free and Pro limits, as stored by the billing feature. */
export const PLAN_PREVIEW: readonly PlanPreview[] = [
  { name: "Free", perMinute: 60, perMonth: 1_000 },
  { name: "Pro", perMinute: 600, perMonth: 100_000 },
];

/** The domain used in examples until the production domain is confirmed (open item). */
export const EXAMPLE_ORIGIN = "https://pharmadb.africa";

export const CURL_EXAMPLE = `curl ${EXAMPLE_ORIGIN}/api/v1/products/NG/A4-1001 \\
  -H "Authorization: Bearer YOUR_API_KEY"`;

/** The lookup answer in the example. `message` is the API's own found wording. */
export const LOOKUP_EXAMPLE = {
  result: "found",
  product: {
    country: "NG",
    regNo: "A4-1001",
    name: "Paracetamol 500mg Tablets",
    category: "drug",
    status: "active",
    sourceUrl: "https://greenbook.nafdac.gov.ng/",
    fetchedAt: "2026-12-03T14:10:00Z",
  },
  message: "Found in the register copy we hold. Check the source link for the current entry.",
} as const;

/** The answer as the API sends it: every success is wrapped in `data`. */
export const JSON_EXAMPLE = JSON.stringify({ data: LOOKUP_EXAMPLE }, null, 2);

export const fmt = (n: number): string => n.toLocaleString("en-US");

type Params = Record<string, string | string[] | undefined>;

/**
 * Old shared links pointed at `/?country=..&q=..`. The search now lives at `/check`. Returns the new address
 * for such a link, or null when the address holds no search.
 */
export function legacyCheckUrl(params: Params): string | null {
  const keep = ["country", "q", "category"] as const;
  const out = new URLSearchParams();
  for (const k of keep) {
    const v = params[k];
    const value = Array.isArray(v) ? v[0] : v;
    if (value !== undefined && value !== "") out.set(k, value);
  }
  if (!out.has("q") && !out.has("country")) return null;
  return `/check?${out.toString()}`;
}
