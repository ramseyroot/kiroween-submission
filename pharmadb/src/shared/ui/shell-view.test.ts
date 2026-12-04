import { test } from "node:test";
import assert from "node:assert/strict";
import { ACCOUNT_ITEMS, COPYRIGHT, footerGroups, GUEST_NAV, isActive, navItems, SIGNED_IN_NAV, SOURCE_ERRORS_NOTE } from "./shell-view.ts";

test("navItems: guest and signed-in headers", () => {
  assert.deepEqual(navItems(false).map((i) => i.label), ["Check", "API & services", "Pricing", "Docs"]);
  assert.deepEqual(navItems(true).map((i) => i.label), ["Check", "API keys", "Usage", "Billing", "Docs"]);
});

const active: [string, string, boolean][] = [
  ["/check", "/check", true],
  ["/check?country=GH&q=panadol", "/check", true],
  ["/check/", "/check", true],
  ["/ng", "/check", true],
  ["/gh", "/check", true],
  ["/", "/check", false],
  ["/keys", "/check", false],
  ["/keys", "/keys", true],
  ["/keysmith", "/keys", false],
  ["/docs#errors", "/docs", true],
  ["/", "/", true],
  ["/pricing", "/", false],
];
for (const [path, href, want] of active) {
  test(`isActive(${JSON.stringify(path)}, ${JSON.stringify(href)}) is ${want}`, () => assert.equal(isActive(path, href), want));
}

test("footerGroups: three groups, registers from the country list, register sites marked external", () => {
  const groups = footerGroups();
  assert.deepEqual(groups.map((g) => g.title), ["Product", "Developers", "Registers"]);
  const registers = groups[2]!.links;
  assert.ok(registers.some((l) => l.href === "/ng"));
  assert.ok(registers.some((l) => l.href === "/gh"));
  assert.ok(registers.filter((l) => l.external).every((l) => l.href.startsWith("http")));
});

test("copy: footer line and source-errors note", () => {
  assert.equal(COPYRIGHT, "© 2026 PharmaDB · Not medical advice");
  assert.match(SOURCE_ERRORS_NOTE, /errors included/);
});

test("copy: no safety verdict words anywhere in the shell", () => {
  const text = JSON.stringify([GUEST_NAV, SIGNED_IN_NAV, ACCOUNT_ITEMS, footerGroups(), COPYRIGHT, SOURCE_ERRORS_NOTE]).toLowerCase();
  for (const word of ["safe", "genuine", "authentic", "fake"]) assert.ok(!text.includes(word), word);
});
