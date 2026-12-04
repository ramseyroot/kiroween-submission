import { z } from "zod";
import { requireSignedIn } from "../../../../lib/authz.ts";
import { err, ok } from "../../../../lib/result.ts";
import { defineStep } from "../../../../lib/step.ts";
import { MonthRowsSchema, PrincipalSchema } from "../../domain.ts";

/**
 * The caller's counter rows for a chosen month (`YYYY-MM`, already checked). Distinct from db.usage.listMonth,
 * which reads the clock's month and serves the API quota; giving that step a month input would widen it.
 */
export const listMonthOfUsage = defineStep({
  name: "db.usage.listMonthOf",
  class: "db",
  input: z.object({ principal: PrincipalSchema, month: z.string() }),
  output: MonthRowsSchema,
  permissions: { reads: ["usage_counters"], writes: [], storage: [] },
  errors: ["unauthorized", "network", "unexpected"],
  uses: ["database"],
  run: async (input, ctx) => {
    const who = requireSignedIn(input.principal, { step: "db.usage.listMonthOf", stripId: ctx.stripId });
    if (!who.ok) return who;
    const found = await ctx.database.read("usage_counters").findBy("monthKey", `${who.value.accountId}:${input.month}`);
    if (!found.ok) return err(found.error);
    return ok({
      month: input.month,
      rows: found.value.map((r) => ({
        endpoint: String(r.endpoint),
        day: String(r.day),
        ok: Number(r.ok),
        clientError: Number(r.clientError),
        serverError: Number(r.serverError),
      })),
    });
  },
});
