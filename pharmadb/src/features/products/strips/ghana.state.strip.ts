import { defineStrip } from "../../../lib/strip.ts";
import { readGhanaState } from "../steps/db/ghana.readState.ts";
import { writeGhanaState } from "../steps/db/ghana.writeState.ts";

/**
 * ghana.readState: where a Ghana scrape job stopped. Missing is `value: null`.
 * Trigger: the Ghana scraper jobs. Side effects: none.
 */
export const readGhanaScrapeState = defineStrip({
  name: "ghana.readState",
  budget: { reads: ["scrape_state"], writes: [], storage: [] },
  steps: [readGhanaState],
  invalidates: [],
  routing: { "db.ghana.readState": { network: "retry:2" }, "*": "abort" },
});

/**
 * ghana.writeState: save where a Ghana scrape job stopped, after each page.
 * Trigger: the Ghana scraper jobs. Side effects: one `scrape_state` record created, updated or deleted.
 */
export const writeGhanaScrapeState = defineStrip({
  name: "ghana.writeState",
  budget: { reads: ["scrape_state"], writes: ["scrape_state"], storage: [] },
  steps: [writeGhanaState],
  invalidates: [],
  routing: { "db.ghana.writeState": { network: "retry:2" }, "*": "abort" },
});
