import { defineStrip } from "../../../lib/strip.ts";
import { findCompany } from "../steps/db/companies.find.ts";
import { loadCompanyDetails } from "../steps/db/companies.loadDetails.ts";
import { presentCompany } from "../steps/pure/companies.present.ts";

/**
 * companies.get: one company with its vehicles and services.
 *
 * Trigger:     the detail page renders, or `GET /api/v1/companies/:id`. Input `{ id }`.
 * End states:  success   -> the public view. A company that is not on the platform shows contact details and its
 *                           source only, with no price rule.
 *              user error -> a toast: the company does not exist or is suspended.
 *              internal   -> a generic message with the stripId as a reference: database failure.
 * Side effects: none. The strip only reads.
 */
export const getCompany = defineStrip({
  name: "companies.get",
  budget: { reads: ["companies", "vehicles", "services"], writes: [], storage: [] },
  steps: [findCompany, loadCompanyDetails, presentCompany],
  invalidates: [],
  routing: {
    "db.companies.find": { not_found: "toast", network: "retry:2" },
    "db.companies.loadDetails": { network: "retry:2" },
    "*": "abort",
  },
});
