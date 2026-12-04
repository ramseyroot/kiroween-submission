import { err, ok } from "../../../../lib/result.ts";
import { defineStep } from "../../../../lib/step.ts";
import { GhanaRunLogSchema } from "../../ghana-domain.ts";

/** Writes one `scrape_runs` record for a Ghana run (requirement 2.7). */
export const logGhanaRun = defineStep({
  name: "db.ghana.logRun",
  class: "db",
  input: GhanaRunLogSchema,
  output: GhanaRunLogSchema,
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
