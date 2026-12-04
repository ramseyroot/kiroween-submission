import { defineStrip } from "../../../lib/strip.ts";
import { storeGreenbookPage } from "../steps/db/nafdac.store.ts";

/**
 * nafdac.store: save one split page into the NAFDAC copy.
 *
 * Trigger:     the scraper jobs, with the output of `nafdac.fetchPage`.
 * End states:  success  -> the new or changed products as index entries, the counts and the page's id range.
 *              internal -> database failure. The batches already written stay; saving the page again is safe.
 * Side effects: creates or updates rows of the six `nafdac_*` tables, in batches of 50.
 */
export const storeNafdacPage = defineStrip({
  name: "nafdac.store",
  budget: {
    reads: ["nafdac_products", "nafdac_ingredients", "nafdac_forms", "nafdac_routes", "nafdac_categories", "nafdac_applicants"],
    writes: ["nafdac_products", "nafdac_ingredients", "nafdac_forms", "nafdac_routes", "nafdac_categories", "nafdac_applicants"],
    storage: [],
  },
  steps: [storeGreenbookPage],
  invalidates: [],
  routing: {
    "db.nafdac.store": { network: "retry:2" },
    "*": "abort",
  },
});
