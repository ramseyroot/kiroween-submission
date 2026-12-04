import { defineStep } from "../../../../lib/step.ts";
import { TAGS } from "../../domain.ts";
import { EMPTY_VALUES, OwnDetailsSchema, OwnViewSchema, formValuesOf } from "../../own.ts";

/**
 * Builds what the profile page shows: whether a company exists, whether it can be changed, its tag, and the values
 * to put back into the form. A suspended company, or one not on the platform, cannot be changed, because
 * `companies.save` refuses it. The account id and the source fields are never copied.
 */
export const presentOwnCompany = defineStep({
  name: "pure.companies.presentOwn",
  class: "pure",
  input: OwnDetailsSchema,
  output: OwnViewSchema,
  permissions: { reads: [], writes: [], storage: [] },
  errors: [],
  run: (input) => {
    const { company } = input;
    if (company === null) return { exists: false, editable: true, tag: null, values: EMPTY_VALUES };
    return {
      exists: true,
      editable: company.status !== "suspended" && company.status !== "no_account",
      tag: TAGS[company.status],
      values: formValuesOf(company, input.vehicles, input.services),
    };
  },
});
