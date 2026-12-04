// Helpers for tests: put a company, a vehicle or a service straight into the database.

import type { Ports } from "../../lib/step.ts";
import type { CargoType, Region, VehicleType } from "./domain.ts";

const pack = (values: readonly string[]): string => `,${values.join(",")},`;

export async function addCompany(
  ports: Ports,
  c: { id: string; name: string; status?: "verified" | "pending" | "no_account" | "suspended"; city?: string; region?: Region },
): Promise<void> {
  const created = await ports.database.write("companies").create({
    id: c.id,
    name: c.name,
    nameKey: c.name,
    status: c.status ?? "verified",
    phones: pack(["0244000001"]),
    city: c.city ?? "Accra",
    region: c.region ?? "Greater Accra",
    ...(c.status === "no_account" ? {} : { accountId: `acct-${c.id}` }),
  });
  if (!created.ok) throw new Error(`test company ${c.id}: ${created.error.message}`);
}

export async function addVehicle(ports: Ports, v: { id: string; companyId: string; type?: VehicleType; capacityKg?: number }): Promise<void> {
  const created = await ports.database.write("vehicles").create({ id: v.id, companyId: v.companyId, type: v.type ?? "truck", capacityKg: v.capacityKg ?? 5000, refrigerated: false });
  if (!created.ok) throw new Error(`test vehicle ${v.id}: ${created.error.message}`);
}

export async function addService(ports: Ports, s: { id: string; companyId: string; cargoTypes?: CargoType[]; regions?: Region[] }): Promise<void> {
  const created = await ports.database.write("services").create({
    id: s.id,
    companyId: s.companyId,
    cargoTypes: pack(s.cargoTypes ?? ["general"]),
    regions: pack(s.regions ?? ["Greater Accra"]),
    priceRule: "GHS 5 per km",
  });
  if (!created.ok) throw new Error(`test service ${s.id}: ${created.error.message}`);
}

/** A small directory: two verified companies with different cargo, vehicles and regions, one pending and one not on the platform. */
export async function addSampleDirectory(ports: Ports): Promise<void> {
  await addCompany(ports, { id: "c1", name: "Tyre Movers", region: "Ashanti", city: "Kumasi" });
  await addVehicle(ports, { id: "v1", companyId: "c1", type: "truck", capacityKg: 12000 });
  await addVehicle(ports, { id: "v2", companyId: "c1", type: "trailer", capacityKg: 28000 });
  await addService(ports, { id: "s1", companyId: "c1", cargoTypes: ["tyres", "general"], regions: ["Ashanti", "Bono"] });
  await addCompany(ports, { id: "c2", name: "Medi Route", region: "Greater Accra" });
  await addVehicle(ports, { id: "v3", companyId: "c2", type: "van", capacityKg: 1200 });
  await addService(ports, { id: "s2", companyId: "c2", cargoTypes: ["drugs"], regions: ["Greater Accra", "Central"] });
  await addCompany(ports, { id: "c3", name: "Green Pending", status: "pending", region: "Volta" });
  await addVehicle(ports, { id: "v4", companyId: "c3", type: "pickup", capacityKg: 900 });
  await addService(ports, { id: "s3", companyId: "c3", cargoTypes: ["food"], regions: ["Volta"] });
  await addCompany(ports, { id: "c4", name: "Cape Coast Carriers", status: "no_account", region: "Central" });
  await addCompany(ports, { id: "c5", name: "Gone Ltd", status: "suspended" });
}
