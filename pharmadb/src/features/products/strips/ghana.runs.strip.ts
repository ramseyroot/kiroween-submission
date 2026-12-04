import { defineStrip } from "../../../lib/strip.ts";
import { readGhanaDayWrites } from "../steps/db/ghana.dayWrites.ts";
import { logGhanaRun } from "../steps/db/ghana.logRun.ts";

/**
 * ghana.logRun: one `scrape_runs` record per Ghana run (requirement 2.7).
 * Trigger: the end of a Ghana scraper run. Side effects: one record created.
 */
export const logGhanaScrapeRun = defineStrip({
  name: "ghana.logRun",
  budget: { reads: [], writes: ["scrape_runs"], storage: [] },
  steps: [logGhanaRun],
  invalidates: [],
  routing: { "db.ghana.logRun": { network: "retry:2" }, "*": "abort" },
});

/**
 * ghana.dayWrites: the writes today's Ghana runs already made, for the daily budget.
 * Trigger: the start of a Ghana scraper run. Side effects: none.
 */
export const readGhanaWritesToday = defineStrip({
  name: "ghana.dayWrites",
  budget: { reads: ["scrape_runs"], writes: [], storage: [] },
  steps: [readGhanaDayWrites],
  invalidates: [],
  routing: { "db.ghana.dayWrites": { network: "retry:2" }, "*": "abort" },
});
