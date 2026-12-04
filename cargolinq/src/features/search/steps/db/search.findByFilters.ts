import { err, makeError, ok } from "../../../../lib/result.ts";
import { defineStep } from "../../../../lib/step.ts";
import { loadDirectory } from "../../directory.ts";
import { CheckedQuerySchema } from "../../domain.ts";
import { FoundManualSchema } from "../../found.ts";
import { findCompanies } from "../../match.ts";

/** Reads the directory and applies the filters of a manual search. A bad cursor or page size is a user error. */
export const findByFilters = defineStep({
  name: "db.search.findByFilters",
  class: "db",
  input: CheckedQuerySchema,
  output: FoundManualSchema,
  permissions: { reads: ["companies", "vehicles", "services"], writes: [], storage: [] },
  errors: ["validation", "network", "unexpected"],
  uses: ["database"],
  run: async (input, ctx) => {
    const directory = await loadDirectory((name) => ctx.database.read(name));
    if (!directory.ok) return err(directory.error);
    const found = findCompanies(directory.value, input.filters, input.cursor, input.limit);
    if ("problem" in found) {
      return err(makeError("validation", "db.search.findByFilters", ctx.stripId, `bad ${found.problem}`, { audience: "user", userMessage: "That page link is not valid." }));
    }
    return ok({ ...found.page, filters: input.filters, notice: null, accountId: input.accountId });
  },
});
