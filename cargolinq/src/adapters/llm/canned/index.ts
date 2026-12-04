// Canned Llm adapter (llm-port design 6). No network. Rules are tried in order and the first match wins, so the same
// input always gives the same output. An input that no rule matches is a `validation` error, so a test never passes
// by accident. Token counts come from character lengths, so they are stable.

import { portError } from "../../../lib/port-error.ts";
import { err, ok } from "../../../lib/result.ts";
import type { ErrorKind } from "../../../lib/result.ts";
import { LlmInputSchema } from "../../../ports/llm.ts";
import type { Llm } from "../../../ports/llm.ts";
import { errorMap } from "./errors.ts";

export type CannedRule =
  | { match: string | RegExp; reply: string }
  | { match: string | RegExp; fail: ErrorKind; retryable?: boolean };

export const CANNED_MODEL = "canned-1";

const tokens = (text: string): number => Math.ceil(text.length / 4);

const matches = (rule: CannedRule, prompt: string): boolean =>
  typeof rule.match === "string" ? prompt.includes(rule.match) : rule.match.test(prompt);

export function createCannedLlm(rules: readonly CannedRule[], options: { model?: string } = {}): Llm {
  const model = options.model ?? CANNED_MODEL;
  return {
    name: "canned",

    async complete(input) {
      const parsed = LlmInputSchema.safeParse(input);
      if (!parsed.success) return err(portError("validation", "llm/canned", "the input is not valid"));
      try {
        const { system, prompt } = parsed.data;
        const rule = rules.find((r) => matches(r, prompt));
        if (!rule) return err(portError("validation", "llm/canned", "no canned rule matches this prompt"));
        if ("fail" in rule) return err(portError(rule.fail, "llm/canned", "canned failure", { retryable: rule.retryable ?? false }));
        return ok({
          text: rule.reply,
          model,
          usage: { inputTokens: tokens(`${system ?? ""}${prompt}`), outputTokens: tokens(rule.reply) },
        });
      } catch (thrown) {
        return err(portError(errorMap.map(thrown), "llm/canned", "the canned rules could not be applied", { cause: thrown }));
      }
    },
  };
}
