import { err, makeError } from "../../../../lib/result.ts";
import { defineStep } from "../../../../lib/step.ts";
import { RunInputSchema } from "../../carriers.ts";
import { CARGO_TYPES, CheckedQuerySchema, MAX_NAME, REGIONS, VEHICLE_TYPES } from "../../domain.ts";

const empty = (value: string | null): boolean => value === null || value.trim() === "";

function refuse(stripId: string, field: string, label: string) {
  return err(makeError("validation", "pure.search.parseFilters", stripId, `filter ${field} is not valid`, { audience: "user", userMessage: `Please check the ${label} filter.` }));
}

const oneOf = <T extends string>(allowed: readonly T[], value: string | null): T | null | "bad" => {
  if (empty(value)) return null;
  const v = value!.trim();
  return (allowed as readonly string[]).includes(v) ? (v as T) : "bad";
};

/**
 * Checks the query values into filters. An empty value means "any". A value outside the allowed lists is refused, and
 * the error names the filter and never repeats what was typed.
 */
export const parseSearchFilters = defineStep({
  name: "pure.search.parseFilters",
  class: "pure",
  input: RunInputSchema,
  output: CheckedQuerySchema,
  permissions: { reads: [], writes: [], storage: [] },
  errors: ["validation"],
  run: (input, ctx) => {
    const name = empty(input.name) ? null : input.name!.trim();
    if (name !== null && name.length > MAX_NAME) return refuse(ctx.stripId, "name", "company name");
    const cargo = oneOf(CARGO_TYPES, input.cargo);
    if (cargo === "bad") return refuse(ctx.stripId, "cargo", "cargo type");
    const vehicle = oneOf(VEHICLE_TYPES, input.vehicle);
    if (vehicle === "bad") return refuse(ctx.stripId, "vehicle", "vehicle");
    const region = oneOf(REGIONS, input.region);
    if (region === "bad") return refuse(ctx.stripId, "region", "region");
    let minKg: number | null = null;
    if (!empty(input.minKg)) {
      const text = input.minKg!.trim();
      if (!/^\d{1,7}$/.test(text) || Number(text) < 1 || Number(text) > 1_000_000) return refuse(ctx.stripId, "minKg", "capacity");
      minKg = Number(text);
    }
    return { accountId: input.accountId, filters: { name, cargo, vehicle, minKg, region }, cursor: empty(input.cursor) ? null : input.cursor, limit: input.limit };
  },
});
