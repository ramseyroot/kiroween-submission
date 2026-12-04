import { currencyNote, planRows, priceView } from "../billing-view.ts";
import type { Currency, PlanLike } from "../billing-view.ts";

const CTA: Record<string, { label: string; href: string }> = {
  "No key": { label: "Check a product", href: "/check" },
};

function ctaFor(column: string, plan?: PlanLike): { label: string; href: string } {
  if (!plan) return CTA[column] ?? { label: "Check a product", href: "/check" };
  return plan.priceMinor === 0 ? { label: "Get API key", href: "/signup" } : { label: `Choose ${plan.name}`, href: "/billing" };
}

/** The plan table: No key, then one column per stored plan. On phones it scrolls inside its own box. */
export function PricingTable({ plans, currency, anonymousPerMinute }: { plans: readonly PlanLike[]; currency: Currency; anonymousPerMinute: number }) {
  const t = planRows(plans, currency, anonymousPerMinute);
  const notes = plans.map((p) => priceView(p, currency).note).filter((n): n is string => n !== null);
  const conv = currencyNote(currency);
  return (
    <div className="stack-sm">
      <div className="table-box">
        <table className="data" style={{ minWidth: 560 }}>
          <caption className="sr">Plans and limits</caption>
          <thead>
            <tr>
              <th scope="col">
                <span className="sr">Feature</span>
              </th>
              {t.columns.map((c) => (
                <th key={c} scope="col" style={{ fontSize: 14, fontFamily: "var(--sans)", textTransform: "none", letterSpacing: 0, color: "var(--ink)", fontWeight: 600 }}>
                  {c}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {t.rows.map((r) => (
              <tr key={r.label}>
                <th scope="row" style={{ fontFamily: "var(--sans)", textTransform: "none", letterSpacing: 0, fontSize: 15, color: "var(--ink2)", fontWeight: 400 }}>
                  {r.label}
                </th>
                {r.cells.map((cell, i) => (
                  <td key={i} className={/\d/.test(cell) ? "num" : undefined}>
                    {cell}
                  </td>
                ))}
              </tr>
            ))}
            <tr>
              <td />
              {t.columns.map((c, i) => {
                const cta = ctaFor(c, i === 0 ? undefined : plans[i - 1]);
                return (
                  <td key={c}>
                    <a href={cta.href} className={i === t.columns.length - 1 ? "btn btn-primary" : "btn"}>
                      {cta.label}
                    </a>
                  </td>
                );
              })}
            </tr>
          </tbody>
        </table>
      </div>
      {[conv, ...notes].filter(Boolean).map((n) => (
        <p key={n} className="small muted">
          {n}
        </p>
      ))}
    </div>
  );
}
