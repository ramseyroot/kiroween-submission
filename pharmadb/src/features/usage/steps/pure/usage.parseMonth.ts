import { z } from "zod";
import { err, makeError, ok } from "../../../../lib/result.ts";
import { defineStep } from "../../../../lib/step.ts";
import { PrincipalSchema } from "../../domain.ts";

const MONTH = /^(\d{4})-(0[1-9]|1[0-2])$/;

/** Checks the month the usage page asks for: `YYYY-MM`, from 2000 on. A month with no requests is fine. */
export const parseMonth = defineStep({
  name: "pure.usage.parseMonth",
  class: "pure",
  input: z.object({ principal: PrincipalSchema, month: z.string() }),
  output: z.object({ principal: PrincipalSchema, month: z.string() }),
  permissions: { reads: [], writes: [], storage: [] },
  errors: ["validation"],
  run: (input, ctx) => {
    const month = input.month.trim();
    const m = MONTH.exec(month);
    if (!m || Number(m[1]) < 2000) {
      return err(
        makeError("validation", "pure.usage.parseMonth", ctx.stripId, "month rejected", {
          audience: "user",
          userMessage: "Choose a month like 2026-12.",
        }),
      );
    }
    return ok({ principal: input.principal, month });
  },
});
