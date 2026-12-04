import { defineStrip } from "../../../lib/strip.ts";
import { listExpiredProducts } from "../steps/db/nafdac.listExpired.ts";
import { markProductChecked } from "../steps/db/nafdac.markChecked.ts";

/**
 * nafdac.listExpired: stored products past their expiry date, the longest unchecked first.
 * Trigger: the recheck job. Side effects: none.
 */
export const listExpiredNafdac = defineStrip({
  name: "nafdac.listExpired",
  budget: { reads: ["nafdac_products"], writes: [], storage: [] },
  steps: [listExpiredProducts],
  invalidates: [],
  routing: { "db.nafdac.listExpired": { network: "retry:2" }, "*": "abort" },
});

/**
 * nafdac.markChecked: record that the recheck looked a product up, and whether Greenbook still has it.
 * Trigger: the recheck job. Side effects: `checked_at` and `missing_since` of one product. Never a delete.
 */
export const markNafdacChecked = defineStrip({
  name: "nafdac.markChecked",
  budget: { reads: ["nafdac_products"], writes: ["nafdac_products"], storage: [] },
  steps: [markProductChecked],
  invalidates: [],
  routing: { "db.nafdac.markChecked": { network: "retry:2" }, "*": "abort" },
});
