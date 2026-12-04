// The Anthropic adapter (llm-port design 3 to 5): plain `fetch` against the Claude Messages API, no SDK, so it runs
// on Cloudflare Workers. There is no retry. The model name and the key come from config, never from code.
// Errors carry the HTTP status only. Provider text, the prompt, the reply and the key are never put in an error.

import { portError } from "../../../lib/port-error.ts";
import { err, ok } from "../../../lib/result.ts";
import type { ErrorKind, Result } from "../../../lib/result.ts";
import { LlmInputSchema } from "../../../ports/llm.ts";
import type { Llm, LlmInput, LlmReply } from "../../../ports/llm.ts";
import type { Logger } from "../../../ports/logger.ts";
import { errorMap } from "./errors.ts";

export const ANTHROPIC_VERSION = "2023-06-01";
export const ANTHROPIC_BASE_URL = "https://api.anthropic.com";
const NAME = "llm/anthropic";

export type AnthropicConfig = {
  apiKey: string;
  model: string;
  /** Defaults to the platform fetch. Tests pass saved responses. */
  fetch?: typeof fetch;
  baseUrl?: string;
  /** One entry per call: model, token counts, duration and result kind. Never the prompt, the reply or the key. */
  logger?: Logger;
};

type Json = Record<string, unknown>;
const asJson = (v: unknown): Json => (typeof v === "object" && v !== null ? (v as Json) : {});

/** The error table (design 5). */
export function kindForStatus(status: number): { kind: ErrorKind; retryable: boolean } {
  if (status === 401) return { kind: "unauthorized", retryable: false };
  if (status === 403) return { kind: "forbidden", retryable: false };
  if (status === 413) return { kind: "validation", retryable: false };
  if (status === 429) return { kind: "rate_limited", retryable: true };
  if (status === 500 || status === 502 || status === 503 || status === 529) return { kind: "upstream", retryable: true };
  return { kind: "unexpected", retryable: false };
}

/** Fails at creation when the model name or the key is missing, not at the first call. */
export function createAnthropicLlm(config: AnthropicConfig): Result<Llm> {
  if (config.apiKey.trim() === "") return err(portError("validation", NAME, "the API key is missing"));
  if (config.model.trim() === "") return err(portError("validation", NAME, "the model name is missing"));
  const doFetch = config.fetch ?? globalThis.fetch;
  const url = `${config.baseUrl ?? ANTHROPIC_BASE_URL}/v1/messages`;

  async function run(input: LlmInput): Promise<Result<LlmReply>> {
    const parsed = LlmInputSchema.safeParse(input);
    if (!parsed.success) return err(portError("validation", NAME, "the input is not valid"));
    const { system, prompt, maxOutputTokens, timeoutMs } = parsed.data;

    let response: Response;
    try {
      response = await doFetch(url, {
        method: "POST",
        headers: { "x-api-key": config.apiKey, "anthropic-version": ANTHROPIC_VERSION, "content-type": "application/json" },
        body: JSON.stringify({
          model: config.model,
          max_tokens: maxOutputTokens,
          ...(system ? { system } : {}),
          messages: [{ role: "user", content: prompt }],
        }),
        signal: AbortSignal.timeout(timeoutMs),
      });
    } catch (thrown) {
      return err(portError("network", NAME, `could not reach the model provider (${thrown instanceof Error ? thrown.name : "error"})`, { retryable: true }));
    }

    if (!response.ok) {
      const { kind, retryable } = kindForStatus(response.status);
      return err(portError(kind, NAME, `the model provider answered ${response.status}`, { retryable }));
    }

    try {
      const body = asJson(await response.json());
      const blocks = Array.isArray(body.content) ? body.content : [];
      const text = blocks
        .map((b) => asJson(b))
        .filter((b) => b.type === "text" && typeof b.text === "string")
        .map((b) => b.text as string)
        .join("");
      if (text === "") return err(portError("upstream", NAME, "the model provider answered with no text"));
      const usage = asJson(body.usage);
      const count = (v: unknown): number => (typeof v === "number" && Number.isInteger(v) && v >= 0 ? v : 0);
      return ok({
        text,
        model: typeof body.model === "string" && body.model !== "" ? body.model : config.model,
        usage: { inputTokens: count(usage.input_tokens), outputTokens: count(usage.output_tokens) },
      });
    } catch (thrown) {
      if (thrown instanceof SyntaxError) return err(portError("upstream", NAME, "the model provider answered with a body that is not JSON"));
      return err(portError(errorMap.map(thrown), NAME, "the model provider answer could not be read", { cause: thrown }));
    }
  }

  return ok({
    name: "anthropic",

    async complete(input) {
      const started = performance.now();
      const result = await run(input);
      config.logger?.log({
        stripId: "",
        step: `adapter:${NAME}`,
        class: "api",
        phase: "debug",
        source: "api",
        data: {
          model: result.ok ? result.value.model : config.model,
          inputTokens: result.ok ? result.value.usage.inputTokens : 0,
          outputTokens: result.ok ? result.value.usage.outputTokens : 0,
          ms: Math.round(performance.now() - started),
          result: result.ok ? "ok" : result.error.kind,
        },
      });
      return result;
    },
  });
}
