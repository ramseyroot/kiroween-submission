// The Docs page's content as data, so the page only draws it and tests can check it. Limits come from the same
// constants as Landing and API & services (site-view.ts), which tests/e2e/ui-copy.test.ts checks against the stored
// plans and the anonymous rule. Nothing here imports React.

import { SOURCE_ERRORS_NOTE } from "../../../shared/ui/shell-view.ts";
import { EXAMPLE_ORIGIN, fmt, LOOKUP_EXAMPLE, PLAN_PREVIEW, SERVICES } from "./site-view.ts";

export type DocBlock =
  | { kind: "p"; text: string }
  | { kind: "code"; label: string; code: string }
  | { kind: "table"; caption: string; head: readonly string[]; rows: readonly (readonly string[])[] }
  | { kind: "list"; items: readonly string[] };

export type DocSection = { id: string; title: string; blocks: readonly DocBlock[] };

/** Requests a minute without a key, per address: the public search's limit. */
export const ANONYMOUS_PER_MINUTE = SERVICES.find((s) => s.id === "search")!.perMinute[0];

const json = (v: unknown) => JSON.stringify(v, null, 2);

const SEARCH_EXAMPLE = {
  data: {
    results: [
      {
        id: "ng-a41001",
        country: "NG",
        regNo: "A4-1001",
        name: "Paracetamol 500mg Tablets",
        category: "drug",
        synonym: "Acetaminophen",
        status: "active",
        source: "nafdac",
        sourceUrl: "https://greenbook.nafdac.gov.ng/",
        fetchedAt: "2026-12-03T14:10:00Z",
        score: 92,
        matchedOn: "name",
        "…": "the other fields in the table below",
      },
    ],
  },
};

const ERROR_EXAMPLE = { error: { code: "validation", message: "Choose a country: NG, GH.", request_id: "r_01JF…" } };

/** The sections, in reading order. Each `id` is the anchor the side index links to. */
export const DOC_SECTIONS: readonly DocSection[] = [
  {
    id: "start",
    title: "Get a key",
    blocks: [
      { kind: "p", text: "Create a free account, then open API keys and create a key. The full key is shown once, right after you create it: copy it then. We keep only a hash of it." },
      { kind: "p", text: "One key works for every PharmaDB API. Rotate a key to replace it with a new one, or revoke it to stop it at once. Searching without a key needs no account." },
    ],
  },
  {
    id: "auth",
    title: "Send the key",
    blocks: [
      { kind: "p", text: "Send the key in the `Authorization` header as a bearer token. The `X-API-Key` header works too. Never put a key in an address." },
      { kind: "code", label: "Header", code: "Authorization: Bearer YOUR_API_KEY" },
      { kind: "p", text: "A missing, revoked or expired key gets `401` with the code `unauthorized`." },
    ],
  },
  {
    id: "search",
    title: "Search",
    blocks: [
      { kind: "p", text: "`GET /api/v1/public/search` needs no key. It is the same search as the Check page: typos, common names, brands and registration numbers work. `GET /api/v1/search` takes the same parameters with a key and counts against your plan." },
      {
        kind: "table",
        caption: "Search parameters",
        head: ["Parameter", "Required", "Meaning"],
        rows: [
          ["country", "Yes", "`NG` (NAFDAC Greenbook) or `GH` (Ghana FDA). One register at a time."],
          ["q", "Yes", "A name, brand, ingredient or registration number, 1 to 100 characters."],
          ["category", "No", "One of `drug`, `food`, `cosmetic`, `device`, `other`."],
        ],
      },
      { kind: "code", label: "Request", code: `curl "${EXAMPLE_ORIGIN}/api/v1/public/search?country=NG&q=paracetmol"` },
      { kind: "code", label: "Answer (shortened)", code: json(SEARCH_EXAMPLE) },
      { kind: "p", text: "Up to 20 results, best first. An empty `results` list means nothing in our copy of that register matched. It is not a verdict on the product." },
    ],
  },
  {
    id: "lookup",
    title: "Product lookup",
    blocks: [
      { kind: "p", text: "`GET /api/v1/products/{country}/{regNo}` looks up one registration number. It needs a key." },
      { kind: "code", label: "Request", code: `curl ${EXAMPLE_ORIGIN}/api/v1/products/NG/A4-1001 \\\n  -H "Authorization: Bearer YOUR_API_KEY"` },
      { kind: "code", label: "Answer (shortened)", code: json({ data: LOOKUP_EXAMPLE }) },
      { kind: "p", text: "`result` is `found` or `not_found`. A number we do not hold is a normal answer with status `200`, not an error, and it counts as one request. `message` says what the answer means; show it to your users as it is." },
    ],
  },
  {
    id: "fields",
    title: "Result fields",
    blocks: [
      { kind: "p", text: "Each product has these fields. Fields the register leaves empty are `null`. Text is copied as the register publishes it." },
      {
        kind: "table",
        caption: "Product fields",
        head: ["Field", "Meaning"],
        rows: [
          ["id", "Our id for the entry, made from the country and the registration number."],
          ["country", "`NG` or `GH`."],
          ["regNo", "The registration number, as the register prints it."],
          ["name", "The product name."],
          ["category", "`drug`, `food`, `cosmetic`, `device` or `other`."],
          ["synonym", "The common or generic name, when the register gives one."],
          ["ingredients", "Active ingredients, when the register gives them."],
          ["form, strength, roa", "Dosage form, strength and route of administration."],
          ["applicant", "The company that holds the registration."],
          ["approvedOn, expiresOn", "Dates as the register lists them."],
          ["status", "`active`, `expired`, `withdrawn` or `unknown`."],
          ["source, sourceUrl", "The register (`nafdac` or `ghana-fda`) and the page the entry was read from."],
          ["fetchedAt", "When we read the entry, in UTC."],
          ["tlsVerified", "Whether the source page was read over HTTPS. Ghana FDA serves its register over HTTP."],
          ["score, matchedOn", "Search only: how well the entry matched (0 to 100; an exact registration number scores 1000) and which field matched: `regNo`, `name`, `synonym`, `ingredients` or `alias`."],
        ],
      },
    ],
  },
  {
    id: "errors",
    title: "Errors",
    blocks: [
      { kind: "p", text: "Every error has the same shape. Show `message` to a person; branch on `code` in code. Quote `request_id` (also in the `x-request-id` header) when you contact us." },
      { kind: "code", label: "Error", code: json(ERROR_EXAMPLE) },
      {
        kind: "table",
        caption: "Error codes",
        head: ["Status", "Code", "When"],
        rows: [
          ["400", "validation", "A parameter is missing or not valid. The message says which."],
          ["401", "unauthorized", "No key, or the key is revoked or expired."],
          ["429", "rate_limited", "Over the per-minute limit or the monthly quota."],
          ["502, 503", "upstream, network", "A service we depend on failed. Try again later."],
          ["500", "unexpected", "Something went wrong on our side."],
        ],
      },
    ],
  },
  {
    id: "limits",
    title: "Limits",
    blocks: [
      {
        kind: "table",
        caption: "Limits by plan",
        head: ["Who", "Per minute", "Per month"],
        rows: [
          ["No key (per address)", fmt(ANONYMOUS_PER_MINUTE), "Not counted"],
          ...PLAN_PREVIEW.map((p) => [`${p.name} plan`, fmt(p.perMinute), fmt(p.perMonth)]),
        ],
      },
      { kind: "p", text: "Every answer carries `ratelimit-limit`, `ratelimit-remaining` and `ratelimit-reset` (seconds). Over a limit you get `429` with `Retry-After`: wait that many seconds, then try again." },
      { kind: "p", text: "The monthly count starts again on the first day of each month, UTC. A `not_found` lookup counts as one request. See Usage for your count." },
    ],
  },
  {
    id: "sources",
    title: "Where the data comes from",
    blocks: [
      { kind: "p", text: `${SOURCE_ERRORS_NOTE} Every entry links to its source page with the time we read it. Check anything important with the regulator.` },
      { kind: "list", items: ["Nigeria: NAFDAC Greenbook, greenbook.nafdac.gov.ng", "Ghana: Ghana FDA product register, verifypermit.fdaghana.gov.gh"] },
    ],
  },
];

/** Splits text on `backticks` into plain and code parts, so the page can draw inline code. */
export function inlineParts(text: string): { code: boolean; text: string }[] {
  return text
    .split(/`([^`]+)`/)
    .map((t, i) => ({ code: i % 2 === 1, text: t }))
    .filter((p) => p.text !== "");
}

export const docsMetadata = {
  title: "API docs | PharmaDB",
  description: "How to call the PharmaDB APIs: keys, search, product lookup, result fields, errors and limits.",
  alternates: { canonical: "/docs" },
};
