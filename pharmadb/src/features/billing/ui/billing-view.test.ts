import assert from "node:assert/strict";
import { test } from "node:test";
import { CANCEL_TEXT, currencyNote, money, parseCurrency, planAction, planRows, priceView, PRICING_ANSWERS } from "./billing-view.ts";

const free = { id: "free", name: "Free", priceMinor: 0, currency: "NGN", perMinute: 60, perMonth: 1_000 };
const proNgn = { id: "pro", name: "Pro", priceMinor: 500_000, currency: "NGN", perMinute: 600, perMonth: 100_000 };
const proUsd = { ...proNgn, priceMinor: 1_900, currency: "USD" };

const currencies: [Record<string, string | string[] | undefined>, string][] = [
  [{}, "USD"],
  [{ currency: "ghs" }, "GHS"],
  [{ currency: ["NGN", "USD"] }, "NGN"],
  [{ currency: "EUR" }, "USD"],
];
for (const [params, want] of currencies) {
  test(`parseCurrency(${JSON.stringify(params)}) is ${want}`, () => assert.equal(parseCurrency(params), want));
}

test("money: minor units with a symbol", () => {
  assert.equal(money(500_000, "NGN"), "₦5,000");
  assert.equal(money(1_950, "USD"), "$19.50");
  assert.equal(money(2_000, "GHS"), "GH₵20");
});

const prices: [typeof free, "USD" | "NGN" | "GHS", { amount: string; note: string | null }][] = [
  [free, "USD", { amount: "$0", note: null }],
  [free, "GHS", { amount: "GH₵0", note: null }],
  [proNgn, "USD", { amount: "[USD price]", note: "The USD price is not set yet." }],
  [proNgn, "NGN", { amount: "₦5,000", note: "Price as stored. Prices are set in USD." }],
  [proNgn, "GHS", { amount: "—", note: "Converted from USD. The GHS price shows once the USD price and the exchange rate are set." }],
  [proUsd, "USD", { amount: "$19", note: null }],
  [proUsd, "NGN", { amount: "—", note: "Converted from USD. The NGN price shows once the USD price and the exchange rate are set." }],
];
for (const [plan, cur, want] of prices) {
  test(`priceView(${plan.currency} ${plan.priceMinor}, ${cur})`, () => assert.deepEqual(priceView(plan, cur), want));
}

test("currencyNote: only for a currency other than USD", () => {
  assert.equal(currencyNote("USD"), null);
  assert.match(currencyNote("NGN") ?? "", /set in USD/);
});

test("planRows: the brief's table, with a No key column and Not set for the keyless monthly cap", () => {
  const t = planRows([free, proNgn], "USD", 20);
  assert.deepEqual(t.columns, ["No key", "Free", "Pro"]);
  assert.deepEqual(
    t.rows.map((r) => [r.label, ...r.cells]),
    [
      ["Price / month", "$0", "$0", "[USD price]"],
      ["Requests per minute", "20 per address", "60", "600"],
      ["Requests per month", "Not set", "1,000", "100,000"],
      ["Lookup by reg. number", "Not included", "Included", "Included"],
      ["Usage dashboard", "Not included", "Included", "Included"],
    ],
  );
});

test("planAction: current, upgrade to a dearer plan, switch to a cheaper one", () => {
  assert.equal(planAction("free", free, 0), "Current plan");
  assert.equal(planAction("free", proNgn, 0), "Upgrade");
  assert.equal(planAction("pro", free, 500_000), "Switch");
});

test("copy: the two answers and the cancel text, no verdict words", () => {
  assert.equal(PRICING_ANSWERS.length, 2);
  assert.match(PRICING_ANSWERS[0]!.a, /429/);
  assert.match(CANCEL_TEXT, /drop to Free/);
  const text = JSON.stringify([PRICING_ANSWERS, CANCEL_TEXT]).toLowerCase();
  for (const w of ["safe", "genuine", "fake"]) assert.ok(!text.includes(w), w);
});
