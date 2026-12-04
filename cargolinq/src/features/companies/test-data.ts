// Helpers for tests: put a company, a vehicle or a service straight into the database.

import type { Ports } from "../../lib/step.ts";
import { packList } from "./domain.ts";
import type { CargoType, Region, Status, VehicleType } from "./domain.ts";

export async function addCompany(
  ports: Ports,
  c: { id: string; name: string; status?: Status; accountId?: string | null; city?: string; region?: Region; source?: string },
): Promise<void> {
  const created = await ports.database.write("companies").create({
    id: c.id,
    name: c.name,
    nameKey: c.name,
    status: c.status ?? "verified",
    phones: packList(["0244000001"]),
    city: c.city ?? "Accra",
    region: c.region ?? "Greater Accra",
    accountId: c.accountId === undefined ? `acct-${c.id}` : c.accountId,
    ...(c.status === "no_account" ? { sourceUrl: "https://example.org/list", sourceName: "Example directory", fetchedAt: "2026-12-01T00:00:00.000Z" } : {}),
    ...(c.source ? { source: c.source } : {}),
  });
  if (!created.ok) throw new Error(`test company ${c.id}: ${created.error.message}`);
}

export async function addVehicle(ports: Ports, v: { id: string; companyId: string; type?: VehicleType; capacityKg?: number }): Promise<void> {
  const created = await ports.database.write("vehicles").create({ id: v.id, companyId: v.companyId, type: v.type ?? "truck", capacityKg: v.capacityKg ?? 5000, refrigerated: false });
  if (!created.ok) throw new Error(`test vehicle ${v.id}: ${created.error.message}`);
}

export async function addService(ports: Ports, s: { id: string; companyId: string; cargoTypes?: CargoType[]; regions?: Region[]; priceRule?: string }): Promise<void> {
  const created = await ports.database.write("services").create({
    id: s.id,
    companyId: s.companyId,
    cargoTypes: packList(s.cargoTypes ?? ["general"]),
    regions: packList(s.regions ?? ["Greater Accra"]),
    priceRule: s.priceRule ?? "GHS 5 per km",
  });
  if (!created.ok) throw new Error(`test service ${s.id}: ${created.error.message}`);
}
