import { defineStrip } from "../../../lib/strip.ts";
import { countGhanaProducts } from "../steps/db/ghana.countProducts.ts";
import { listExpiredGhanaProducts } from "../steps/db/ghana.listExpired.ts";
import { markGhanaProductChecked } from "../steps/db/ghana.markChecked.ts";

/**
 * ghana.countProducts: how many different products the Ghana copy holds, to know whether the fill is done.
 * Trigger: the end of a fill pass. Side effects: none.
 */
export const countGhanaCopy = defineStrip({
  name: "ghana.countProducts",
  budget: { reads: ["ghana_products"], writes: [], storage: [] },
  steps: [countGhanaProducts],
  invalidates: [],
  routing: { "db.ghana.countProducts": { network: "retry:2" }, "*": "abort" },
});

/**
 * ghana.listExpired: stored products past their expiry date, the longest unchecked first.
 * Trigger: the recheck job. Side effects: none.
 */
export const listExpiredGhana = defineStrip({
  name: "ghana.listExpired",
  budget: { reads: ["ghana_products"], writes: [], storage: [] },
  steps: [listExpiredGhanaProducts],
  invalidates: [],
  routing: { "db.ghana.listExpired": { network: "retry:2" }, "*": "abort" },
});

/**
 * ghana.markChecked: record that the recheck looked a product up, and whether the register still has it.
 * Trigger: the recheck job. Side effects: `checked_at` and `missing_since` of one product. Never a delete.
 */
export const markGhanaChecked = defineStrip({
  name: "ghana.markChecked",
  budget: { reads: ["ghana_products"], writes: ["ghana_products"], storage: [] },
  steps: [markGhanaProductChecked],
  invalidates: [],
  routing: { "db.ghana.markChecked": { network: "retry:2" }, "*": "abort" },
});
