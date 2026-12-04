import { err, ok } from "../../../../lib/result.ts";
import { defineStep } from "../../../../lib/step.ts";
import { StateKeySchema, StateSchema } from "../../domain.ts";

/** Reads where a Ghana scrape job stopped (the fill place, direction and pass). Missing is null. */
export const readGhanaState = defineStep({
  name: "db.ghana.readState",
  class: "db",
  input: StateKeySchema,
  output: StateSchema,
  permissions: { reads: ["scrape_state"], writes: [], storage: [] },
  errors: ["network", "unexpected"],
  uses: ["database"],
  run: async (input, ctx) => {
    const r = await ctx.database.read("scrape_state").get(input.job);
    if (!r.ok) return err(r.error);
    return ok({ job: input.job, value: r.value === null ? null : String(r.value.value) });
  },
});
