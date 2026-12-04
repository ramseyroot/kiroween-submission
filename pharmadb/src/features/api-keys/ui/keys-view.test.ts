import { test } from "node:test";
import assert from "node:assert/strict";
import {
  canChange,
  dateText,
  DEFAULT_EXPIRY,
  EMPTY_TEXT,
  EXPIRY_CHOICES,
  expiryDays,
  expiryText,
  lastUsedText,
  maskedKey,
  REVOKED_TEXT,
  SHOW_ONCE_WARNING,
  showOnceTitle,
  stateBadge,
} from "./keys-view.ts";
import type { ExpiryChoice } from "./keys-view.ts";

test("expiryDays sends what the create step expects", () => {
  const rows: [ExpiryChoice, string, string][] = [
    ["30", "", "30"],
    ["90", "12", "90"],
    ["365", "", "365"],
    ["never", "40", ""],
    ["custom", " 45 ", "45"],
    ["custom", "", ""],
    ["custom", "400", "400"],
  ];
  for (const [choice, custom, want] of rows) assert.equal(expiryDays(choice, custom), want, `${choice} ${custom}`);
});

test("expiry choices: 30, 90, 365, custom and never, default 90", () => {
  assert.deepEqual(EXPIRY_CHOICES.map((c) => c.value).sort(), ["30", "365", "90", "custom", "never"]);
  assert.equal(EXPIRY_CHOICES[0]!.value, DEFAULT_EXPIRY);
});

test("stateBadge tells states apart by shape", () => {
  const rows: [string, string, string][] = [
    ["active", "Active", "solid"],
    ["expired", "Expired", "outline"],
    ["revoked", "Revoked", "struck"],
    ["other", "Unknown", "dashed"],
  ];
  for (const [state, label, shape] of rows) assert.deepEqual(stateBadge(state), { label, shape });
});

test("dates in UTC, with words for none", () => {
  const rows: [string | null, string, string, string][] = [
    ["2026-11-24T23:30:00.000Z", "24 Nov 2026", "24 Nov 2026", "24 Nov 2026"],
    [null, "—", "Never used", "No expiry"],
    ["not a date", "—", "Never used", "No expiry"],
  ];
  for (const [iso, d, used, exp] of rows) {
    assert.equal(dateText(iso), d);
    assert.equal(lastUsedText(iso), used);
    assert.equal(expiryText(iso), exp);
  }
});

test("maskedKey shows the prefix only; only active keys change", () => {
  assert.equal(maskedKey("a1b2c3d4"), "sk_a1b2c3d4_…");
  assert.equal(canChange("active"), true);
  assert.equal(canChange("revoked"), false);
  assert.equal(canChange("expired"), false);
});

test("show-once titles", () => {
  assert.equal(showOnceTitle("created"), "Your new key");
  assert.match(showOnceTitle("rotated"), /old one is revoked/);
});

test("no banned words in the page's texts", () => {
  const all = [SHOW_ONCE_WARNING, REVOKED_TEXT, EMPTY_TEXT, ...EXPIRY_CHOICES.map((c) => c.label)].join(" ").toLowerCase();
  for (const w of ["safe", "genuine", "authentic", "fake"]) assert.equal(all.includes(w), false, w);
});
