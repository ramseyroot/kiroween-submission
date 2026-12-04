import { err, ok } from "../../../../lib/result.ts";
import { defineStep } from "../../../../lib/step.ts";
import { RunLogSchema } from "../../domain.ts";

/** Writes one `scrape_runs` record for a run (requirement 2.7). */
export const logScrapeRun = defineStep({
  name: "db.nafdac.logRun",
  class: "db",
  input: RunLogSchema,
  output: RunLogSchema,
  permissions: { reads: [], writes: ["scrape_runs"], storage: [] },
  errors: ["network", "conflict", "unexpected"],
  uses: ["database"],
  run: async (input, ctx) => {
    const { id, ...fields } = input;
    const saved = await ctx.database.write("scrape_runs").create({ id, ...fields });
    if (!saved.ok) return err(saved.error);
    return ok(input);
  },
});
