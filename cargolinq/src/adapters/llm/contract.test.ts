// Contract suite for the Llm port. Each adapter's test supplies a harness with an input that works for it.

import assert from "node:assert/strict";
import { test } from "node:test";
import type { Llm, LlmInput } from "../../ports/llm.ts";

export type LlmHarness = {
  llm: Llm;
  /** An input the adapter answers successfully. */
  goodInput: LlmInput;
  /** Secrets that must never appear in an error message. */
  secrets: string[];
};
export type MakeLlm = () => LlmHarness;

export function runLlmContract(name: string, make: MakeLlm): void {
  test(`${name}: the name is set`, () => {
    assert.equal(typeof make().llm.name, "string");
    assert.ok(make().llm.name.length > 0);
  });

  test(`${name}: a good call returns text, a model and whole token counts`, async () => {
    const { llm, goodInput } = make();
    const r = await llm.complete(goodInput);
    assert.equal(r.ok, true, JSON.stringify(r));
    if (r.ok) {
      assert.equal(typeof r.value.text, "string");
      assert.ok(r.value.model.length > 0);
      assert.ok(Number.isInteger(r.value.usage.inputTokens) && r.value.usage.inputTokens >= 0);
      assert.ok(Number.isInteger(r.value.usage.outputTokens) && r.value.usage.outputTokens >= 0);
    }
  });

  test(`${name}: the timeout may be left out`, async () => {
    const { llm, goodInput } = make();
    const { timeoutMs: _unused, ...withoutTimeout } = goodInput;
    const r = await llm.complete(withoutTimeout);
    assert.equal(r.ok, true, JSON.stringify(r));
  });

  const bad: Array<[string, (good: LlmInput) => LlmInput]> = [
    ["an empty prompt", (g) => ({ ...g, prompt: "" })],
    ["an empty system text", (g) => ({ ...g, system: "" })],
    ["zero output tokens", (g) => ({ ...g, maxOutputTokens: 0 })],
    ["a negative output size", (g) => ({ ...g, maxOutputTokens: -5 })],
    ["a fractional output size", (g) => ({ ...g, maxOutputTokens: 10.5 })],
    ["a zero timeout", (g) => ({ ...g, timeoutMs: 0 })],
    ["a fractional timeout", (g) => ({ ...g, timeoutMs: 1.5 })],
  ];
  for (const [label, change] of bad) {
    test(`${name}: ${label} is a validation error`, async () => {
      const { llm, goodInput } = make();
      const r = await llm.complete(change(goodInput));
      assert.equal(r.ok, false);
      if (!r.ok) assert.equal(r.error.kind, "validation");
    });
  }

  test(`${name}: an error never contains a secret`, async () => {
    const { llm, goodInput, secrets } = make();
    const r = await llm.complete({ ...goodInput, prompt: "" });
    assert.equal(r.ok, false);
    if (!r.ok) {
      const text = JSON.stringify(r.error) + r.error.message;
      for (const secret of secrets) assert.equal(text.includes(secret), false);
    }
  });
}
