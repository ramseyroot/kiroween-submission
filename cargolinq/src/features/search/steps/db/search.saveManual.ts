import { err, ok } from "../../../../lib/result.ts";
import { defineStep } from "../../../../lib/step.ts";
import { searchRecord } from "../../directory.ts";
import { ResultSchema } from "../../domain.ts";
import { FoundManualSchema } from "../../found.ts";

/**
 * Saves the search row of a signed-in shipper and hands the page on. A visitor has no account, so nothing is saved
 * for a visitor. The saved row holds the filters and no tokens.
 */
export const saveManualSearch = defineStep({
  name: "db.search.saveManual",
  class: "db",
  input: FoundManualSchema,
  output: ResultSchema,
  permissions: { reads: [], writes: ["searches"], storage: [] },
  errors: ["network", "unexpected"],
  uses: ["database", "ids"],
  run: async (input, ctx) => {
    if (input.accountId !== null) {
      const saved = await ctx.database.write("searches").create(searchRecord(ctx.ids.next(), input.accountId, "manual", input.filters, { inputTokens: 0, outputTokens: 0 }));
      if (!saved.ok) return err(saved.error);
    }
    return ok({ items: input.items, nextCursor: input.nextCursor, total: input.total, filters: input.filters, notice: input.notice });
  },
});
