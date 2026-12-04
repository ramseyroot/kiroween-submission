// One live call to the model provider (llm-port design 9). Run it with `pnpm llm:smoke`.
// It reads ANTHROPIC_API_KEY and LLM_MODEL from the environment, sends one short prompt, and prints the model, the
// token counts and the duration. It never prints the key or the reply. It is not part of `pnpm check`.

import { createAnthropicLlm } from "../src/adapters/llm/anthropic/index.ts";

const apiKey = process.env.ANTHROPIC_API_KEY ?? "";
const model = process.env.LLM_MODEL ?? "";

const created = createAnthropicLlm({ apiKey, model });
if (!created.ok) {
  process.stderr.write(`llm:smoke stopped: ${created.error.message}. Set ANTHROPIC_API_KEY and LLM_MODEL in the shell.\n`);
  process.exit(1);
}

const started = performance.now();
const reply = await created.value.complete({ prompt: "Reply with the single word: ok", maxOutputTokens: 16, timeoutMs: 15_000 });
const ms = Math.round(performance.now() - started);

if (!reply.ok) {
  process.stderr.write(`llm:smoke failed: ${reply.error.kind} (retryable: ${reply.error.retryable}): ${reply.error.message}\n`);
  process.exit(1);
}
process.stdout.write(`llm:smoke ok: model ${reply.value.model}, ${reply.value.usage.inputTokens} tokens in, ${reply.value.usage.outputTokens} tokens out, ${ms} ms\n`);
