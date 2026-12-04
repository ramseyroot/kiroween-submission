import { defineStrip } from "../../../lib/strip.ts";
import { listPlans } from "../steps/db/billing.listPlans.ts";

/**
 * billing.offer: the plans on offer, for the pricing page.
 *
 * Trigger:     the pricing page renders. Input `{}`: anyone may read it, signed in or not.
 * End states:  success  -> `{ plans }`, cheapest first. An empty list shows the empty state.
 *              internal -> a generic message with the stripId as a reference: database failure.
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
