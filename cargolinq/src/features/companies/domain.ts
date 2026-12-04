// The companies domain (companies spec, design 3). Schemas, collections and constants live here because a step file
// may export only steps (rule R09), and several steps share them.
//
// The database port stores plain values only. Lists (cargo types, regions, phones) are packed into one text value,
// for example ",tyres,food,", and read back by `readList`.

import { z } from "zod";
import type { CollectionDef, DbRecord } from "../../ports/database.ts";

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
export const STATUSES = ["verified", "pending", "no_account", "suspended"] as const;

export const CargoTypeSchema = z.enum(CARGO_TYPES);
export const VehicleTypeSchema = z.enum(VEHICLE_TYPES);
export const RegionSchema = z.enum(REGIONS);
export const StatusSchema = z.enum(STATUSES);
export type CargoType = z.infer<typeof CargoTypeSchema>;
export type VehicleType = z.infer<typeof VehicleTypeSchema>;
export type Region = z.infer<typeof RegionSchema>;
export type Status = z.infer<typeof StatusSchema>;

export const PAGE_SIZE = 20;
/** The most records one load reads from a collection. Above this the list needs an indexed query. */
export const LOAD_CAP = 1000;
export const PRICE_RULE_MAX = 300;

// ---------------------------------------------------------------------------
// Collections

export const COMPANIES: CollectionDef = {
  name: "companies",
  fields: {
    name: { type: "string" },
    // The port lowercases this field, so uniqueness ignores case while `name` keeps what was typed.
    nameKey: { type: "string", unique: true, normalize: "lower" },
    status: { type: "string", indexed: true },
    phones: { type: "string" },
    email: { type: "string", optional: true },
    address: { type: "string", optional: true },
    city: { type: "string" },
    region: { type: "string" },
    accountId: { type: "string", indexed: true, optional: true },
    sourceUrl: { type: "string", optional: true },
    sourceName: { type: "string", optional: true },
    fetchedAt: { type: "string", optional: true },
    source: { type: "string", optional: true },
  },
};

export const VEHICLES: CollectionDef = {
  name: "vehicles",
  fields: {
    companyId: { type: "string", indexed: true },
    type: { type: "string" },
    capacityKg: { type: "number" },
    volumeM3: { type: "number", optional: true },
    refrigerated: { type: "boolean" },
  },
};

export const SERVICES: CollectionDef = {
  name: "services",
  fields: {
    companyId: { type: "string", indexed: true },
    cargoTypes: { type: "string" },
    regions: { type: "string" },
    priceRule: { type: "string" },
  },
};

export const collections: CollectionDef[] = [COMPANIES, VEHICLES, SERVICES];

// ---------------------------------------------------------------------------
// Packed lists

/** `["tyres", "food"]` becomes `",tyres,food,"`. */
export const packList = (values: readonly string[]): string => `,${values.join(",")},`;

/** `",tyres,food,"` becomes `["tyres", "food"]`. An empty text gives an empty list. */
export const readList = (text: string): string[] => text.split(",").filter((part) => part !== "");

// ---------------------------------------------------------------------------
// Records as the steps use them

const orNull = <T extends z.ZodType>(schema: T) => schema.nullable();

export const CompanySchema = z.object({
  id: z.string(),
  name: z.string(),
  status: StatusSchema,
  phones: z.array(z.string()),
  email: orNull(z.string()),
  address: orNull(z.string()),
  city: z.string(),
  region: z.string(),
  accountId: orNull(z.string()),
  sourceUrl: orNull(z.string()),
  sourceName: orNull(z.string()),
  fetchedAt: orNull(z.string()),
  source: orNull(z.string()),
});
export type Company = z.infer<typeof CompanySchema>;

export const VehicleSchema = z.object({
  id: z.string(),
  companyId: z.string(),
  type: VehicleTypeSchema,
  capacityKg: z.number(),
  volumeM3: orNull(z.number()),
  refrigerated: z.boolean(),
});
export type Vehicle = z.infer<typeof VehicleSchema>;

export const ServiceSchema = z.object({
  id: z.string(),
  companyId: z.string(),
  cargoTypes: z.array(CargoTypeSchema),
  regions: z.array(RegionSchema),
  priceRule: z.string(),
});
export type Service = z.infer<typeof ServiceSchema>;

/** Everything one load reads. Steps pass it on whole, because a step's input schema drops fields it does not name. */
export const DirectorySchema = z.object({
  companies: z.array(CompanySchema),
  vehicles: z.array(VehicleSchema),
  services: z.array(ServiceSchema),
});
export type Directory = z.infer<typeof DirectorySchema>;

const text = (value: unknown): string => (typeof value === "string" ? value : "");
const textOrNull = (value: unknown): string | null => (typeof value === "string" ? value : null);
const numberOrNull = (value: unknown): number | null => (typeof value === "number" ? value : null);

export const readCompany = (r: DbRecord): Company =>
  CompanySchema.parse({
    id: r.id,
    name: text(r.name),
    status: r.status,
    phones: readList(text(r.phones)),
    email: textOrNull(r.email),
    address: textOrNull(r.address),
    city: text(r.city),
    region: text(r.region),
    accountId: textOrNull(r.accountId),
    sourceUrl: textOrNull(r.sourceUrl),
    sourceName: textOrNull(r.sourceName),
    fetchedAt: textOrNull(r.fetchedAt),
    source: textOrNull(r.source),
  });

export const readVehicle = (r: DbRecord): Vehicle =>
  VehicleSchema.parse({
    id: r.id,
    companyId: text(r.companyId),
    type: r.type,
    capacityKg: r.capacityKg,
    volumeM3: numberOrNull(r.volumeM3),
    refrigerated: r.refrigerated === true,
  });

export const readService = (r: DbRecord): Service =>
  ServiceSchema.parse({
    id: r.id,
    companyId: text(r.companyId),
    cargoTypes: readList(text(r.cargoTypes)),
    regions: readList(text(r.regions)),
    priceRule: text(r.priceRule),
  });

// ---------------------------------------------------------------------------
// What the list, the detail page and the form use

export const TAGS = { verified: "Verified", pending: "Pending", no_account: "No account", suspended: "Suspended" } as const;
export const TagSchema = z.enum(["Verified", "Pending", "No account", "Suspended"]);

export const CardSchema = z.object({
  id: z.string(),
  name: z.string(),
  city: z.string(),
  region: z.string(),
  tag: TagSchema,
  cargoTypes: z.array(CargoTypeSchema),
  vehicleTypes: z.array(VehicleTypeSchema),
  /** "unknown" for a company with no vehicles or services on file. */
  details: z.enum(["known", "unknown"]),
});
export type Card = z.infer<typeof CardSchema>;

export const CardPageSchema = z.object({
  items: z.array(CardSchema),
  nextCursor: z.string().nullable(),
  total: z.number().int().min(0),
});
export type CardPage = z.infer<typeof CardPageSchema>;

export const CompanyViewSchema = z.object({
  id: z.string(),
  name: z.string(),
  tag: TagSchema,
  phones: z.array(z.string()),
  email: z.string().nullable(),
  address: z.string().nullable(),
  city: z.string(),
  region: z.string(),
  vehicles: z.array(VehicleSchema.omit({ companyId: true })),
  services: z.array(ServiceSchema.omit({ companyId: true })),
  /** Only for a company that is not on the platform. */
  source: z.object({ url: z.string(), name: z.string(), fetchedAt: z.string() }).nullable(),
});
export type CompanyView = z.infer<typeof CompanyViewSchema>;

/** What a company types in its profile form, after checking. It has no `status`: a company cannot set its own. */
export const ProfileInputSchema = z.object({
  name: z.string().min(1).max(80),
  phones: z.array(z.string().min(1).max(30)).min(1).max(5),
  email: z.string().max(120).nullable(),
  address: z.string().max(200).nullable(),
  city: z.string().min(1).max(60),
  region: RegionSchema,
  vehicles: z
    .array(
      z.object({
        type: VehicleTypeSchema,
        capacityKg: z.number().positive().max(1_000_000),
        volumeM3: z.number().positive().max(10_000).nullable(),
        refrigerated: z.boolean(),
      }),
    )
    .max(20),
  services: z
    .array(
      z.object({
        cargoTypes: z.array(CargoTypeSchema).min(1),
        regions: z.array(RegionSchema).min(1),
        priceRule: z.string().max(PRICE_RULE_MAX),
      }),
    )
    .max(10),
});
export type ProfileInput = z.infer<typeof ProfileInputSchema>;

// ---------------------------------------------------------------------------
// The list request, and what the list steps pass on

/** `cursor` is the start position of the page as text, and `limit` is the page size. Both may be left out (null). */
export const ListRequestSchema = z.object({ cursor: z.string().nullable(), limit: z.number().nullable() });
export type ListRequest = z.infer<typeof ListRequestSchema>;

/** The whole directory plus the request, so the next step still has the cursor and the size. */
export const LoadedListSchema = DirectorySchema.extend(ListRequestSchema.shape);
export type LoadedList = z.infer<typeof LoadedListSchema>;

export const MAX_PAGE_SIZE = 50;

/** What the profile form hands over before checking: everything is still text. */
export const RawProfileSchema = z.object({
  name: z.string(),
  phones: z.string(),
  email: z.string(),
  address: z.string(),
  city: z.string(),
  region: z.string(),
  vehicles: z.array(z.object({ type: z.string(), capacityKg: z.string(), volumeM3: z.string(), refrigerated: z.boolean() })),
  services: z.array(z.object({ cargoTypes: z.array(z.string()), regions: z.array(z.string()), priceRule: z.string() })),
});
export type RawProfile = z.infer<typeof RawProfileSchema>;

export const SaveRequestSchema = z.object({ accountId: z.string().min(1), raw: RawProfileSchema });
export const CheckedSaveSchema = z.object({ accountId: z.string().min(1), profile: ProfileInputSchema });
export type CheckedSave = z.infer<typeof CheckedSaveSchema>;
