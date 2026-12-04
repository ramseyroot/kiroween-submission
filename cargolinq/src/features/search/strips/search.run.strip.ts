import { defineStrip } from "../../../lib/strip.ts";
import { findByFilters } from "../steps/db/search.findByFilters.ts";
import { saveManualSearch } from "../steps/db/search.saveManual.ts";
import { parseSearchFilters } from "../steps/pure/search.parseFilters.ts";

/**
 * search.run: a manual search with filters.
 *
 * Trigger:     the search form is submitted, or `GET /api/v1/search`. Input is the query values and the account id
 *              from the session (null for a visitor).
 * End states:  success   -> `{ items, nextCursor, total, filters, notice }`: verified companies first, then the others.
 *              user error -> a toast: a filter value that is not valid, or a bad page link.
 *              internal   -> a generic message with the stripId as a reference: database failure.
 * Side effects: `db.search.saveManual` saves the search row of a signed-in shipper. A visitor saves nothing.
 */
export const runSearch = defineStrip({
  name: "search.run",
  budget: { reads: ["companies", "vehicles", "services"], writes: ["searches"], storage: [] },
  steps: [parseSearchFilters, findByFilters, saveManualSearch],
  invalidates: [],
  routing: {
    "pure.search.parseFilters": { validation: "toast" },
    "db.search.findByFilters": { validation: "toast", network: "retry:2" },
    "db.search.saveManual": { network: "retry:2" },
    "*": "abort",
  },
});
