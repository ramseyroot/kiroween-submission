// The products domain: records, schemas, text helpers and the fixed answer wording.
// Schemas live here because a step file may export only steps (rule R09), and several steps share them.
// The text helpers (cleanText, trigramsOf, editDistance) are plain functions that the steps call.

import { createHash } from "node:crypto";
import { z } from "zod";
import type { CollectionDef, DbRecord } from "../../ports/database.ts";

// ---------------------------------------------------------------------------
// Fixed values

export const COUNTRIES = ["NG", "GH"] as const;
export const CountrySchema = z.enum(COUNTRIES);
export type Country = z.infer<typeof CountrySchema>;

export const CATEGORIES = ["food", "drug", "cosmetic", "device", "other"] as const;
export const CategorySchema = z.enum(CATEGORIES);

export const STATUSES = ["active", "expired", "withdrawn", "unknown"] as const;
export const StatusSchema = z.enum(STATUSES);

export const SOURCES = ["nafdac", "ghana-fda"] as const;
export const SourceSchema = z.enum(SOURCES);

export const MATCHED_ON = ["regNo", "name", "synonym", "ingredients", "alias"] as const;
export const MatchedOnSchema = z.enum(MATCHED_ON);

/** What a search returns at most (requirement 3.1). */
export const MAX_RESULTS = 20;
/** The most records read from one token or one scan (design section 6). */
export const MAX_CANDIDATES = 200;
/** A query longer than this is a validation error (requirement 3.7). */
export const MAX_QUERY_LENGTH = 100;

/**
 * The fixed answer wording. It never says a product is safe or fake: our copy can be out of date, so a miss proves
 * nothing (`docs/plan/03-domain.md`, rule 6).
 */
export const FOUND_MESSAGE = "Found in the register copy we hold. Check the source link for the current entry.";
export const NOT_FOUND_MESSAGE =
  "Not found in our copy of the register. This does not tell you whether the product is genuine. Check with NAFDAC or Ghana FDA.";

// ---------------------------------------------------------------------------
// Collections (flat records: text, number, true/false, null)

export const PRODUCTS: CollectionDef = {
  name: "products",
  fields: {
    country: { type: "string", indexed: true },
    regNo: { type: "string" },
    regKey: { type: "string", indexed: true },
    name: { type: "string" },
    category: { type: "string", indexed: true },
    synonym: { type: "string", optional: true },
    categoryId: { type: "string", optional: true },
    ingredients: { type: "string", optional: true },
    form: { type: "string", optional: true },
    strength: { type: "string", optional: true },
    roa: { type: "string", optional: true },
    applicant: { type: "string", optional: true },
    approvedOn: { type: "string", optional: true },
    expiresOn: { type: "string", optional: true },
    status: { type: "string" },
    source: { type: "string" },
    sourceUrl: { type: "string" },
    fetchedAt: { type: "string" },
    tlsVerified: { type: "boolean" },
    hash: { type: "string" },
    raw: { type: "string" },
    searchText: { type: "string" },
  },
};

export const PRODUCT_TOKENS: CollectionDef = {
  name: "product_tokens",
  fields: {
    productId: { type: "string", indexed: true },
    token: { type: "string", indexed: true },
  },
};

export const ALIASES: CollectionDef = {
  name: "aliases",
  fields: {
    term: { type: "string", indexed: true },
    sameAs: { type: "string" },
  },
};

// ---------------------------------------------------------------------------
// The NAFDAC Greenbook copy (spec nafdac-scrape). Field names and types are Greenbook's own. Two changes are forced
// by the database port: the column `NAFDAC` is stored as `nafdac`, and a source `id` is the record id.
// Our own fields (`hash`, `fetched_at`, `checked_at`, `missing_since`) are snake case like the source.

const str = (optional = true) => ({ type: "string" as const, optional });
const num = (optional = true) => ({ type: "number" as const, optional });
const SOURCE_TIMES = { created_at: str(), updated_at: str(), deleted_at: str() };

export const NAFDAC_PRODUCTS: CollectionDef = {
  name: "nafdac_products",
  fields: {
    product_id: num(false),
    product_name: str(false),
    nafdac: { type: "string", indexed: true },
    strength: str(),
    form_id: str(),
    route_id: num(),
    ingredient_id: num(),
    applicant_id: num(),
    manufacturer_id: num(),
    product_category_id: num(),
    marketing_category_id: num(),
    country_id: num(),
    approval_date: str(),
    expiry_date: str(),
    status: str(),
    product_description: str(),
    pack_size: str(),
    composition: str(),
    atc: str(),
    biosimilar: num(),
    smpc: str(),
    ...SOURCE_TIMES,
    hash: str(false),
    fetched_at: str(false),
    checked_at: str(),
    missing_since: str(),
  },
};

export const NAFDAC_INGREDIENTS: CollectionDef = {
  name: "nafdac_ingredients",
  fields: { ingredient_id: num(false), ingredient_name: str(false), synonym: str(), ...SOURCE_TIMES },
};
const named = (name: string): CollectionDef => ({ name, fields: { name: str(false), ...SOURCE_TIMES } });
export const NAFDAC_FORMS = named("nafdac_forms");
export const NAFDAC_ROUTES = named("nafdac_routes");
export const NAFDAC_CATEGORIES = named("nafdac_categories");
export const NAFDAC_APPLICANTS: CollectionDef = { name: "nafdac_applicants", fields: { name: str(false), address: str(), ...SOURCE_TIMES } };

export const SCRAPE_STATE: CollectionDef = { name: "scrape_state", fields: { job: str(false), value: str(false) } };
export const SCRAPE_RUNS: CollectionDef = {
  name: "scrape_runs",
  fields: { source: { type: "string", indexed: true }, day: { type: "string", indexed: true }, startedAt: str(false), endedAt: str(false), writes: num(false), summary: str(false), error: str() },
};

export const collections: CollectionDef[] = [
  PRODUCTS,
  PRODUCT_TOKENS,
  ALIASES,
  NAFDAC_PRODUCTS,
  NAFDAC_INGREDIENTS,
  NAFDAC_FORMS,
  NAFDAC_ROUTES,
  NAFDAC_CATEGORIES,
  NAFDAC_APPLICANTS,
  SCRAPE_STATE,
  SCRAPE_RUNS,
];

/** The Greenbook fields of a product row that are stored, top level (requirement 1.3). `NAFDAC` becomes `nafdac`. */
export const GREENBOOK_PRODUCT_FIELDS = [
  "product_id", "product_name", "NAFDAC", "strength", "form_id", "route_id", "ingredient_id", "applicant_id", "manufacturer_id",
  "product_category_id", "marketing_category_id", "country_id", "approval_date", "expiry_date", "status", "product_description",
  "pack_size", "composition", "atc", "biosimilar", "smpc", "created_at", "updated_at", "deleted_at",
] as const;
/** The linked objects inside a row, and the collection each goes to. */
export const GREENBOOK_LINKED = {
  ingredient: { collection: "nafdac_ingredients", idField: "ingredient_id", fields: ["ingredient_id", "ingredient_name", "synonym", "created_at", "updated_at", "deleted_at"] },
  form: { collection: "nafdac_forms", idField: "id", fields: ["id", "name", "created_at", "updated_at", "deleted_at"] },
  route: { collection: "nafdac_routes", idField: "id", fields: ["id", "name", "created_at", "updated_at", "deleted_at"] },
  applicant: { collection: "nafdac_applicants", idField: "id", fields: ["id", "name", "address", "created_at", "updated_at", "deleted_at"] },
  product_category: { collection: "nafdac_categories", idField: "id", fields: ["id", "name", "created_at", "updated_at", "deleted_at"] },
} as const;
/** Sent by Greenbook but not stored (requirement 1.5): the row number on screen, and copies of the linked tables. */
export const GREENBOOK_SKIPPED = ["DT_RowIndex", "category_name", "ingredient_name", "synonym", "form_name", "applicant_name", "route_name"] as const;

// ---------------------------------------------------------------------------
// Text helpers

/** Lower case, no accents, letters and digits only, single spaces. */
export function cleanText(text: string): string {
  return text
    .normalize("NFD")
    .replace(/\p{M}+/gu, "")
    .toLowerCase()
    .replace(/[^\p{L}\p{N}]+/gu, " ")
    .trim();
}

/** Registration number reduced to letters and digits, lower case: `A4-1234` and `a4 1234` give `a41234`. */
export const regKeyOf = (regNo: string): string => cleanText(regNo).replace(/ /g, "");

/** The product id: country in lower case, a dash, the reg key. It makes country + regNo unique. */
export const productId = (country: Country, regKey: string): string => `${country.toLowerCase()}-${regKey}`;

/** Every 3-letter piece of every word of 3 letters or more, without repeats, sorted. */
export function trigramsOf(clean: string): string[] {
  const out = new Set<string>();
  for (const word of clean.split(" ")) {
    for (let i = 0; i + 3 <= word.length; i++) out.add(word.slice(i, i + 3));
  }
  return [...out].sort();
}

export const wordsOf = (clean: string): string[] => (clean === "" ? [] : clean.split(" "));

/** Number of single-letter changes (insert, delete, change) between two words. */
export function editDistance(a: string, b: string): number {
  if (a === b) return 0;
  let prev = Array.from({ length: b.length + 1 }, (_, i) => i);
  for (let i = 1; i <= a.length; i++) {
    const row = [i];
    for (let j = 1; j <= b.length; j++) {
      const cost = a[i - 1] === b[j - 1] ? 0 : 1;
      row[j] = Math.min((prev[j] ?? 0) + 1, (row[j - 1] ?? 0) + 1, (prev[j - 1] ?? 0) + cost);
    }
    prev = row;
  }
  return prev[b.length] ?? 0;
}

/** Mistakes allowed for a word: 2 for words of 6 letters or more, 1 for shorter ones (requirement 3.3). */
export const allowedEdits = (word: string): number => (word.length >= 6 ? 2 : 1);

export const sha256 = (text: string): string => createHash("sha256").update(text).digest("hex");

// ---------------------------------------------------------------------------
// Schemas

const optionalText = z.string().nullish();

/** A product as a scraper or the seed hands it over. `source`, `sourceUrl` and `fetchedAt` are required (requirement 1.3). */
export const ProductInputSchema = z.object({
  country: CountrySchema,
  regNo: z.string().trim().min(1),
  name: z.string().trim().min(1),
  category: CategorySchema,
  synonym: optionalText,
  categoryId: optionalText,
  ingredients: optionalText,
  form: optionalText,
  strength: optionalText,
  roa: optionalText,
  applicant: optionalText,
  approvedOn: optionalText,
  expiresOn: optionalText,
  status: StatusSchema,
  source: SourceSchema,
  sourceUrl: z.string().trim().min(1),
  fetchedAt: z.string().trim().min(1),
  tlsVerified: z.boolean(),
  /** The whole source row as JSON text, every column as read. */
  raw: z.string().default("{}"),
});
export type ProductInput = z.infer<typeof ProductInputSchema>;

const text = z.string().nullable();

/** The view an API caller gets. */
export const ProductViewSchema = z.object({
  id: z.string(),
  country: CountrySchema,
  regNo: z.string(),
  name: z.string(),
  category: CategorySchema,
  synonym: text,
  categoryId: text,
  ingredients: text,
  form: text,
  strength: text,
  roa: text,
  applicant: text,
  approvedOn: text,
  expiresOn: text,
  status: StatusSchema,
  source: SourceSchema,
  sourceUrl: z.string(),
  fetchedAt: z.string(),
  tlsVerified: z.boolean(),
});
export type ProductView = z.infer<typeof ProductViewSchema>;

/** A checked product, ready to store: ids, hash, the search text and its 3-letter pieces are set. */
export const CheckedProductSchema = ProductViewSchema.extend({
  regKey: z.string(),
  hash: z.string(),
  raw: z.string(),
  searchText: z.string(),
  tokens: z.array(z.string()),
});
export type CheckedProduct = z.infer<typeof CheckedProductSchema>;

export const LookupRequestSchema = z.object({ country: z.string(), regNo: z.string() });
export const CheckedLookupSchema = z.object({ country: CountrySchema, id: z.string() });

export const LookupResultSchema = z.object({
  result: z.enum(["found", "not_found"]),
  product: ProductViewSchema.optional(),
  message: z.string(),
});
export type LookupResult = z.infer<typeof LookupResultSchema>;

export const SearchRequestSchema = z.object({
  q: z.string(),
  country: z.string().nullish(),
  category: z.string().nullish(),
});

/** A checked query: `words` and `searchText` are cleaned, `trigrams` are the 3-letter pieces of the words. */
export const CheckedSearchSchema = z.object({
  q: z.string(),
  words: z.array(z.string()),
  searchText: z.string(),
  regKey: z.string(),
  country: CountrySchema.nullable(),
  category: CategorySchema.nullable(),
  trigrams: z.array(z.string()),
});
export type CheckedSearch = z.infer<typeof CheckedSearchSchema>;

/** The query with alias words added. `aliasWords` are only the added ones. `trigrams` cover both. */
export const ExpandedSearchSchema = CheckedSearchSchema.extend({ aliasWords: z.array(z.string()) });
export type ExpandedSearch = z.infer<typeof ExpandedSearchSchema>;

export const CandidatesSchema = z.object({
  words: z.array(z.string()),
  aliasWords: z.array(z.string()),
  /** Ids of products whose reg key equals the query (requirement 3.5). */
  exactIds: z.array(z.string()),
  candidates: z.array(ProductViewSchema),
});
export type Candidates = z.infer<typeof CandidatesSchema>;

export const SearchHitSchema = ProductViewSchema.extend({ score: z.number(), matchedOn: MatchedOnSchema });
export const SearchResultSchema = z.object({ results: z.array(SearchHitSchema) });
export type SearchResult = z.infer<typeof SearchResultSchema>;

// ---------------------------------------------------------------------------
// Records

const orNull = (v: unknown): string | null => (typeof v === "string" ? v : null);

/** A stored record as the API shows it. */
export function toView(r: DbRecord): ProductView {
  return ProductViewSchema.parse({
    id: r.id,
    country: r.country,
    regNo: r.regNo,
    name: r.name,
    category: r.category,
    synonym: orNull(r.synonym),
    categoryId: orNull(r.categoryId),
    ingredients: orNull(r.ingredients),
    form: orNull(r.form),
    strength: orNull(r.strength),
    roa: orNull(r.roa),
    applicant: orNull(r.applicant),
    approvedOn: orNull(r.approvedOn),
    expiresOn: orNull(r.expiresOn),
    status: r.status,
    source: r.source,
    sourceUrl: r.sourceUrl,
    fetchedAt: r.fetchedAt,
    tlsVerified: r.tlsVerified,
  });
}

// ---------------------------------------------------------------------------
// Schemas of the NAFDAC scrape steps

const ScalarSchema = z.union([z.string(), z.number(), z.boolean(), z.null()]);
/** A flat record ready for a collection: `id` plus scalar fields. */
export const FlatRecordSchema = z.object({ id: z.string().min(1) }).catchall(ScalarSchema);
export type FlatRecord = z.infer<typeof FlatRecordSchema>;

export const GREENBOOK_HOST = "greenbook.nafdac.gov.ng";
export const GREENBOOK_ORDERS = ["product_id", "updated_at"] as const;

/** One page request to Greenbook. `search` is a registration number for the recheck (requirement 2.3 b). */
export const FetchPageSchema = z.object({
  order: z.enum(GREENBOOK_ORDERS),
  dir: z.enum(["asc", "desc"]),
  start: z.number().int().min(0),
  length: z.number().int().min(1).max(500),
  search: z.string().max(60).default(""),
});
export type FetchPage = z.infer<typeof FetchPageSchema>;

/** What Greenbook returned for one page: the total and the rows as sent. */
export const GreenbookPageSchema = z.object({
  total: z.number().int().min(0),
  rows: z.array(z.record(z.string(), z.unknown())),
});

/** The rows of one page split into the six copy tables, plus the names of fields Greenbook sent that we do not know. */
export const SplitRowsSchema = z.object({
  total: z.number().int().min(0),
  products: z.array(FlatRecordSchema),
  ingredients: z.array(FlatRecordSchema),
  forms: z.array(FlatRecordSchema),
  routes: z.array(FlatRecordSchema),
  categories: z.array(FlatRecordSchema),
  applicants: z.array(FlatRecordSchema),
  unknownFields: z.array(z.string()),
  /** Rows with no product_id or no NAFDAC number. They cannot be stored and are counted. */
  skipped: z.number().int().min(0),
});
export type SplitRows = z.infer<typeof SplitRowsSchema>;

/** What `db.nafdac.store` did: the products whose content changed (for the index), and the counts. */
export const StoredSchema = z.object({
  changed: z.array(ProductInputSchema),
  unchanged: z.number().int().min(0),
  writes: z.number().int().min(0),
  lowestId: z.number().nullable(),
  highestId: z.number().nullable(),
  newestUpdatedAt: z.string().nullable(),
  oldestUpdatedAt: z.string().nullable(),
  /** The record ids of the products on the page. */
  ids: z.array(z.string()),
  known: z.number().int().min(0),
  unknownFields: z.array(z.string()),
  total: z.number().int().min(0),
  rows: z.number().int().min(0),
});
export type Stored = z.infer<typeof StoredSchema>;

export const StateKeySchema = z.object({ job: z.string().min(1).max(60) });
export const StateSchema = z.object({ job: z.string().min(1).max(60), value: z.string().nullable() });

export const ListExpiredSchema = z.object({ today: z.string().regex(/^\d{4}-\d{2}-\d{2}$/), limit: z.number().int().min(1).max(500) });
export const ExpiredListSchema = z.object({ items: z.array(z.object({ id: z.string(), nafdac: z.string() })) });

export const MarkCheckedSchema = z.object({ id: z.string().min(1), date: z.string().min(1), missing: z.boolean() });

export const RunLogSchema = z.object({
  id: z.string().min(1),
  source: z.enum(["nafdac"]),
  day: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
  startedAt: z.string(),
  endedAt: z.string(),
  writes: z.number().int().min(0),
  summary: z.string(),
  error: z.string().nullable(),
});
export const DayWritesSchema = z.object({ source: z.enum(["nafdac"]), day: z.string().regex(/^\d{4}-\d{2}-\d{2}$/) });
export const DayWritesResultSchema = DayWritesSchema.extend({ writes: z.number().int().min(0) });

/** Greenbook's category name to ours. The name itself is kept in `nafdac_categories`. */
export function categoryOfGreenbook(name: string | null | undefined): z.infer<typeof CategorySchema> {
  const n = (name ?? "").toLowerCase();
  if (/drug|vaccine|biolog/.test(n)) return "drug";
  if (/food|water|beverage/.test(n)) return "food";
  if (/cosmetic/.test(n)) return "cosmetic";
  if (/device/.test(n)) return "device";
  return "other";
}

/** Greenbook's status text to ours. The text itself is kept in `nafdac_products.status`. "Ongoing Renewal" is unknown. */
export function statusOfGreenbook(text: string | null | undefined): z.infer<typeof StatusSchema> {
  const t = (text ?? "").toLowerCase().trim();
  if (t === "active") return "active";
  if (/expir/.test(t)) return "expired";
  if (/withdraw|suspend|cancel|revok/.test(t)) return "withdrawn";
  return "unknown";
}

/** The record id of a Greenbook product, zero-padded so the copy lists in product order. `product_id` keeps the number. */
export const nafdacRecordId = (productId: number): string => String(productId).padStart(8, "0");

/** Greenbook marks some names with # and *. The index shows the name without them; the copy keeps them. */
export const cleanGreenbookName = (name: string): string =>
  name.replace(/[#*]+/g, "").replace(/&#0?39;/g, "'").replace(/&amp;/g, "&").trim();
