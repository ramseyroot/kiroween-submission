import { err, ok } from "../../../../lib/result.ts";
import { defineStep } from "../../../../lib/step.ts";
import { MarkCheckedSchema } from "../../domain.ts";

/**
 * Records that the recheck looked a stored Ghana product up (requirement 2.3): `checked_at` is set, and
 * `missing_since` is set when the register no longer returns it, or cleared when it does. Never a delete.
 */
export const markGhanaProductChecked = defineStep({
  name: "db.ghana.markChecked",
  class: "db",
  input: MarkCheckedSchema,
  output: MarkCheckedSchema,
  permissions: { reads: ["ghana_products"], writes: ["ghana_products"], storage: [] },
  errors: ["network", "not_found", "unexpected"],
  uses: ["database"],
  run: async (input, ctx) => {
    const existing = await ctx.database.read("ghana_products").get(input.id);
    if (!existing.ok) return err(existing.error);
    if (existing.value === null) return ok(input);
    const since = input.missing ? (typeof existing.value.missing_since === "string" ? existing.value.missing_since : input.date) : null;
    const saved = await ctx.database.write("ghana_products").update(input.id, { checked_at: input.date, missing_since: since });
    if (!saved.ok) return err(saved.error);
    return ok(input);
  },
});
