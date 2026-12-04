import { defineStrip } from "../../../lib/strip.ts";
import { fetchGreenbookPage } from "../steps/api/nafdac.fetchPage.ts";
import { splitGreenbookRows } from "../steps/pure/nafdac.splitRows.ts";

/**
 * nafdac.fetchPage: read one page of the NAFDAC Greenbook and split it into the copy tables.
 *
 * Trigger:     the scraper jobs (`jobs.ts`), input `{ order, dir, start, length, search }`.
 * End states:  success  -> the split rows, with the names of any field Greenbook sent that we do not know.
 *              internal -> Greenbook unreachable, busy, or answering in a shape we do not know. The job stops and
 *                          the next run tries again (requirement 2.5).
 * Side effects: one GET to greenbook.nafdac.gov.ng. Nothing is written.
 */
export const fetchNafdacPage = defineStrip({
  name: "nafdac.fetchPage",
  budget: { reads: [], writes: [], storage: [] },
  steps: [fetchGreenbookPage, splitGreenbookRows],
  invalidates: [],
  routing: {
    "api.nafdac.fetchPage": { network: "retry:2", upstream: "retry:2", rate_limited: "retry:1" },
    "*": "abort",
  },
});
