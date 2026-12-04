import { z } from "zod";
import { err, ok } from "../../../../lib/result.ts";
import { defineStep } from "../../../../lib/step.ts";
import { PlanSchema, toPlan } from "../../domain.ts";

/**
 * The plans on offer, cheapest first, for anyone (the Pricing page). It needs no account and reads no subscription.
 * Distinct from db.billing.currentPlan, which needs a signed-in account and also reads its subscription.
 */
export const listPlans = defineStep({
  name: "db.billing.listPlans",
  class: "db",
  input: z.object({}),
  output: z.object({ plans: z.array(PlanSchema) }),
  permissions: { reads: ["plans"], writes: [], storage: [] },
  errors: ["network", "unexpected"],
  uses: ["database"],
  run: async (_input, ctx) => {
    const plans = await ctx.database.read("plans").list({ limit: 200 });
    if (!plans.ok) return err(plans.error);
    return ok({ plans: plans.value.items.map(toPlan).sort((a, b) => a.priceMinor - b.priceMinor) });
  },
});
