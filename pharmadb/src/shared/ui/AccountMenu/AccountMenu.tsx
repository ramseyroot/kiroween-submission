import { ACCOUNT_ITEMS, isActive } from "../shell-view.ts";

export type PlanSummary = { name: string; perMinute: number; perMonth: number };

const n = (v: number) => v.toLocaleString("en-US");

/**
 * The developer area's menu: API keys, Usage, Billing, Docs, and the current plan on desktop. On phones it is a tab
 * row that scrolls inside its own box. `active` is the page's own path, which the page knows.
 */
export function AccountMenu({ active, plan }: { active: string; plan?: PlanSummary | null }) {
  const links = ACCOUNT_ITEMS.map((i) => (
    <a key={i.href} href={i.href} aria-current={isActive(active, i.href) ? "page" : undefined}>
      {i.label}
    </a>
  ));
  return (
    <>
      <nav className="tabrow show-sm" aria-label="Account">
        {links}
      </nav>
      <aside className="hide-sm stack" aria-label="Account">
        <nav className="side-menu">{links}</nav>
        {plan ? (
          <div className="panel-sunk stack-sm">
            <p className="label">Current plan</p>
            <p style={{ fontWeight: 600, fontSize: 18 }}>{plan.name}</p>
            <p className="small muted num">
              {n(plan.perMinute)}/min · {n(plan.perMonth)}/month
            </p>
            <a href="/billing" className="small">
              Change plan
            </a>
          </div>
        ) : null}
      </aside>
    </>
  );
}
