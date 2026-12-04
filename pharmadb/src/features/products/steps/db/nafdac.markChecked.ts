import { err, ok } from "../../../../lib/result.ts";
import { defineStep } from "../../../../lib/step.ts";
import { MarkCheckedSchema } from "../../domain.ts";

/**
 * Records that the recheck looked a stored product up (requirement 2.3 b): `checked_at` is set, and `missing_since`
 * is set when Greenbook no longer returns the number, or cleared when it does. The product is never deleted.
 */
export const markProductChecked = defineStep({
  name: "db.nafdac.markChecked",
  class: "db",
  input: MarkCheckedSchema,
  output: MarkCheckedSchema,
  permissions: { reads: ["nafdac_products"], writes: ["nafdac_products"], storage: [] },
  errors: ["network", "not_found", "unexpected"],
  uses: ["database"],
  run: async (input, ctx) => {
    const existing = await ctx.database.read("nafdac_products").get(input.id);
    if (!existing.ok) return err(existing.error);
    if (existing.value === null) return ok(input);
    const since = input.missing ? (typeof existing.value.missing_since === "string" ? existing.value.missing_since : input.date) : null;
    const saved = await ctx.database.write("nafdac_products").update(input.id, { checked_at: input.date, missing_since: since });
    if (!saved.ok) return err(saved.error);
    return ok(input);
  },
});
