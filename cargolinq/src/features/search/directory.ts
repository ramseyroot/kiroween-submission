// Reads the companies collections into the small directory that matching needs, and builds the row of a saved
// search. The collections belong to the companies feature. This feature reads them by name and imports nothing from it
// (rule R42). Plain functions: the steps call them.

import { err, ok } from "../../lib/result.ts";
import type { Result } from "../../lib/result.ts";
import type { DbReader, DbRecord, NewRecord } from "../../ports/database.ts";
import { DirectoryCompanySchema, DirectoryServiceSchema, DirectoryVehicleSchema } from "./domain.ts";
import type { Directory, Filters, TokenCounts } from "./domain.ts";

/** The most records read from a collection. Above this the search needs an indexed query. */
export const LOAD_CAP = 1000;

const text = (value: unknown): string => (typeof value === "string" ? value : "");
export const readList = (value: unknown): string[] => text(value).split(",").filter((part) => part !== "");

async function readAll(reader: DbReader): Promise<Result<DbRecord[]>> {
  const all: DbRecord[] = [];
  let cursor: string | undefined;
  while (all.length < LOAD_CAP) {
    const page = await reader.list({ ...(cursor ? { cursor } : {}), limit: Math.min(200, LOAD_CAP - all.length) });
    if (!page.ok) return err(page.error);
    all.push(...page.value.items);
    if (page.value.nextCursor === null) break;
    cursor = page.value.nextCursor;
  }
  return ok(all);
}

/** Reads the three collections. `read` is the step's narrowed `ctx.database.read`. */
export async function loadDirectory(read: (collection: "companies" | "vehicles" | "services") => DbReader): Promise<Result<Directory>> {
  const companies = await readAll(read("companies"));
  if (!companies.ok) return err(companies.error);
  const vehicles = await readAll(read("vehicles"));
  if (!vehicles.ok) return err(vehicles.error);
  const services = await readAll(read("services"));
  if (!services.ok) return err(services.error);
  return ok({
    companies: companies.value.map((r) => DirectoryCompanySchema.parse({ id: r.id, name: text(r.name), status: r.status, city: text(r.city), region: text(r.region) })),
    vehicles: vehicles.value.map((r) => DirectoryVehicleSchema.parse({ companyId: text(r.companyId), type: r.type, capacityKg: r.capacityKg })),
    services: services.value.map((r) => DirectoryServiceSchema.parse({ companyId: text(r.companyId), cargoTypes: readList(r.cargoTypes), regions: readList(r.regions) })),
  });
}

/** The row of a saved search. The typed text is never part of it. */
export function searchRecord(id: string, accountId: string, kind: "manual" | "ai", filters: Filters, tokens: TokenCounts): NewRecord {
  return { id, accountId, kind, filters: JSON.stringify(filters), inputTokens: tokens.inputTokens, outputTokens: tokens.outputTokens };
}
