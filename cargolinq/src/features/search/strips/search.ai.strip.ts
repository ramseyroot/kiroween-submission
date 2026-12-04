import { defineStrip } from "../../../lib/strip.ts";
import { askModel } from "../steps/api/search.askModel.ts";
import { countSearchesToday } from "../steps/db/search.countToday.ts";
import { findFromModel } from "../steps/db/search.findFromModel.ts";
import { saveAssistedSearch } from "../steps/db/search.saveAssisted.ts";
import { buildSearchPrompt } from "../steps/pure/search.buildPrompt.ts";
import { parseModelFilters } from "../steps/pure/search.parseModelFilters.ts";

/**
 * search.ai: the shipper types a line, the model turns it into the same filters as a manual search, and the result
 * is the same list.
 *
 * Trigger:     the AI box is submitted, or `POST /api/v1/search/ai`. Input `{ accountId, text }`. The account id comes
 *              from the session, so a visitor cannot reach this strip.
 * End states:  success   -> `{ items, nextCursor, total, filters, notice }`. When the daily cap of 20 is reached, the
 *                           model fails or its answer is not usable, the strip still succeeds: it returns the full
 *                           list and a notice ("Daily AI limit reached", or "AI is off, use the filters").
 *              user error -> a toast: the text is empty or longer than 300 characters.
 *              internal   -> a generic message with the stripId as a reference: database failure.
 * Side effects: `db.search.saveAssisted` saves the search row with the filters and the token counts. The typed text is
 *              never saved, and never logged (the strip is `sensitive`).
 */
export const aiSearch = defineStrip({
  name: "search.ai",
  budget: { reads: ["searches", "companies", "vehicles", "services"], writes: ["searches"], storage: [] },
  steps: [countSearchesToday, buildSearchPrompt, askModel, parseModelFilters, findFromModel, saveAssistedSearch],
  invalidates: [],
  // The typed text is never logged (requirement 3.5).
  sensitive: true,
  routing: {
    "db.search.countToday": { network: "retry:2" },
    "pure.search.buildPrompt": { validation: "toast" },
    "db.search.findFromModel": { network: "retry:2" },
    "db.search.saveAssisted": { network: "retry:2" },
    "*": "abort",
  },
});
