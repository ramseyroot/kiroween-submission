// The Ghana FDA register copy (spec ghana-scrape). Field names and types are the register's own.
// Kept apart from `domain.ts`: Ghana FDA and NAFDAC never share a table. The row `id` of this register is the
// client's id (it equals `client_id`), so it is not stored as a field. Our own fields (`hash`, `fetched_at`,
// `checked_at`, `missing_since`, `tls_verified`) are snake case like the source.

import { z } from "zod";
import type { CollectionDef } from "../../ports/database.ts";
import { CategorySchema, FlatRecordSchema, ProductInputSchema, StatusSchema } from "./domain.ts";

const str = (optional = true) => ({ type: "string" as const, optional });
const num = (optional = true) => ({ type: "number" as const, optional });

export const GHANA_HOST = "verifypermit.fdaghana.gov.gh";
export const GHANA_URL = `https://${GHANA_HOST}/publicsearch`;

/** The product fields of a row that are stored in `ghana_products`, in the register's order. `product_uuid` is the record id. */
export const GHANA_PRODUCT_FIELDS = [
  "product_uuid", "product_id", "client_id", "dpt_id", "product_category", "product_sub_category", "registration_number",
  "application_reference_number", "product_name", "generic_name", "strength", "classification", "active_ingredient",
  "dosage_form_indication", "representative_company_local_agent_applicant", "manufacturer", "registration_date", "expiry_date",
  "registration_reference", "comments", "registration_type", "status", "country_origin", "region", "applicant", "variation",
  "created_at", "updated_at", "registerd_importers", "cert_number", "hrb_type",
] as const;

/** The client fields of a row, stored in `ghana_clients`. `client_id` is the record id. */
export const GHANA_CLIENT_FIELDS = [
  "client_id", "client_ref_uuid", "client_ref_number", "client_name", "postal_address", "sim_contact", "telephone_number", "email",
  "dep_bg", "tin", "post_addr_town_city", "post_addr_reg_state", "post_addr_postcode", "post_addr_distr_county", "post_addr_country",
  "bus_addr", "bus_addr_town_city", "bus_addr_reg_state", "bus_addr_postcode", "bus_addr_distr_county", "bus_addr_country",
  "landmark", "ghpost_gps_loc_addr", "google_loc_addr",
] as const;

/** Fields of a row that are known and not stored: the client's id again, the row number on screen, and a button's HTML. */
export const GHANA_SKIPPED = ["id", "DT_RowIndex", "action"] as const;

export const GHANA_PRODUCTS: CollectionDef = {
  name: "ghana_products",
  fields: {
    product_id: { type: "string", indexed: true },
    client_id: { type: "number", indexed: true },
    dpt_id: num(),
    product_category: str(),
    product_sub_category: str(),
    registration_number: { type: "string", indexed: true },
    application_reference_number: str(),
    product_name: str(false),
    generic_name: str(),
    strength: str(),
    classification: str(),
    active_ingredient: str(),
    dosage_form_indication: str(),
    representative_company_local_agent_applicant: str(),
    manufacturer: str(),
    registration_date: str(),
    expiry_date: str(),
    registration_reference: str(),
    comments: str(),
    registration_type: str(),
    status: str(),
    country_origin: str(),
    region: str(),
    applicant: str(),
    variation: str(),
    created_at: str(),
    updated_at: str(),
    registerd_importers: str(),
    cert_number: str(),
    hrb_type: str(),
    hash: str(false),
    fetched_at: str(false),
    checked_at: str(),
    missing_since: str(),
    tls_verified: { type: "boolean", optional: false },
  },
};

export const GHANA_CLIENTS: CollectionDef = {
  name: "ghana_clients",
  fields: {
    client_ref_uuid: str(),
    client_ref_number: str(),
    client_name: str(false),
    postal_address: str(),
    sim_contact: str(),
    telephone_number: str(),
    email: str(),
    dep_bg: str(),
    tin: str(),
    post_addr_town_city: str(),
    post_addr_reg_state: str(),
    post_addr_postcode: str(),
    post_addr_distr_county: str(),
    post_addr_country: str(),
    bus_addr: str(),
    bus_addr_town_city: str(),
    bus_addr_reg_state: str(),
    bus_addr_postcode: str(),
    bus_addr_distr_county: str(),
    bus_addr_country: str(),
    landmark: str(),
    ghpost_gps_loc_addr: str(),
    google_loc_addr: str(),
  },
};

export const GHANA_COLLECTIONS: CollectionDef[] = [GHANA_PRODUCTS, GHANA_CLIENTS];

// ---------------------------------------------------------------------------
// Schemas of the Ghana scrape steps

/** The sorts the scraper uses. `registration_number` pages the fill (not repeatable, see design 5); `expiry_date` is the cheap check. */
export const GHANA_ORDERS = ["registration_number", "expiry_date"] as const;

/** One page request. `regNo` is a registration number for the recheck (a column search). `search` is a word for the letter search. */
export const GhanaFetchPageSchema = z.object({
  order: z.enum(GHANA_ORDERS),
  dir: z.enum(["asc", "desc"]),
  start: z.number().int().min(0),
  length: z.number().int().min(1).max(500),
  search: z.string().max(60).default(""),
  regNo: z.string().max(80).default(""),
});
export type GhanaFetchPage = z.infer<typeof GhanaFetchPageSchema>;

export const GhanaPageSchema = z.object({
  /** `recordsTotal`: every product in the register. */
  total: z.number().int().min(0),
  /** `recordsFiltered`: the products that match the search or the number asked for. */
  filtered: z.number().int().min(0),
  rows: z.array(z.record(z.string(), z.unknown())),
});

export const GhanaSplitSchema = z.object({
  total: z.number().int().min(0),
  filtered: z.number().int().min(0),
  products: z.array(FlatRecordSchema),
  clients: z.array(FlatRecordSchema),
  unknownFields: z.array(z.string()),
  /** Rows with no `product_uuid` or no registration number. They cannot be stored and are counted. */
  skipped: z.number().int().min(0),
  /** Rows whose `id` differs from `client_id`. Reported by the run. */
  idMismatch: z.array(z.string()),
});
export type GhanaSplit = z.infer<typeof GhanaSplitSchema>;

export const GhanaStoredSchema = z.object({
  changed: z.array(ProductInputSchema),
  unchanged: z.number().int().min(0),
  writes: z.number().int().min(0),
  ids: z.array(z.string()),
  known: z.number().int().min(0),
  unknownFields: z.array(z.string()),
  idMismatch: z.array(z.string()),
  total: z.number().int().min(0),
  filtered: z.number().int().min(0),
  rows: z.number().int().min(0),
});
export type GhanaStored = z.infer<typeof GhanaStoredSchema>;

export const GhanaCountSchema = z.object({}).strict();
export const GhanaCountResultSchema = z.object({ distinct: z.number().int().min(0) });

export const GhanaListExpiredSchema = z.object({ today: z.string().regex(/^\d{4}-\d{2}-\d{2}$/), limit: z.number().int().min(1).max(500) });
export const GhanaExpiredListSchema = z.object({ items: z.array(z.object({ id: z.string(), regNo: z.string() })) });

export const GhanaRunLogSchema = z.object({
  id: z.string().min(1),
  source: z.literal("ghana-fda"),
  day: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
  startedAt: z.string(),
  endedAt: z.string(),
  writes: z.number().int().min(0),
  summary: z.string(),
  error: z.string().nullable(),
});
export const GhanaDayWritesSchema = z.object({ source: z.literal("ghana-fda"), day: z.string().regex(/^\d{4}-\d{2}-\d{2}$/) });
export const GhanaDayWritesResultSchema = GhanaDayWritesSchema.extend({ writes: z.number().int().min(0) });

// ---------------------------------------------------------------------------
// Mappings (requirements 4.4, 4.5)

/** The register's status text to ours. "Valid" and "<n> months to expiry" are active. The text itself stays in the copy. */
export function statusOfGhana(text: string | null | undefined): z.infer<typeof StatusSchema> {
  const t = (text ?? "").toLowerCase().trim();
  if (t === "valid" || /^\d+\s+(months?|weeks?|days?)\s+to\s+expiry$/.test(t)) return "active";
  if (/withdraw|suspend|cancel|revok/.test(t)) return "withdrawn";
  if (/expir/.test(t)) return "expired";
  return "unknown";
}

/** The register's category text to ours. The text itself stays in the copy. */
export function categoryOfGhana(text: string | null | undefined): z.infer<typeof CategorySchema> {
  const t = (text ?? "").toLowerCase();
  if (/drug|medicine|vaccine|biolog/.test(t)) return "drug";
  if (/food|water|beverage/.test(t)) return "food";
  if (/cosmetic/.test(t)) return "cosmetic";
  if (/device/.test(t)) return "device";
  return "other";
}

/** A date as `YYYY-MM-DD` when it is a real calendar date, else null. `22027-10-01` is not one. */
export function realDate(text: string | null | undefined): string | null {
  const m = /^(\d{4})-(\d{2})-(\d{2})/.exec((text ?? "").trim());
  if (m === null) return null;
  const [y, mo, d] = [Number(m[1]), Number(m[2]), Number(m[3])];
  const date = new Date(Date.UTC(y, mo - 1, d));
  return date.getUTCFullYear() === y && date.getUTCMonth() === mo - 1 && date.getUTCDate() === d ? `${m[1]}-${m[2]}-${m[3]}` : null;
}
