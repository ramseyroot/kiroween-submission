import { err, ok } from "../../../../lib/result.ts";
import { defineStep } from "../../../../lib/step.ts";
import { AiInputSchema, CountedSchema } from "../../carriers.ts";
import { AI_DAILY_CAP, DAY_MS } from "../../domain.ts";

/**
 * Counts the AI searches this account made in the last 24 hours, from its saved searches, and says whether the cap
 * of 20 is reached. The typed text is passed on untouched. It is never logged.
 */
export const countSearchesToday = defineStep({
  name: "db.search.countToday",
  class: "db",
  input: AiInputSchema,
  output: CountedSchema,
  permissions: { reads: ["searches"], writes: [], storage: [] },
  errors: ["network", "unexpected"],
  // The typed text is never logged (requirement 3.5).
  sensitive: true,
  uses: ["database", "clock"],
  run: async (input, ctx) => {
    const rows = await ctx.database.read("searches").findBy("accountId", input.accountId);
    if (!rows.ok) return err(rows.error);
    const since = Date.parse(ctx.clock.now()) - DAY_MS;
    const used = rows.value.filter((row) => row.kind === "ai" && Date.parse(row.createdAt) > since).length;
    return ok({ ...input, capped: used >= AI_DAILY_CAP });
  },
});
