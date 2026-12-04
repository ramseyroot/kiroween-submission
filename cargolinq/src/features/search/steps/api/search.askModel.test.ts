import assert from "node:assert/strict";
import { test } from "node:test";
import { err, makeError, ok } from "../../../../lib/result.ts";
import type { Llm, LlmInput } from "../../../../ports/llm.ts";
import { MAX_OUTPUT_TOKENS, MODEL_TIMEOUT_MS, NOTICE_AI_OFF, NOTICE_CAP } from "../../domain.ts";
import { SYSTEM_PROMPT } from "../../prompt.ts";
import { makeTestPorts } from "../../testing.ts";
import { askModel } from "./search.askModel.ts";

const prompted = { accountId: "a1", system: SYSTEM_PROMPT, prompt: "40 boxes of tyres to Kumasi", notice: null };
const answer = '{"cargo":"tyres","vehicle":null,"minKg":null,"region":"Ashanti"}';

test("api.search.askModel: a good answer gives the text and the token counts", async () => {
  const { ports } = await makeTestPorts({ llmRules: [{ match: "tyres", reply: answer }] });
  const r = await askModel.execute(prompted, { stripId: "s", ports });
  assert.equal(r.ok, true, JSON.stringify(r));
  if (r.ok) {
    assert.equal(r.value.text, answer);
    assert.equal(r.value.notice, null);
    assert.ok(r.value.inputTokens > 0 && r.value.outputTokens > 0);
  }
});

test("api.search.askModel: it calls the model with 200 tokens and an 8 second timeout, and sends the prompt as given", async () => {
  const { ports } = await makeTestPorts();
  const seen: LlmInput[] = [];
  const llm: Llm = { name: "spy", complete: async (input) => (seen.push(input), ok({ text: "{}", model: "m", usage: { inputTokens: 1, outputTokens: 1 } })) };
  await askModel.execute(prompted, { stripId: "s", ports: { ...ports, llm } });
  assert.deepEqual(seen, [{ system: SYSTEM_PROMPT, prompt: "40 boxes of tyres to Kumasi", maxOutputTokens: MAX_OUTPUT_TOKENS, timeoutMs: MODEL_TIMEOUT_MS }]);
  assert.equal(MAX_OUTPUT_TOKENS, 200);
  assert.equal(MODEL_TIMEOUT_MS, 8000);
});

test("api.search.askModel: a skipped call does not reach the model, and the earlier notice is kept", async () => {
  const { ports } = await makeTestPorts();
  let calls = 0;
  const llm: Llm = { name: "spy", complete: async () => (calls++, err(makeError("unexpected", "x", "", "should not be called"))) };
  const r = await askModel.execute({ accountId: "a1", system: null, prompt: null, notice: NOTICE_CAP }, { stripId: "s", ports: { ...ports, llm } });
  assert.deepEqual(r, { ok: true, value: { accountId: "a1", text: null, notice: NOTICE_CAP, inputTokens: 0, outputTokens: 0 } });
  assert.equal(calls, 0);
});

for (const kind of ["network", "rate_limited", "upstream", "unauthorized", "unexpected", "validation"] as const) {
  test(`api.search.askModel: a model failure (${kind}) is not an error, it gives no text and the AI-off notice`, async () => {
    const { ports } = await makeTestPorts({ llmRules: [{ match: "tyres", fail: kind }] });
    const r = await askModel.execute(prompted, { stripId: "s", ports });
    assert.deepEqual(r, { ok: true, value: { accountId: "a1", text: null, notice: NOTICE_AI_OFF, inputTokens: 0, outputTokens: 0 } });
  });
}

test("api.search.askModel: an app with no model port gives the AI-off notice and never throws", async () => {
  const { ports } = await makeTestPorts();
  const { llm: _removed, ...withoutModel } = ports;
  const r = await askModel.execute(prompted, { stripId: "s", ports: withoutModel });
  assert.deepEqual(r.ok && [r.value.text, r.value.notice], [null, NOTICE_AI_OFF]);
});

test("api.search.askModel: the prompt and the answer are not written to the log", async () => {
  const { ports, logger } = await makeTestPorts({ llmRules: [{ match: "tyres", reply: answer }] });
  await askModel.execute(prompted, { stripId: "s", ports });
  const text = JSON.stringify(logger.entries);
  assert.equal(text.includes("40 boxes of tyres"), false);
  assert.equal(text.includes("Ashanti"), false);
});
