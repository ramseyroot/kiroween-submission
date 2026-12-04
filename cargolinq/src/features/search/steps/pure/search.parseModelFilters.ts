import { defineStep } from "../../../../lib/step.ts";
import { AnsweredSchema, FilteredSchema } from "../../carriers.ts";
import { NOTICE_AI_OFF, NO_FILTERS } from "../../domain.ts";
import { filtersFromModelText } from "../../prompt.ts";

/**
 * Reads the model's text into filters. Values outside the allowed lists are dropped. No answer, or an answer with no
 * JSON object in it, gives empty filters. A bad answer also sets the notice. This step never fails.
 */
export const parseModelFilters = defineStep({
  name: "pure.search.parseModelFilters",
  class: "pure",
  input: AnsweredSchema,
  output: FilteredSchema,
  permissions: { reads: [], writes: [], storage: [] },
  errors: [],
  // The typed text and the model answer are never logged (requirement 3.5).
  sensitive: true,
  run: (input) => {
    const tokens = { inputTokens: input.inputTokens, outputTokens: input.outputTokens };
    if (input.text === null) return { accountId: input.accountId, filters: NO_FILTERS, notice: input.notice, ...tokens };
    const filters = filtersFromModelText(input.text);
    if (filters === null) return { accountId: input.accountId, filters: NO_FILTERS, notice: NOTICE_AI_OFF, ...tokens };
    return { accountId: input.accountId, filters, notice: null, ...tokens };
  },
});
