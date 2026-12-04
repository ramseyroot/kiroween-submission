import { defineStrip } from "../../../lib/strip.ts";
import { listPlans } from "../steps/db/billing.listPlans.ts";

/**
 * billing.offer: the plans on offer, for the public Pricing page.
 *
 * Trigger:     the Pricing page renders (server component), input `{}`.
 * End states:  success  -> `{ plans }`, cheapest first. An empty list is a normal answer.
 *              internal -> a generic message with the stripId as a reference.
 * Side effects: none.
 */
export const offer = defineStrip({
  name: "billing.offer",
  budget: { reads: ["plans"], writes: [], storage: [] },
  steps: [listPlans],
  invalidates: [],
  routing: {
    "db.billing.listPlans": { network: "retry:2" },
    "*": "abort",
  },
});
