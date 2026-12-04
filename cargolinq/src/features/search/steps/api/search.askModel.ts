import { defineStep } from "../../../../lib/step.ts";
import { AnsweredSchema, PromptedSchema } from "../../carriers.ts";
import { MAX_OUTPUT_TOKENS, MODEL_TIMEOUT_MS, NOTICE_AI_OFF } from "../../domain.ts";

/**
 * Asks the model for filters. It is the only step that uses the `llm` port. It never fails: when the call was skipped
 * (no prompt) it passes the earlier notice on, and when the model fails, times out or the app has no model, it returns
 * no text and the AI-off notice. Only the token counts of a real answer are kept.
 */
export const askModel = defineStep({
  name: "api.search.askModel",
  class: "api",
  input: PromptedSchema,
  output: AnsweredSchema,
  permissions: { reads: [], writes: [], storage: [] },
  errors: [],
  // The prompt and the answer are never logged (requirement 3.5).
  sensitive: true,
  uses: ["llm"],
  run: async (input, ctx) => {
    if (input.system === null || input.prompt === null) {
      return { accountId: input.accountId, text: null, notice: input.notice, inputTokens: 0, outputTokens: 0 };
    }
    const reply = await ctx.llm.complete({ system: input.system, prompt: input.prompt, maxOutputTokens: MAX_OUTPUT_TOKENS, timeoutMs: MODEL_TIMEOUT_MS });
    if (!reply.ok) return { accountId: input.accountId, text: null, notice: NOTICE_AI_OFF, inputTokens: 0, outputTokens: 0 };
    return { accountId: input.accountId, text: reply.value.text, notice: null, inputTokens: reply.value.usage.inputTokens, outputTokens: reply.value.usage.outputTokens };
  },
});
