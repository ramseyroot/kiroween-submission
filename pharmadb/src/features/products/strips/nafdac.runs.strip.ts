import { defineStrip } from "../../../lib/strip.ts";
import { readDayWrites } from "../steps/db/nafdac.dayWrites.ts";
import { logScrapeRun } from "../steps/db/nafdac.logRun.ts";

/**
 * nafdac.logRun: one `scrape_runs` record per run (requirement 2.7).
 * Trigger: the end of a scraper run. Side effects: one record created.
 */
export const logNafdacRun = defineStrip({
  name: "nafdac.logRun",
  budget: { reads: [], writes: ["scrape_runs"], storage: [] },
  steps: [logScrapeRun],
  invalidates: [],
  routing: { "db.nafdac.logRun": { network: "retry:2" }, "*": "abort" },
});

/**
 * nafdac.dayWrites: the writes today's runs already made, for the daily budget.
 * Trigger: the start of a scraper run. Side effects: none.
 */
export const readNafdacDayWrites = defineStrip({
  name: "nafdac.dayWrites",
  budget: { reads: ["scrape_runs"], writes: [], storage: [] },
  steps: [readDayWrites],
  invalidates: [],
  routing: { "db.nafdac.dayWrites": { network: "retry:2" }, "*": "abort" },
});
