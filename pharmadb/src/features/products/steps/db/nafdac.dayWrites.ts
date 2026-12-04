import { err, ok } from "../../../../lib/result.ts";
import { defineStep } from "../../../../lib/step.ts";
import { DayWritesResultSchema, DayWritesSchema } from "../../domain.ts";

/** The writes the runs of one UTC day already made, for the daily budget (design section 7). */
export const readDayWrites = defineStep({
  name: "db.nafdac.dayWrites",
  class: "db",
  input: DayWritesSchema,
  output: DayWritesResultSchema,
  permissions: { reads: ["scrape_runs"], writes: [], storage: [] },
  errors: ["network", "unexpected"],
  uses: ["database"],
  run: async (input, ctx) => {
    const runs = await ctx.database.read("scrape_runs").findBy("day", input.day);
    if (!runs.ok) return err(runs.error);
    const writes = runs.value.filter((r) => r.source === input.source).reduce((sum, r) => sum + (typeof r.writes === "number" ? r.writes : 0), 0);
    return ok({ ...input, writes });
  },
});
