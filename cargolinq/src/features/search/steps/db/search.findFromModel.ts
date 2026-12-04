import { err, makeError, ok } from "../../../../lib/result.ts";
import { defineStep } from "../../../../lib/step.ts";
import { FilteredSchema } from "../../carriers.ts";
import { loadDirectory } from "../../directory.ts";
import { FoundAssistedSchema } from "../../found.ts";
import { findCompanies } from "../../match.ts";

/**
 * Reads the directory and applies the filters the model chose. It returns the first page. With empty filters, which
 * is what a failed model gives, it returns the full list, and the notice from the earlier steps is passed on.
 */
export const findFromModel = defineStep({
  name: "db.search.findFromModel",
  class: "db",
  input: FilteredSchema,
  output: FoundAssistedSchema,
  permissions: { reads: ["companies", "vehicles", "services"], writes: [], storage: [] },
  errors: ["network", "unexpected"],
  uses: ["database"],
  run: async (input, ctx) => {
    const directory = await loadDirectory((name) => ctx.database.read(name));
    if (!directory.ok) return err(directory.error);
    const found = findCompanies(directory.value, input.filters, null, null);
    if ("problem" in found) return err(makeError("unexpected", "db.search.findFromModel", ctx.stripId, "the first page of a search is never a problem"));
    return ok({ ...found.page, filters: input.filters, notice: input.notice, accountId: input.accountId, inputTokens: input.inputTokens, outputTokens: input.outputTokens });
  },
});
