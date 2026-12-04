// Demo data for the companies feature (companies requirement 5): 12 Ghana companies, 8 verified and 4 that are not
// on the platform. Every row is marked `source: seed`. Ids are fixed, so running the seed twice adds nothing.

import { err, makeError } from "../../lib/result.ts";
import type { Result } from "../../lib/result.ts";
import type { Ports } from "../../lib/step.ts";
import type { BatchOp } from "../../ports/database.ts";
import { packList } from "./domain.ts";
import type { CargoType, Region, VehicleType } from "./domain.ts";

type SeedVehicle = { type: VehicleType; capacityKg: number; volumeM3?: number; refrigerated?: boolean };
type SeedService = { cargoTypes: CargoType[]; regions: Region[]; priceRule: string };
type SeedCompany = {
  id: string;
  name: string;
  city: string;
  region: Region;
  phones: string[];
  email?: string;
  vehicles: SeedVehicle[];
  services: SeedService[];
};

export const SEED_FETCHED_AT = "2026-12-01T00:00:00.000Z";
export const SEED_SOURCE_NAME = "Example Ghana Directory";

export const VERIFIED: readonly SeedCompany[] = [
  {
    id: "seed-c01", name: "Accra Swift Haulage", city: "Accra", region: "Greater Accra", phones: ["0302000101"], email: "dispatch@accraswift.example",
    vehicles: [{ type: "truck", capacityKg: 10000, volumeM3: 45 }, { type: "van", capacityKg: 1500, volumeM3: 9 }],
    services: [{ cargoTypes: ["general", "food"], regions: ["Greater Accra", "Eastern", "Central"], priceRule: "From GHS 350 per trip within Accra. GHS 6 per km beyond 40 km." }],
  },
  {
    id: "seed-c02", name: "Kumasi Tyre Movers", city: "Kumasi", region: "Ashanti", phones: ["0322000102", "0244000102"],
    vehicles: [{ type: "truck", capacityKg: 12000, volumeM3: 55 }, { type: "trailer", capacityKg: 28000, volumeM3: 80 }],
    services: [{ cargoTypes: ["tyres", "general"], regions: ["Ashanti", "Bono", "Ahafo"], priceRule: "GHS 8 per km for a full truck. Tyre loads are priced per 100 tyres." }],
  },
  {
    id: "seed-c03", name: "Tamale Northern Freight", city: "Tamale", region: "Northern", phones: ["0372000103"],
    vehicles: [{ type: "truck", capacityKg: 15000, volumeM3: 60 }],
    services: [{ cargoTypes: ["food", "general"], regions: ["Northern", "Savannah", "Upper East"], priceRule: "GHS 7 per km. Grain is priced per 50 kg bag." }],
  },
  {
    id: "seed-c04", name: "MediRoute Ghana", city: "Tema", region: "Greater Accra", phones: ["0303000104"], email: "orders@mediroute.example",
    vehicles: [{ type: "van", capacityKg: 1200, volumeM3: 8, refrigerated: true }],
    services: [{ cargoTypes: ["drugs"], regions: ["Greater Accra", "Central", "Eastern"], priceRule: "Flat GHS 180 per delivery within Greater Accra. Cold chain included." }],
  },
  {
    id: "seed-c05", name: "Takoradi Coastal Cargo", city: "Takoradi", region: "Western", phones: ["0312000105"],
    vehicles: [{ type: "truck", capacityKg: 14000, volumeM3: 58 }, { type: "trailer", capacityKg: 30000, volumeM3: 85 }],
    services: [{ cargoTypes: ["general", "tyres"], regions: ["Western", "Western North", "Central"], priceRule: "GHS 9 per km. Port pickups quoted per container." }],
  },
  {
    id: "seed-c06", name: "Ho Volta Express", city: "Ho", region: "Volta", phones: ["0362000106"],
    vehicles: [{ type: "pickup", capacityKg: 1000, volumeM3: 3 }, { type: "van", capacityKg: 1800, volumeM3: 10 }],
    services: [{ cargoTypes: ["food", "general"], regions: ["Volta", "Oti", "Eastern"], priceRule: "GHS 4 per km. Market-day runs at a fixed price." }],
  },
  {
    id: "seed-c07", name: "Cold Chain Kumasi", city: "Kumasi", region: "Ashanti", phones: ["0322000107"], email: "cold@coldchainkumasi.example",
    vehicles: [{ type: "truck", capacityKg: 9000, volumeM3: 42, refrigerated: true }, { type: "van", capacityKg: 1400, volumeM3: 9, refrigerated: true }],
    services: [{ cargoTypes: ["food", "drugs"], regions: ["Ashanti", "Eastern", "Bono East"], priceRule: "GHS 11 per km for refrigerated trucks. Vans from GHS 250 per trip." }],
  },
  {
    id: "seed-c08", name: "Bolga Bike Couriers", city: "Bolgatanga", region: "Upper East", phones: ["0382000108"],
    vehicles: [{ type: "motorbike", capacityKg: 80, volumeM3: 0.4 }],
    services: [{ cargoTypes: ["drugs", "general"], regions: ["Upper East", "Upper West", "North East"], priceRule: "GHS 2 per km. Small parcels only." }],
  },
];

export const NOT_ON_PLATFORM: readonly { id: string; name: string; city: string; region: Region; phones: string[]; slug: string }[] = [
  { id: "seed-c09", name: "Cape Coast Carriers", city: "Cape Coast", region: "Central", phones: ["0332000109"], slug: "cape-coast-carriers" },
  { id: "seed-c10", name: "Sunyani Trucking", city: "Sunyani", region: "Bono", phones: ["0352000110"], slug: "sunyani-trucking" },
  { id: "seed-c11", name: "Wa Delivery Services", city: "Wa", region: "Upper West", phones: ["0392000111"], slug: "wa-delivery-services" },
  { id: "seed-c12", name: "Koforidua Movers", city: "Koforidua", region: "Eastern", phones: ["0342000112"], slug: "koforidua-movers" },
];

/**
 * Adds the demo companies that are missing, in one batch. Refuses to run in prod. Safe to run twice: a company whose
 * id already exists is skipped, together with its vehicles and services.
 */
export async function seedCompanies(ports: Ports): Promise<Result<void>> {
  if (ports.env === "prod") {
    return err(makeError("forbidden", "seed.companies", "", "the demo companies are never added in prod"));
  }
  const companies = ports.database.read("companies");
  const ops: BatchOp[] = [];

  for (const [index, c] of VERIFIED.entries()) {
    const existing = await companies.get(c.id);
    if (!existing.ok) return err(existing.error);
    if (existing.value !== null) continue;
    ops.push({
      op: "create",
      collection: "companies",
      record: { id: c.id, name: c.name, nameKey: c.name, status: "verified", phones: packList(c.phones), email: c.email ?? null, city: c.city, region: c.region, accountId: `seed-account-${index + 1}`, source: "seed" },
    });
    c.vehicles.forEach((v, i) =>
      ops.push({ op: "create", collection: "vehicles", record: { id: `${c.id}-v${i + 1}`, companyId: c.id, type: v.type, capacityKg: v.capacityKg, volumeM3: v.volumeM3 ?? null, refrigerated: v.refrigerated ?? false } }),
    );
    c.services.forEach((s, i) =>
      ops.push({ op: "create", collection: "services", record: { id: `${c.id}-s${i + 1}`, companyId: c.id, cargoTypes: packList(s.cargoTypes), regions: packList(s.regions), priceRule: s.priceRule } }),
    );
  }

  for (const c of NOT_ON_PLATFORM) {
    const existing = await companies.get(c.id);
    if (!existing.ok) return err(existing.error);
    if (existing.value !== null) continue;
    ops.push({
      op: "create",
      collection: "companies",
      record: {
        id: c.id, name: c.name, nameKey: c.name, status: "no_account", phones: packList(c.phones), city: c.city, region: c.region,
        sourceUrl: `https://example.org/ghana-directory/${c.slug}`, sourceName: SEED_SOURCE_NAME, fetchedAt: SEED_FETCHED_AT, source: "seed",
      },
    });
  }

  return ports.database.batch(ops);
}
