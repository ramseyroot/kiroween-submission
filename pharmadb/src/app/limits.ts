// The plan limits of one account, for the pages. The app composes features, so the usage page gets numbers from here
// instead of importing billing (rule R42). It uses the same `limitsFor` part the API pipeline uses (src/app/api.ts).

import type { Principal } from "../lib/principal.ts";
import { features } from "./features.ts";
import { getRuntime } from "./runtime.ts";

export type PlanLimits = { perMinute: number; perMonth: number | null };

/**
 * The signed-in account's limits, or null when nobody is signed in, no feature sets limits, or the read fails. A
 * monthly limit too large to be a real cap is given as null, so the page shows the total without a bar.
 */
export async function planLimits(principal: Principal): Promise<PlanLimits | null> {
  if (principal.kind === "anonymous") return null;
  const limitsFor = features.map((f) => f.api?.limitsFor).find((x) => x !== undefined);
  if (!limitsFor) return null;
  const runtime = await getRuntime();
  const result = await limitsFor(principal.accountId, runtime.ports);
  if (!result.ok) return null;
  const { perMinute, perMonth } = result.value;
  return { perMinute, perMonth: Number.isFinite(perMonth) && perMonth < Number.MAX_SAFE_INTEGER ? perMonth : null };
}
