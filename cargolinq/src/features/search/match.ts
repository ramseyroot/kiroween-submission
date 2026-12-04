// Applies the filters to the directory, orders the result and cuts one page (search design 4). Plain functions: the
// steps call them. Order: verified companies first, then the others, each group by name, then by id.

import { MAX_PAGE_SIZE, PAGE_SIZE } from "./domain.ts";
import type { Card, CargoType, Directory, Filters, Page, VehicleType } from "./domain.ts";

type Company = Directory["companies"][number];

/** A company that is not on the platform has nothing on file, so it matches any filter except the name, and shows "details unknown". */
function matches(company: Company, filters: Filters, directory: Directory): boolean {
  if (company.status === "suspended") return false;
  // The name is on file for every company, so the test runs before the no_account shortcut.
  if (filters.name !== null && !company.name.toLowerCase().includes(filters.name.toLowerCase())) return false;
  if (company.status === "no_account") return true;
  const services = directory.services.filter((s) => s.companyId === company.id);
  const vehicles = directory.vehicles.filter((v) => v.companyId === company.id);
  if (filters.cargo !== null || filters.region !== null) {
    const fits = services.some((s) => (filters.cargo === null || s.cargoTypes.includes(filters.cargo)) && (filters.region === null || s.regions.includes(filters.region)));
    if (!fits) return false;
  }
  if (filters.vehicle !== null || filters.minKg !== null) {
    const fits = vehicles.some((v) => (filters.vehicle === null || v.type === filters.vehicle) && (filters.minKg === null || v.capacityKg >= filters.minKg));
    if (!fits) return false;
  }
  return true;
}

const rank = (c: Company): number => (c.status === "verified" ? 0 : 1);

const byRank = (a: Company, b: Company): number => {
  if (rank(a) !== rank(b)) return rank(a) - rank(b);
  const name = a.name.toLowerCase().localeCompare(b.name.toLowerCase());
  return name !== 0 ? name : a.id.localeCompare(b.id);
};

const unique = <T>(values: readonly T[]): T[] => [...new Set(values)];

const TAG = { verified: "Verified", pending: "Pending", no_account: "No account", suspended: "Pending" } as const;

function toCard(company: Company, directory: Directory): Card {
  const listed = company.status !== "no_account";
  const services = listed ? directory.services.filter((s) => s.companyId === company.id) : [];
  const vehicles = listed ? directory.vehicles.filter((v) => v.companyId === company.id) : [];
  const cargoTypes: CargoType[] = unique(services.flatMap((s) => s.cargoTypes));
  const vehicleTypes: VehicleType[] = unique(vehicles.map((v) => v.type));
  return {
    id: company.id,
    name: company.name,
    city: company.city,
    region: company.region,
    tag: TAG[company.status],
    cargoTypes,
    vehicleTypes,
    details: services.length > 0 || vehicles.length > 0 ? "known" : "unknown",
  };
}

export type PageProblem = "cursor" | "size";

/** One page of the companies that fit the filters. A bad cursor or page size is a problem, not a page. */
export function findCompanies(directory: Directory, filters: Filters, cursor: string | null, limit: number | null): { page: Page } | { problem: PageProblem } {
  const size = limit ?? PAGE_SIZE;
  if (!Number.isInteger(size) || size < 1 || size > MAX_PAGE_SIZE) return { problem: "size" };
  let start = 0;
  if (cursor !== null) {
    if (!/^\d{1,6}$/.test(cursor)) return { problem: "cursor" };
    start = Number(cursor);
  }
  const found = directory.companies.filter((c) => matches(c, filters, directory)).sort(byRank);
  if (start > found.length) return { problem: "cursor" };
  const slice = found.slice(start, start + size);
  const end = start + slice.length;
  return { page: { items: slice.map((c) => toCard(c, directory)), nextCursor: end < found.length ? String(end) : null, total: found.length } };
}
