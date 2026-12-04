import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { test } from "node:test";
import { createFixedClock } from "../../clock/fixed/index.ts";
import { createMemoryLogger } from "../../logger/memory/index.ts";
import { runLlmContract } from "../contract.test.ts";
import { errorMap } from "./errors.ts";
import { ANTHROPIC_VERSION, createAnthropicLlm, kindForStatus } from "./index.ts";
import type { AnthropicConfig } from "./index.ts";

const KEY = "sk-test-secret-key-123";
const MODEL = "claude-test-model";
const fixture = (name: string): string => readFileSync(new URL(`./fixtures/${name}`, import.meta.url), "utf8").trim();

type Call = { url: string; headers: Record<string, string>; body: Record<string, unknown> };

/** A fake fetch that answers from a queue (the last answer repeats), and remembers what it was asked. */
function fakeFetch(answers: Array<{ status: number; body: string }>) {
  const calls: Call[] = [];
  const f = (async (url: string | URL | Request, init?: RequestInit) => {
    const a = answers.length > 1 ? answers.shift()! : answers[0]!;
    calls.push({ url: String(url), headers: init?.headers as Record<string, string>, body: JSON.parse(String(init?.body)) as Record<string, unknown> });
    return new Response(a.body, { status: a.status });
  }) as typeof fetch;
  return { f, calls };
}

const good = { status: 200, body: fixture("message.success.json") };
const make = (answers = [good], extra: Partial<AnthropicConfig> = {}) => {
  const { f, calls } = fakeFetch(answers);
  const created = createAnthropicLlm({ apiKey: KEY, model: MODEL, fetch: f, ...extra });
  assert.equal(created.ok, true);
  if (!created.ok) throw new Error("not created");
  return { llm: created.value, calls };
};
const input = { prompt: "40 boxes of tyres to Kumasi", maxOutputTokens: 100 };

runLlmContract("llm/anthropic", () => ({
  llm: make().llm,
  goodInput: { prompt: "40 boxes of tyres to Kumasi", maxOutputTokens: 100, timeoutMs: 5000 },
  secrets: [KEY],
}));

test("llm/anthropic: a good reply gives the text, the model and the token counts", async () => {
  const r = await make().llm.complete(input);
  assert.deepEqual(r, { ok: true, value: { text: '{"cargo":"tyres"}', model: MODEL, usage: { inputTokens: 21, outputTokens: 7 } } });
});

test("llm/anthropic: the request has the right url, headers and body, and the key only in the header", async () => {
  const { llm, calls } = make();
  await llm.complete({ ...input, system: "Return JSON." });
  const call = calls[0]!;
  assert.equal(call.url, "https://api.anthropic.com/v1/messages");
  assert.equal(call.headers["x-api-key"], KEY);
  assert.equal(call.headers["anthropic-version"], ANTHROPIC_VERSION);
  assert.deepEqual(call.body, { model: MODEL, max_tokens: 100, system: "Return JSON.", messages: [{ role: "user", content: input.prompt }] });
  assert.equal(JSON.stringify(call.body).includes(KEY), false);
});

test("llm/anthropic: no system text means no system field", async () => {
  const { llm, calls } = make();
  await llm.complete(input);
  assert.equal("system" in calls[0]!.body, false);
});

test("llm/anthropic: a missing key or model fails at creation, not at the first call", () => {
  assert.equal(createAnthropicLlm({ apiKey: "", model: MODEL }).ok, false);
  assert.equal(createAnthropicLlm({ apiKey: "  ", model: MODEL }).ok, false);
  const noModel = createAnthropicLlm({ apiKey: KEY, model: "" });
  assert.equal(noModel.ok, false);
  if (!noModel.ok) {
    assert.equal(noModel.error.kind, "validation");
    assert.equal(noModel.error.message.includes(KEY), false);
  }
});

// The error table, one test per row (design 5).
const table: Array<[number, string, boolean]> = [
  [401, "unauthorized", false],
  [403, "forbidden", false],
  [400, "unexpected", false],
  [404, "unexpected", false],
  [413, "validation", false],
  [429, "rate_limited", true],
  [500, "upstream", true],
  [502, "upstream", true],
  [503, "upstream", true],
  [529, "upstream", true],
  [418, "unexpected", false],
];
for (const [status, kind, retryable] of table) {
  test(`llm/anthropic: HTTP ${status} maps to ${kind}, retryable ${retryable}, with no provider text in the message`, async () => {
    const r = await make([{ status, body: fixture("error.json") }]).llm.complete(input);
    assert.equal(r.ok, false);
    if (!r.ok) {
      assert.equal(r.error.kind, kind);
      assert.equal(r.error.retryable, retryable);
      assert.equal(r.error.message.includes("PROVIDER-TEXT-MUST-NOT-LEAK"), false);
      assert.equal(JSON.stringify(r.error).includes(KEY), false);
    }
    assert.deepEqual(kindForStatus(status), { kind, retryable });
  });
}

test("llm/anthropic: no connection is a retryable network error", async () => {
  const failing = (async () => {
    throw new TypeError("fetch failed");
  }) as typeof fetch;
  const created = createAnthropicLlm({ apiKey: KEY, model: MODEL, fetch: failing });
  assert.equal(created.ok, true);
  const r = created.ok ? await created.value.complete(input) : null;
  assert.equal(r?.ok, false);
  if (r && !r.ok) {
    assert.equal(r.error.kind, "network");
    assert.equal(r.error.retryable, true);
  }
});

test("llm/anthropic: a call that outlasts timeoutMs is stopped and is a retryable network error", async () => {
  const slow = ((_url: string | URL | Request, init?: RequestInit) =>
    new Promise<Response>((_resolve, reject) => {
      init?.signal?.addEventListener("abort", () => reject(init.signal?.reason));
    })) as typeof fetch;
  const created = createAnthropicLlm({ apiKey: KEY, model: MODEL, fetch: slow });
  assert.equal(created.ok, true);
  const r = created.ok ? await created.value.complete({ ...input, timeoutMs: 20 }) : null;
  assert.equal(r?.ok, false);
  if (r && !r.ok) {
    assert.equal(r.error.kind, "network");
    assert.equal(r.error.retryable, true);
  }
});

test("llm/anthropic: a reply with no text is an upstream error that is not retryable", async () => {
  const r = await make([{ status: 200, body: fixture("message.no-text.json") }]).llm.complete(input);
  assert.equal(r.ok, false);
  if (!r.ok) {
    assert.equal(r.error.kind, "upstream");
    assert.equal(r.error.retryable, false);
  }
});

test("llm/anthropic: a 200 reply that is not JSON is an upstream error that is not retryable", async () => {
  const r = await make([{ status: 200, body: "<html>oops</html>" }]).llm.complete(input);
  assert.equal(r.ok, false);
  if (!r.ok) {
    assert.equal(r.error.kind, "upstream");
    assert.equal(r.error.retryable, false);
  }
});

test("llm/anthropic: one log entry per call, with model, tokens, duration and result, and no prompt, reply or key", async () => {
  const clock = createFixedClock();
  const logger = createMemoryLogger({ env: "dev", clock });
  const { llm } = make([good], { logger });
  await llm.complete(input);
  const entries = logger.entries;
  assert.equal(entries.length, 1);
  assert.equal(entries[0]!.step, "adapter:llm/anthropic");
  assert.equal(entries[0]!.data?.model, "claude-test-model");
  assert.equal(entries[0]!.data?.inputTokens, 21);
  assert.equal(entries[0]!.data?.outputTokens, 7);
  assert.equal(entries[0]!.data?.result, "ok");
  assert.equal(typeof entries[0]!.data?.ms, "number");
  const text = JSON.stringify(entries);
  for (const secret of [KEY, input.prompt, "tyres\\\""]) assert.equal(text.includes(secret), false, secret);
});

test("llm/anthropic: a failed call is logged with its error kind", async () => {
  const clock = createFixedClock();
  const logger = createMemoryLogger({ env: "dev", clock });
  await make([{ status: 429, body: fixture("error.json") }], { logger }).llm.complete(input);
  assert.equal(logger.entries[0]!.data?.result, "rate_limited");
});

test("llm/anthropic: unknown failures map to unexpected", () => {
  assert.equal(errorMap.map(new Error("x")), "unexpected");
});
