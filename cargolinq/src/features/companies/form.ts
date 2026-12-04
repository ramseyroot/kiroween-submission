// Reads the profile form into the raw profile that `companies.save` checks. It lives outside `actions.ts` because a
// Server Action file may export only async functions.

import type { RawProfile } from "./domain.ts";

const text = (value: FormDataEntryValue | null): string => (typeof value === "string" ? value : "");
const texts = (values: FormDataEntryValue[]): string[] => values.filter((v): v is string => typeof v === "string");

/** The least rows the form shows, and the most it reads. */
export const VEHICLE_ROWS = 3;
export const SERVICE_ROWS = 2;
export const MAX_VEHICLE_ROWS = 20;
export const MAX_SERVICE_ROWS = 10;

/** How many rows to show for a company that has `count` of them: one more than it has, between the two limits. */
export const rowsFor = (count: number, minimum: number, maximum: number): number => Math.min(Math.max(count + 1, minimum), maximum);

/** A row count sent by the form. A missing or bad value falls back, and one above the limit is cut to it. */
function countOf(value: FormDataEntryValue | null, fallback: number, maximum: number): number {
  if (typeof value !== "string" || !/^\d{1,6}$/.test(value)) return fallback;
  const n = Number(value);
  return n < 1 ? fallback : Math.min(n, maximum);
}

/** Reads the form into the raw profile. Rows that were left empty are skipped. */
export function rawProfileOf(formData: FormData): RawProfile {
  const vehicles: RawProfile["vehicles"] = [];
  const vehicleRows = countOf(formData.get("vehicleRows"), VEHICLE_ROWS, MAX_VEHICLE_ROWS);
  for (let i = 0; i < vehicleRows; i++) {
    const type = text(formData.get(`vehicleType${i}`));
    if (type === "") continue;
    vehicles.push({ type, capacityKg: text(formData.get(`vehicleCapacity${i}`)), volumeM3: text(formData.get(`vehicleVolume${i}`)), refrigerated: formData.get(`vehicleCold${i}`) !== null });
  }
  const services: RawProfile["services"] = [];
  const serviceRows = countOf(formData.get("serviceRows"), SERVICE_ROWS, MAX_SERVICE_ROWS);
  for (let i = 0; i < serviceRows; i++) {
    const cargoTypes = texts(formData.getAll(`serviceCargo${i}`));
    const regions = texts(formData.getAll(`serviceRegions${i}`));
    const priceRule = text(formData.get(`servicePrice${i}`));
    if (cargoTypes.length === 0 && regions.length === 0 && priceRule.trim() === "") continue;
    services.push({ cargoTypes, regions, priceRule });
  }
  return {
    name: text(formData.get("name")),
    phones: text(formData.get("phones")),
    email: text(formData.get("email")),
    address: text(formData.get("address")),
    city: text(formData.get("city")),
    region: text(formData.get("region")),
    vehicles,
    services,
  };
}

