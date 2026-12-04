import { defineStrip } from "../../../lib/strip.ts";
import { storeGhanaPage } from "../steps/db/ghana.store.ts";

/**
 * ghana.store: save one split page into the Ghana FDA copy.
 *
 * Trigger:     the Ghana scraper jobs, with the output of `ghana.fetchPage`.
 * End states:  success  -> the new or changed products as index entries, the counts and the page's record ids.
 *              internal -> database failure. The batches already written stay; saving the page again is safe.
 * Side effects: creates or updates rows of `ghana_products` and `ghana_clients`, in batches of 50.
 */
export const storeGhanaRows = defineStrip({
  name: "ghana.store",
  budget: { reads: ["ghana_products", "ghana_clients"], writes: ["ghana_products", "ghana_clients"], storage: [] },
  steps: [storeGhanaPage],
  invalidates: [],
  routing: {
    "db.ghana.store": { network: "retry:2" },
    "*": "abort",
  },
});
