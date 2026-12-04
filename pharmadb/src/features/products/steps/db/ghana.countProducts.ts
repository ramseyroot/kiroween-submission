import { err, ok } from "../../../../lib/result.ts";
import { defineStep } from "../../../../lib/step.ts";
import { GhanaCountResultSchema, GhanaCountSchema } from "../../ghana-domain.ts";

/**
 * How many different products the Ghana copy holds. The fill is done only when this equals the register's total
 * (design section 5). The port has no count, so it reads the copy 200 at a time.
 */
export const countGhanaProducts = defineStep({
  name: "db.ghana.countProducts",
  class: "db",
  input: GhanaCountSchema,
  output: GhanaCountResultSchema,
  permissions: { reads: ["ghana_products"], writes: [], storage: [] },
  errors: ["network", "unexpected"],
  uses: ["database"],
  run: async (_input, ctx) => {
    let distinct = 0;
    let cursor: string | undefined;
    do {
      const page = await ctx.database.read("ghana_products").list({ limit: 200, ...(cursor === undefined ? {} : { cursor }) });
      if (!page.ok) return err(page.error);
      distinct += page.value.items.length;
      cursor = page.value.nextCursor ?? undefined;
    } while (cursor !== undefined);
    return ok({ distinct });
  },
});
