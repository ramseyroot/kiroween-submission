import { z } from "zod";
import { err, ok } from "../../../../lib/result.ts";
import { defineStep } from "../../../../lib/step.ts";
import { readCompany } from "../../domain.ts";
import { OwnCompanySchema } from "../../own.ts";

/**
 * Reads the company of the signed-in account, in any status. The account id comes from the session, so an account
 * can only ever reach its own company. No company is a normal answer: the profile page then shows a blank form.
 */
export const findOwnCompany = defineStep({
  name: "db.companies.findOwn",
  class: "db",
  input: z.object({ accountId: z.string().min(1) }),
  output: OwnCompanySchema,
  permissions: { reads: ["companies"], writes: [], storage: [] },
  errors: ["network", "unexpected"],
  uses: ["database"],
  run: async (input, ctx) => {
    const found = await ctx.database.read("companies").findBy("accountId", input.accountId);
    if (!found.ok) return err(found.error);
    const first = found.value[0];
    return ok({ company: first === undefined ? null : readCompany(first) });
  },
});
