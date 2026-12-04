// The search domain (search spec, design 3). Schemas, collections and constants live here because a step file may
// export only steps (rule R09), and several steps share them.
//
// A feature may not import another feature (rule R42), so the constants below repeat the ones in the companies
// feature. `tests/e2e/search.test.ts` checks that they stay equal.

import { z } from "zod";
import type { CollectionDef } from "../../ports/database.ts";

export const CARGO_TYPES = ["drugs", "food", "tyres", "general"] as const;
export const VEHICLE_TYPES = ["motorbike", "van", "pickup", "truck", "trailer"] as const;
export const REGIONS = [
  "Ahafo",
  "Ashanti",
  "Bono",
  "Bono East",
  "Central",
  "Eastern",
  "Greater Accra",
  "North East",
  "Northern",
  "Oti",
  "Savannah",
  "Upper East",
  "Upper West",
  "Volta",
  "Western",
  "Western North",
] as const;

export const CargoTypeSchema = z.enum(CARGO_TYPES);
export const VehicleTypeSchema = z.enum(VEHICLE_TYPES);
export const RegionSchema = z.enum(REGIONS);
export type CargoType = z.infer<typeof CargoTypeSchema>;
export type VehicleType = z.infer<typeof VehicleTypeSchema>;
export type Region = z.infer<typeof RegionSchema>;

// ---------------------------------------------------------------------------
// Limits

export const PAGE_SIZE = 20;
export const MAX_PAGE_SIZE = 50;
export const MAX_TEXT = 300;
/** The longest company name filter. */
export const MAX_NAME = 100;
export const MAX_OUTPUT_TOKENS = 200;
export const MODEL_TIMEOUT_MS = 8000;
/** AI searches one account may make in 24 hours. */
export const AI_DAILY_CAP = 20;
export const DAY_MS = 24 * 60 * 60 * 1000;

export const NOTICE_AI_OFF = "AI is off, use the filters";
export const NOTICE_CAP = "Daily AI limit reached";

// ---------------------------------------------------------------------------
// Filters

/** `null` means "any". */
export const FiltersSchema = z.object({
  /** Part of a company name, trimmed and not empty. */
  name: z.string().min(1).max(MAX_NAME).nullable(),
  cargo: CargoTypeSchema.nullable(),
  vehicle: VehicleTypeSchema.nullable(),
  minKg: z.number().int().positive().max(1_000_000).nullable(),
  region: RegionSchema.nullable(),
});
export type Filters = z.infer<typeof FiltersSchema>;

export const NO_FILTERS: Filters = { name: null, cargo: null, vehicle: null, minKg: null, region: null };

/** What the query string or the form hands over, before checking. */
export const RawQuerySchema = z.object({
  name: z.string().nullable(),
  cargo: z.string().nullable(),
  vehicle: z.string().nullable(),
  minKg: z.string().nullable(),
  region: z.string().nullable(),
  cursor: z.string().nullable(),
  limit: z.number().nullable(),
});
export type RawQuery = z.infer<typeof RawQuerySchema>;

/** The request after checking. `accountId` is null for a visitor. */
export const CheckedQuerySchema = z.object({
  accountId: z.string().nullable(),
  filters: FiltersSchema,
  cursor: z.string().nullable(),
  limit: z.number().nullable(),
});
export type CheckedQuery = z.infer<typeof CheckedQuerySchema>;

// ---------------------------------------------------------------------------
// The directory this feature reads. Only what matching needs.

export const DirectoryCompanySchema = z.object({
  id: z.string(),
  name: z.string(),
  status: z.enum(["verified", "pending", "no_account", "suspended"]),
  city: z.string(),
  region: z.string(),
});
export const DirectoryVehicleSchema = z.object({ companyId: z.string(), type: VehicleTypeSchema, capacityKg: z.number() });
export const DirectoryServiceSchema = z.object({ companyId: z.string(), cargoTypes: z.array(CargoTypeSchema), regions: z.array(RegionSchema) });
export const DirectorySchema = z.object({
  companies: z.array(DirectoryCompanySchema),
  vehicles: z.array(DirectoryVehicleSchema),
  services: z.array(DirectoryServiceSchema),
});
export type Directory = z.infer<typeof DirectorySchema>;

// ---------------------------------------------------------------------------
// Results

export const TagSchema = z.enum(["Verified", "Pending", "No account"]);

export const CardSchema = z.object({
  id: z.string(),
  name: z.string(),
  city: z.string(),
  region: z.string(),
  tag: TagSchema,
  cargoTypes: z.array(CargoTypeSchema),
  vehicleTypes: z.array(VehicleTypeSchema),
  details: z.enum(["known", "unknown"]),
});
export type Card = z.infer<typeof CardSchema>;

export const PageSchema = z.object({ items: z.array(CardSchema), nextCursor: z.string().nullable(), total: z.number().int().min(0) });
export type Page = z.infer<typeof PageSchema>;

/** What both strips return: a page, the filters that were used, and a notice for the shipper, if any. */
export const ResultSchema = PageSchema.extend({ filters: FiltersSchema, notice: z.string().nullable() });
export type SearchResult = z.infer<typeof ResultSchema>;

// ---------------------------------------------------------------------------
// Saved searches

/** The typed text is never stored. `filters` holds the filters, as JSON text. */
export const SEARCHES: CollectionDef = {
  name: "searches",
  fields: {
    accountId: { type: "string", indexed: true },
    kind: { type: "string", indexed: true },
    filters: { type: "string" },
    inputTokens: { type: "number" },
    outputTokens: { type: "number" },
  },
};
export const collections: CollectionDef[] = [SEARCHES];

export const Tokens = z.object({ inputTokens: z.number().int().min(0), outputTokens: z.number().int().min(0) });
export type TokenCounts = z.infer<typeof Tokens>;
