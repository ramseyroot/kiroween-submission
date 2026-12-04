import { defineStrip } from "../../../lib/strip.ts";
import { checkCompanyOwner } from "../steps/db/companies.checkOwner.ts";
import { saveCompanyAll } from "../steps/db/companies.saveAll.ts";
import { parseCompanySave } from "../steps/pure/companies.parseSave.ts";

/**
 * companies.save: a company edits its own profile, vehicles and services. The first save creates the company.
 *
 * Trigger:     the profile form is submitted (Server Action). Input `{ accountId, raw }`. The account id comes from
 *              the session, never from the form.
 * End states:  success   -> `{ companyId, created }`.
 *              user error -> a toast: a field that is not valid, a company that is suspended, or a name already taken.
 *              internal   -> a generic message with the stripId as a reference: database failure.
 * Side effects: `db.companies.saveAll` writes the company, its vehicles and its services in one batch. If it fails
 *              nothing is changed. The status is never changed by this strip.
 */
export const saveCompany = defineStrip({
  name: "companies.save",
  budget: { reads: ["companies", "vehicles", "services"], writes: ["companies", "vehicles", "services"], storage: [] },
  steps: [parseCompanySave, checkCompanyOwner, saveCompanyAll],
  invalidates: [],
  routing: {
    "pure.companies.parseSave": { validation: "toast" },
    "db.companies.checkOwner": { forbidden: "toast", network: "retry:2" },
    "db.companies.saveAll": { conflict: "toast", network: "retry:2" },
    "*": "abort",
  },
});
