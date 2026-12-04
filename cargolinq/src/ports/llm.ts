// Llm port (llm-port spec, requirements 1 to 6, design 2).
//
// Semantics:
// - One operation, `complete`: a prompt goes in, text comes out. The port never parses, checks or acts on the text.
//   The caller does that. Model output is data, never instructions.
// - `maxOutputTokens` and `timeoutMs` are positive integers. `timeoutMs` defaults to 8000. A bad input returns a
//   `validation` error.
// - There is no retry in an adapter. The caller decides.
// - The reply carries the model name and the token counts, so a caller can meter use.
// - No secret and no prompt or reply text ever appears in an error message or a log entry.
//
// Adapters: canned (offline, fixed answers by rule), anthropic (Claude Messages API through fetch).

import { z } from "zod";
import type { Result } from "../lib/result.ts";

export const DEFAULT_LLM_TIMEOUT_MS = 8000;

export const LlmInputSchema = z.object({
  system: z.string().min(1).optional(),
  prompt: z.string().min(1),
  maxOutputTokens: z.number().int().positive(),
  timeoutMs: z.number().int().positive().default(DEFAULT_LLM_TIMEOUT_MS),
});

/** What a caller passes. `timeoutMs` may be left out. */
export type LlmInput = z.input<typeof LlmInputSchema>;

export type LlmUsage = { inputTokens: number; outputTokens: number };

export type LlmReply = { text: string; model: string; usage: LlmUsage };

export interface Llm {
  /** Adapter name: "canned" | "anthropic". */
  readonly name: string;
  complete(input: LlmInput): Promise<Result<LlmReply>>;
}
