import { connection } from "next/server.js";
import type { Principal } from "../../lib/principal.ts";
import { runStrip } from "../../lib/strip.ts";
import { toPublicResult, viewStateOf } from "../../shared/ui/view-state.ts";
import { AccountMenu } from "../../shared/ui/AccountMenu/AccountMenu.tsx";
import { getRuntime } from "../../app/runtime.ts";
import { monthOf } from "./strips/usage.monthOf.strip.ts";
import { UsagePanel } from "./ui/UsagePanel/UsagePanel.tsx";
import { isCurrentMonth, monthOptions, monthParam } from "./ui/usage-view.ts";

/** What the route stub passes: the plan's limits come from the app, so this feature does not import billing. */
export type UsageLimits = { perMinute: number; perMonth: number | null } | null;

/**
 * The usage page. The route stub passes the principal, the plan's limits and the address, so the feature does not
 * need to know about sessions or plans. The month comes from `?month=`, else the current month (UTC).
 */
export async function UsagePage({
  principal,
  limits = null,
  searchParams,
}: {
  principal: Principal;
  limits?: UsageLimits;
  searchParams?: Promise<Record<string, string | string[] | undefined>>;
}) {
  await connection();
  const runtime = await getRuntime();
  const now = new Date(runtime.ports.clock.now());
  const month = monthParam((await searchParams) ?? {}, now);
  const result = await runStrip(monthOf, runtime.ports, { principal, month });
  return (
    <div className="wrap">
      <div className="split aside" style={{ padding: "32px 0 0" }}>
        <AccountMenu active="/usage" />
        <div className="stack" style={{ gap: 24, minWidth: 0 }}>
          <div className="stack-sm">
            <h1>Usage</h1>
            <p className="muted">Requests made with your keys or while signed in, counted per month in UTC.</p>
          </div>
          <UsagePanel
            usage={viewStateOf(toPublicResult(result), (u) => u.total === 0)}
            month={month}
            months={monthOptions(now)}
            perMonth={limits?.perMonth ?? null}
            current={isCurrentMonth(month, now)}
            signedIn={principal.kind !== "anonymous"}
          />
        </div>
      </div>
    </div>
  );
}
