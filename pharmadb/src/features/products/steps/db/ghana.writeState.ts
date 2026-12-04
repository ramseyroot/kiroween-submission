import { err, ok } from "../../../../lib/result.ts";
import { defineStep } from "../../../../lib/step.ts";
import { StateSchema } from "../../domain.ts";

/** Saves where a Ghana scrape job stopped. A null value clears it. */
export const writeGhanaState = defineStep({
  name: "db.ghana.writeState",
  class: "db",
  input: StateSchema,
  output: StateSchema,
  permissions: { reads: ["scrape_state"], writes: ["scrape_state"], storage: [] },
  errors: ["network", "conflict", "unexpected"],
  uses: ["database"],
  run: async (input, ctx) => {
    const existing = await ctx.database.read("scrape_state").get(input.job);
    if (!existing.ok) return err(existing.error);
    if (input.value === null) {
      if (existing.value !== null) {
        const gone = await ctx.database.write("scrape_state").delete(input.job);
        if (!gone.ok) return err(gone.error);
      }
      return ok(input);
    }
    const saved =
      existing.value === null
        ? await ctx.database.write("scrape_state").create({ id: input.job, job: input.job, value: input.value })
        : await ctx.database.write("scrape_state").update(input.job, { value: input.value });
    if (!saved.ok) return err(saved.error);
    return ok(input);
  },
});
