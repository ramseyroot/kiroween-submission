import { defineStrip } from "../../../lib/strip.ts";
import { findOwnCompany } from "../steps/db/companies.findOwn.ts";
import { loadOwnDetails } from "../steps/db/companies.loadOwnDetails.ts";
import { presentOwnCompany } from "../steps/pure/companies.presentOwn.ts";

/**
 * companies.mine: the signed-in account's own company, ready to put back into the profile form.
 *
 * Trigger:     the profile page renders. Input `{ accountId }`, taken from the session, never from the address.
 * End states:  success   -> `{ exists, editable, tag, values }`. An account with no company also succeeds, with
 *                           `exists: false` and empty values.
 *              user error -> none: reading cannot be corrected by the user.
 *              internal   -> a generic message with the stripId as a reference: database failure.
 * Side effects: none. The strip only reads.
 */
export const mineCompany = defineStrip({
  name: "companies.mine",
  budget: { reads: ["companies", "vehicles", "services"], writes: [], storage: [] },
  steps: [findOwnCompany, loadOwnDetails, presentOwnCompany],
  invalidates: [],
  routing: {
    "db.companies.findOwn": { network: "retry:2" },
    "db.companies.loadOwnDetails": { network: "retry:2" },
    "*": "abort",
  },
});
