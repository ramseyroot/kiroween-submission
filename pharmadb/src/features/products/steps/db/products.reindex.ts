import { err, ok } from "../../../../lib/result.ts";
import { defineStep } from "../../../../lib/step.ts";
import type { BatchOp } from "../../../../ports/database.ts";
import { CheckedProductSchema, ProductViewSchema } from "../../domain.ts";

/**
 * Makes the stored 3-letter pieces of one product equal to `tokens`: removes the old ones that are gone and adds
 * the new ones, in one atomic batch, so a product is never half indexed. Returns the product as the API shows it.
 */
export const reindexProduct = defineStep({
  name: "db.products.reindex",
  class: "db",
  input: CheckedProductSchema,
  output: ProductViewSchema,
  permissions: { reads: ["product_tokens"], writes: ["product_tokens"], storage: [] },
  errors: ["network", "unexpected"],
  uses: ["database"],
  run: async (input, ctx) => {
    const old = await ctx.database.read("product_tokens").findBy("productId", input.id);
    if (!old.ok) return err(old.error);
    const wanted = new Set(input.tokens.map((t) => `${input.id}:${t}`));
    const have = new Set(old.value.map((r) => r.id));
    const ops: BatchOp[] = [];
    for (const r of old.value) {
      if (!wanted.has(r.id)) ops.push({ op: "delete", collection: "product_tokens", id: r.id });
    }
    for (const t of input.tokens) {
      const id = `${input.id}:${t}`;
      if (!have.has(id)) ops.push({ op: "create", collection: "product_tokens", record: { id, productId: input.id, token: t } });
    }
    if (ops.length > 0) {
      const done = await ctx.database.batch(ops);
      if (!done.ok) return err(done.error);
    }
    return ok(input);
  },
});
