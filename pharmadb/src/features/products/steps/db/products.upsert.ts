import { err, ok } from "../../../../lib/result.ts";
import { defineStep } from "../../../../lib/step.ts";
import { CheckedProductSchema } from "../../domain.ts";

/**
 * Creates the product, or updates it when its id (country + reg key) is already stored, so the same number never
 * makes a second record (requirement 1.4). `tokens` are not a product field: `db.products.reindex` stores them.
 */
export const upsertProduct = defineStep({
  name: "db.products.upsert",
  class: "db",
  input: CheckedProductSchema,
  output: CheckedProductSchema,
  permissions: { reads: ["products"], writes: ["products"], storage: [] },
  errors: ["network", "unexpected"],
  uses: ["database"],
  run: async (input, ctx) => {
    const { id, tokens: _tokens, ...fields } = input;
    const existing = await ctx.database.read("products").get(id);
    if (!existing.ok) return err(existing.error);
    const saved =
      existing.value === null
        ? await ctx.database.write("products").create({ id, ...fields })
        : await ctx.database.write("products").update(id, fields);
    if (!saved.ok) return err(saved.error);
    return ok(input);
  },
});
