import { defineStrip } from "../../../lib/strip.ts";
import { readScrapeState } from "../steps/db/nafdac.readState.ts";
import { writeScrapeState } from "../steps/db/nafdac.writeState.ts";

/**
 * nafdac.readState: where a scrape job stopped. Missing is `value: null`.
 * Trigger: the scraper jobs. Side effects: none.
 */
export const readNafdacState = defineStrip({
  name: "nafdac.readState",
  budget: { reads: ["scrape_state"], writes: [], storage: [] },
  steps: [readScrapeState],
  invalidates: [],
  routing: { "db.nafdac.readState": { network: "retry:2" }, "*": "abort" },
});

/**
 * nafdac.writeState: save where a scrape job stopped, after each page.
 * Trigger: the scraper jobs. Side effects: one `scrape_state` record created, updated or deleted.
 */
export const writeNafdacState = defineStrip({
  name: "nafdac.writeState",
  budget: { reads: ["scrape_state"], writes: ["scrape_state"], storage: [] },
  steps: [writeScrapeState],
  invalidates: [],
  routing: { "db.nafdac.writeState": { network: "retry:2" }, "*": "abort" },
});
