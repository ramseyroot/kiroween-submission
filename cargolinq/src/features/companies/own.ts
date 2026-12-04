// What `companies.mine` reads and returns (companies-mine spec, design 3). Schemas and helpers live here because a step
// file may export only steps (rule R09), and several steps share them. `domain.ts` is not edited.

import { z } from "zod";
import { CompanySchema, RawProfileSchema, ServiceSchema, TagSchema, VehicleSchema } from "./domain.ts";
import type { Company, RawProfile, Service, Vehicle } from "./domain.ts";

/** The form with nothing in it: what a company sees before its first save. */
export const EMPTY_VALUES: RawProfile = { name: "", phones: "", email: "", address: "", city: "", region: "", vehicles: [], services: [] };

/** After `findOwn`: the company of the signed-in account, or none. */
export const OwnCompanySchema = z.object({ company: CompanySchema.nullable() });

/** After `loadOwnDetails`: the company with its vehicles and services. With no company both lists are empty. */
export const OwnDetailsSchema = z.object({ company: CompanySchema.nullable(), vehicles: z.array(VehicleSchema), services: z.array(ServiceSchema) });

/**
 * What the profile page shows. `values` has the same text shape the form sends to `companies.save`, so it can be put
 * back into the form as it is. It never holds the account id, the source fields or the source marker.
 */
export const OwnViewSchema = z.object({
  exists: z.boolean(),
  /** False for a company that `companies.save` refuses to change: suspended, or not on the platform. */
  editable: z.boolean(),
  tag: TagSchema.nullable(),
  values: RawProfileSchema,
});
export type OwnView = z.infer<typeof OwnViewSchema>;

/** The form values of a stored company: phones as one text, numbers as text, and a missing text as an empty one. */
export function formValuesOf(company: Company, vehicles: readonly Vehicle[], services: readonly Service[]): RawProfile {
  return {
    name: company.name,
    phones: company.phones.join(", "),
    email: company.email ?? "",
    address: company.address ?? "",
    city: company.city,
    region: company.region,
    vehicles: vehicles.map((v) => ({ type: v.type, capacityKg: String(v.capacityKg), volumeM3: v.volumeM3 === null ? "" : String(v.volumeM3), refrigerated: v.refrigerated })),
    services: services.map((s) => ({ cargoTypes: [...s.cargoTypes], regions: [...s.regions], priceRule: s.priceRule })),
  };
}
