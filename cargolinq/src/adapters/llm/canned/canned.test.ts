import assert from "node:assert/strict";
import { test } from "node:test";
import { runLlmContract } from "../contract.test.ts";
import { errorMap } from "./errors.ts";
import { CANNED_MODEL, createCannedLlm } from "./index.ts";

const rules = [{ match: "tyres", reply: '{"cargo":"tyres"}' }];

runLlmContract("llm/canned", () => ({
  llm: createCannedLlm(rules),
  goodInput: { prompt: "40 boxes of tyres to Kumasi", maxOutputTokens: 100, timeoutMs: 5000 },
  secrets: [],
}));

test("llm/canned: the same input always gives the same output", async () => {
  const llm = createCannedLlm(rules);
  const input = { system: "Return JSON.", prompt: "tyres to Tamale", maxOutputTokens: 50 };
  const a = await llm.complete(input);
  const b = await llm.complete(input);
  assert.deepEqual(a, b);
  assert.deepEqual(a.ok && a.value, { text: '{"cargo":"tyres"}', model: CANNED_MODEL, usage: { inputTokens: 7, outputTokens: 5 } });
});

test("llm/canned: the first matching rule wins, and a regular expression matches too", async () => {
  const llm = createCannedLlm([
    { match: /^food/, reply: "first" },
    { match: "food", reply: "second" },
  ]);
  const r = await llm.complete({ prompt: "food to Accra", maxOutputTokens: 10 });
  assert.equal(r.ok && r.value.text, "first");
});

test("llm/canned: a prompt that no rule matches is a validation error", async () => {
  const r = await createCannedLlm(rules).complete({ prompt: "drugs to Cape Coast", maxOutputTokens: 10 });
  assert.equal(r.ok, false);
  if (!r.ok) assert.equal(r.error.kind, "validation");
});

test("llm/canned: a fail rule returns the chosen error kind and retry flag", async () => {
  const llm = createCannedLlm([{ match: "slow", fail: "network", retryable: true }, { match: "bad", fail: "unauthorized" }]);
  const slow = await llm.complete({ prompt: "slow call", maxOutputTokens: 10 });
  const bad = await llm.complete({ prompt: "bad call", maxOutputTokens: 10 });
  assert.equal(!slow.ok && slow.error.kind, "network");
  assert.equal(!slow.ok && slow.error.retryable, true);
  assert.equal(!bad.ok && bad.error.kind, "unauthorized");
  assert.equal(!bad.ok && bad.error.retryable, false);
});

test("llm/canned: a rule that throws is mapped to an error, never thrown", async () => {
  const llm = createCannedLlm([{ match: { test: () => { throw new Error("boom"); } } as unknown as RegExp, reply: "x" }]);
  const r = await llm.complete({ prompt: "anything", maxOutputTokens: 10 });
  assert.equal(r.ok, false);
  if (!r.ok) assert.equal(r.error.kind, "unexpected");
});

test("llm/canned: unknown failures map to unexpected", () => {
  assert.equal(errorMap.map(new Error("x")), "unexpected");
});
