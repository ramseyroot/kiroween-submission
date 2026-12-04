import { err, ok } from "../../../../lib/result.ts";
import { defineStep } from "../../../../lib/step.ts";
import { searchRecord } from "../../directory.ts";
import { ResultSchema } from "../../domain.ts";
import { FoundAssistedSchema } from "../../found.ts";

/**
 * Saves the search row of an AI search with the token counts of the model call, and hands the page on. The typed text
 * is never part of the row: only the filters the model chose are saved. A search that did not reach the model still
 * counts as a row, with zero tokens, so the daily cap counts every AI search.
 */
export const saveAssistedSearch = defineStep({
  name: "db.search.saveAssisted",
  class: "db",
  input: FoundAssistedSchema,
  output: ResultSchema,
  permissions: { reads: [], writes: ["searches"], storage: [] },
  errors: ["network", "unexpected"],
  uses: ["database", "ids"],
  run: async (input, ctx) => {
    const tokens = { inputTokens: input.inputTokens, outputTokens: input.outputTokens };
    const saved = await ctx.database.write("searches").create(searchRecord(ctx.ids.next(), input.accountId, "ai", input.filters, tokens));
    if (!saved.ok) return err(saved.error);
    return ok({ items: input.items, nextCursor: input.nextCursor, total: input.total, filters: input.filters, notice: input.notice });
  },
});
