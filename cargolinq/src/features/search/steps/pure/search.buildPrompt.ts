import { err, makeError } from "../../../../lib/result.ts";
import { defineStep } from "../../../../lib/step.ts";
import { CountedSchema, PromptedSchema } from "../../carriers.ts";
import { MAX_TEXT, NOTICE_CAP } from "../../domain.ts";
import { promptFor } from "../../prompt.ts";

/**
 * Builds the fixed prompt with the typed text as data. Text that is empty or over 300 characters is a user error. When
 * the daily cap is already reached the model is not called: the prompt stays null and the notice says why.
 */
export const buildSearchPrompt = defineStep({
  name: "pure.search.buildPrompt",
  class: "pure",
  input: CountedSchema,
  output: PromptedSchema,
  permissions: { reads: [], writes: [], storage: [] },
  errors: ["validation"],
  // The typed text and the model answer are never logged (requirement 3.5).
  sensitive: true,
  run: (input, ctx) => {
    const built = promptFor(input.text);
    if ("problem" in built) {
      return err(
        makeError("validation", "pure.search.buildPrompt", ctx.stripId, `the typed text is ${built.problem}`, {
          audience: "user",
          userMessage: `Please type between 1 and ${MAX_TEXT} characters.`,
        }),
      );
    }
    if (input.capped) return { accountId: input.accountId, system: null, prompt: null, notice: NOTICE_CAP };
    return { accountId: input.accountId, system: built.system, prompt: built.prompt, notice: null };
  },
});
