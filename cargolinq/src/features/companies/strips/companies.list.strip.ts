import { defineStrip } from "../../../lib/strip.ts";
import { arrangeCompanies } from "../steps/pure/companies.arrange.ts";
import { loadAllCompanies } from "../steps/db/companies.loadAll.ts";

/**
 * companies.list: one page of the company list.
 *
 * Trigger:     the list page renders, or `GET /api/v1/companies`. Input `{ cursor, limit }`, both may be null.
 * End states:  success   -> `{ items, nextCursor, total }`: verified companies first, each group by name.
 *              user error -> a toast: a cursor or a page size that is not valid.
 *              internal   -> a generic message with the stripId as a reference: database failure.
 * Side effects: none. The strip only reads.
 */
export const listCompanies = defineStrip({
  name: "companies.list",
  budget: { reads: ["companies", "vehicles", "services"], writes: [], storage: [] },
  steps: [loadAllCompanies, arrangeCompanies],
  invalidates: [],
  routing: {
    "db.companies.loadAll": { network: "retry:2" },
    "pure.companies.arrange": { validation: "toast" },
    "*": "abort",
  },
});
