import { err, makeError, ok } from "../../../../lib/result.ts";
import { defineStep } from "../../../../lib/step.ts";
import { CheckedSaveSchema, CompanySchema, readCompany } from "../../domain.ts";

const NO_RIGHT = "You cannot change this company.";

/**
 * Finds the company that belongs to the signed-in account. The account id comes from the session, never from the
 * form, so an account can only ever reach its own company. A company that is suspended, or that is not on the
 * platform, is refused. No company yet is fine: the save will create one.
 */
export const checkCompanyOwner = defineStep({
  name: "db.companies.checkOwner",
  class: "db",
  input: CheckedSaveSchema,
  output: CheckedSaveSchema.extend({ existing: CompanySchema.nullable() }),
  permissions: { reads: ["companies"], writes: [], storage: [] },
  errors: ["forbidden", "network", "unexpected"],
  uses: ["database"],
  run: async (input, ctx) => {
    const found = await ctx.database.read("companies").findBy("accountId", input.accountId);
    if (!found.ok) return err(found.error);
    const own = found.value.map(readCompany)[0] ?? null;
    if (own !== null && (own.status === "suspended" || own.status === "no_account")) {
      return err(
        makeError("forbidden", "db.companies.checkOwner", ctx.stripId, `company ${own.id} is ${own.status}`, {
          audience: "user",
          userMessage: NO_RIGHT,
        }),
      );
    }
    return ok({ ...input, existing: own });
  },
});
