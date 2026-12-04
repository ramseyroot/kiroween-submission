import { defineStrip } from "../../../lib/strip.ts";
import { listMonthOfUsage } from "../steps/db/usage.listMonthOf.ts";
import { parseMonth } from "../steps/pure/usage.parseMonth.ts";
import { summarizeUsage } from "../steps/pure/usage.summarize.ts";

/**
 * usage.monthOf: what the caller used in a chosen month, by endpoint (the usage page's month picker).
 *
 * Trigger:     the usage page renders with `?month=`, input `{ principal, month }`.
 * End states:  success    -> `{ month, total, byEndpoint }`. A month with no requests has total 0.
 *              user error -> a toast: a month not like 2026-12, or not signed in.
 *              internal   -> a generic message with the stripId as a reference.
 * Side effects: none. `usage.month` stays as it is, because the API quota uses it.
 */
export const monthOf = defineStrip({
  name: "usage.monthOf",
  budget: { reads: ["usage_counters"], writes: [], storage: [] },
  steps: [parseMonth, listMonthOfUsage, summarizeUsage],
  invalidates: [],
  routing: {
    "pure.usage.parseMonth": { validation: "toast" },
    "db.usage.listMonthOf": { unauthorized: "toast", network: "retry:2" },
    "*": "abort",
  },
});
