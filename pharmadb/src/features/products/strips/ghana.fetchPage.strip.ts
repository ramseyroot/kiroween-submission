import { defineStrip } from "../../../lib/strip.ts";
import { fetchGhanaPage } from "../steps/api/ghana.fetchPage.ts";
import { splitGhanaRows } from "../steps/pure/ghana.splitRows.ts";

/**
 * ghana.fetchPage: read one page of the Ghana FDA register and split it into the copy tables.
 *
 * Trigger:     the Ghana scraper jobs (`ghana-jobs.ts`), input `{ order, dir, start, length, search, regNo }`.
 * End states:  success  -> the split rows, with the names of any field the register sent that we do not know.
 *              internal -> the register is unreachable, busy, or answers in a shape we do not know. The job stops and
 *                          the next run tries again (requirement 2.5).
 * Side effects: one GET to verifypermit.fdaghana.gov.gh with the certificate check skipped for that host only.
 *              Nothing is written.
 */
export const fetchGhanaRows = defineStrip({
  name: "ghana.fetchPage",
  budget: { reads: [], writes: [], storage: [] },
  steps: [fetchGhanaPage, splitGhanaRows],
  invalidates: [],
  routing: {
    "api.ghana.fetchPage": { network: "retry:2", upstream: "retry:2", rate_limited: "retry:1" },
    "*": "abort",
  },
});
