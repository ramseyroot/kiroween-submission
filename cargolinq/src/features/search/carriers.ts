// What the steps of `search.ai` and `search.run` pass to each other. A step's input schema drops fields it does not
// name, so each carrier lists everything the next steps still need.

import { z } from "zod";
import { FiltersSchema, RawQuerySchema, Tokens } from "./domain.ts";

/** The query values of `search.run`, with the account id from the session (null for a visitor). */
export const RunInputSchema = RawQuerySchema.extend({ accountId: z.string().nullable() });

/** The typed text of `search.ai`, with the account id from the session. */
export const AiInputSchema = z.object({ accountId: z.string().min(1), text: z.string() });

/** After the daily count: whether the cap is already reached. */
export const CountedSchema = AiInputSchema.extend({ capped: z.boolean() });

/** After the prompt is built. A null `prompt` means the model must not be called, and `notice` says why. */
export const PromptedSchema = z.object({
  accountId: z.string().min(1),
  system: z.string().nullable(),
  prompt: z.string().nullable(),
  notice: z.string().nullable(),
});

/** After the model step. A null `text` means there is no answer to read. */
export const AnsweredSchema = z.object({ accountId: z.string().min(1), text: z.string().nullable(), notice: z.string().nullable() }).extend(Tokens.shape);

/** After the answer is read: the filters to search with. */
export const FilteredSchema = z.object({ accountId: z.string().min(1), filters: FiltersSchema, notice: z.string().nullable() }).extend(Tokens.shape);
