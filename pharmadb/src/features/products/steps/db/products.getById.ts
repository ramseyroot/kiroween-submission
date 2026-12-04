import { err, ok } from "../../../../lib/result.ts";
import { defineStep } from "../../../../lib/step.ts";
import { CheckedLookupSchema, FOUND_MESSAGE, LookupResultSchema, NOT_FOUND_MESSAGE, toView } from "../../domain.ts";

/** Reads one product. A number we do not hold is a normal answer (`not_found`), not an error. */
export const getProductById = defineStep({
  name: "db.products.getById",
  class: "db",
  input: CheckedLookupSchema,
  output: LookupResultSchema,
  permissions: { reads: ["products"], writes: [], storage: [] },
  errors: ["network", "unexpected"],
  uses: ["database"],
  run: async (input, ctx) => {
    const found = await ctx.database.read("products").get(input.id);
    if (!found.ok) return err(found.error);
    if (found.value === null) return ok({ result: "not_found" as const, message: NOT_FOUND_MESSAGE });
    return ok({ result: "found" as const, product: toView(found.value), message: FOUND_MESSAGE });
  },
});
