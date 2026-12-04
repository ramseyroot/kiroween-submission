import { z } from "zod";
import { err, makeError, ok } from "../../../../lib/result.ts";
import { defineStep } from "../../../../lib/step.ts";
import { CompanySchema, readCompany } from "../../domain.ts";

/** Reads one company. A company that does not exist, or is suspended, is not found. */
export const findCompany = defineStep({
  name: "db.companies.find",
  class: "db",
  input: z.object({ id: z.string().min(1).max(100) }),
  output: z.object({ company: CompanySchema }),
  permissions: { reads: ["companies"], writes: [], storage: [] },
  errors: ["not_found", "network", "unexpected"],
  uses: ["database"],
  run: async (input, ctx) => {
    const found = await ctx.database.read("companies").get(input.id);
    if (!found.ok) return err(found.error);
    const company = found.value === null ? null : readCompany(found.value);
    if (company === null || company.status === "suspended") {
      return err(
        makeError("not_found", "db.companies.find", ctx.stripId, `no listed company with id ${input.id}`, {
          audience: "user",
          userMessage: "We could not find that company.",
        }),
      );
    }
    return ok({ company });
  },
});
