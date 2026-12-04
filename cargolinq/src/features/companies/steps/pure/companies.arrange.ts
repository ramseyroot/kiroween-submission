import { err, makeError } from "../../../../lib/result.ts";
import { defineStep } from "../../../../lib/step.ts";
import { CardPageSchema, LoadedListSchema, MAX_PAGE_SIZE, PAGE_SIZE, TAGS } from "../../domain.ts";
import type { Card, CargoType, Company, Service, Vehicle, VehicleType } from "../../domain.ts";

const BAD_PAGE = "That page link is not valid.";

function badPage(stripId: string, message: string) {
  return err(makeError("validation", "pure.companies.arrange", stripId, message, { audience: "user", userMessage: BAD_PAGE }));
}

const unique = <T>(values: readonly T[]): T[] => [...new Set(values)];

function toCard(company: Company, vehicles: readonly Vehicle[], services: readonly Service[]): Card {
  const own = company.status === "no_account" ? { vehicles: [], services: [] } : { vehicles: vehicles.filter((v) => v.companyId === company.id), services: services.filter((s) => s.companyId === company.id) };
  const known = own.vehicles.length > 0 || own.services.length > 0;
  const cargoTypes: CargoType[] = unique(own.services.flatMap((s) => s.cargoTypes));
  const vehicleTypes: VehicleType[] = unique(own.vehicles.map((v) => v.type));
  return {
    id: company.id,
    name: company.name,
    city: company.city,
    region: company.region,
    tag: TAGS[company.status],
    cargoTypes,
    vehicleTypes,
    details: known ? "known" : "unknown",
  };
}

/** Verified companies come first. Each group is sorted by name, ignoring case, then by id so the order never changes. */
const byRank = (a: Company, b: Company): number => {
  const rank = (c: Company): number => (c.status === "verified" ? 0 : 1);
  if (rank(a) !== rank(b)) return rank(a) - rank(b);
  const name = a.name.toLowerCase().localeCompare(b.name.toLowerCase());
  return name !== 0 ? name : a.id.localeCompare(b.id);
};

/**
 * Drops suspended companies, sorts, cuts one page and builds the cards. The cursor is the start position of the
 * page as text. A bad cursor or a bad page size is a validation error the user can see.
 */
export const arrangeCompanies = defineStep({
  name: "pure.companies.arrange",
  class: "pure",
  input: LoadedListSchema,
  output: CardPageSchema,
  permissions: { reads: [], writes: [], storage: [] },
  errors: ["validation"],
  run: (input, ctx) => {
    const limit = input.limit ?? PAGE_SIZE;
    if (!Number.isInteger(limit) || limit < 1 || limit > MAX_PAGE_SIZE) return badPage(ctx.stripId, `page size ${limit} is not between 1 and ${MAX_PAGE_SIZE}`);
    let start = 0;
    if (input.cursor !== null) {
      if (!/^\d{1,6}$/.test(input.cursor)) return badPage(ctx.stripId, "cursor is not a position");
      start = Number(input.cursor);
    }
    const shown = input.companies.filter((c) => c.status !== "suspended").sort(byRank);
    if (start > shown.length) return badPage(ctx.stripId, `cursor ${start} is past the end`);
    const page = shown.slice(start, start + limit);
    const end = start + page.length;
    return {
      items: page.map((c) => toCard(c, input.vehicles, input.services)),
      nextCursor: end < shown.length ? String(end) : null,
      total: shown.length,
    };
  },
});
