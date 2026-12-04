// Maps D1 failures to ErrorKind. D1 throws an Error whose message starts with "D1_ERROR:" and ends with the SQLite
// result name, for example "D1_ERROR: UNIQUE constraint failed: users.email: SQLITE_CONSTRAINT". Network and
// overload failures have no SQLite name and use these texts: "Network connection lost", "timed out", "overloaded".
//
// Choices:
// - NOT NULL violation: validation. The adapter checks required fields first, so this only fires if a record
//   reaches the table without that check.
// - Unique, primary key or other constraint failure: conflict. The write clashes with stored data.
// - Network, timeout, overload and reset: network. The failure is transient, so a retry can work.
// - Everything else, including a missing table or bad SQL: unexpected (the fallback).

import { createErrorMap } from "../../../lib/error-map.ts";
import type { ErrorRule } from "../../../lib/error-map.ts";

const text = (thrown: unknown): string => (thrown instanceof Error ? thrown.message : typeof thrown === "string" ? thrown : "");

const rules: ErrorRule[] = [
  { name: "d1 not null constraint", when: (t) => /NOT NULL constraint failed/i.test(text(t)), kind: "validation" },
  { name: "d1 unique, primary key or other constraint", when: (t) => /constraint failed|SQLITE_CONSTRAINT/i.test(text(t)), kind: "conflict" },
  { name: "d1 network, timeout or overload", when: (t) => /network connection lost|timed out|timeout|overloaded|temporarily unavailable|reset/i.test(text(t)), kind: "network" },
];

export const errorMap = createErrorMap(rules, "unexpected");
