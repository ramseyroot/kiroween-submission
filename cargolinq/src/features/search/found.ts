// What the find steps hand to the save steps. A step's input schema drops fields it does not name, so each shape lists
// the account and the token counts that the save step still needs.

import { z } from "zod";
import { ResultSchema, Tokens } from "./domain.ts";

/** After `search.run` found a page. `accountId` is null for a visitor, and then nothing is saved. */
export const FoundManualSchema = ResultSchema.extend({ accountId: z.string().nullable() });

/** After `search.ai` found a page. The tokens are of the model call. */
export const FoundAssistedSchema = ResultSchema.extend({ accountId: z.string().min(1) }).extend(Tokens.shape);
