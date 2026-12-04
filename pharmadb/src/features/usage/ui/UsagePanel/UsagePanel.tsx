import type { UsageMonth } from "../../domain.ts";
import { Toast } from "../../../../shared/ui/Toast/Toast.tsx";
import type { ViewState } from "../../../../shared/ui/view-state.ts";
import { EMPTY_TEXT, endpointLabel, fmt, monthLabel, NOT_FOUND_NOTE, percentUsed, requestsLeft, resetDate, totalRow } from "../usage-view.ts";

export type UsagePanelProps = {
  /** The chosen month's usage by endpoint: from the usage.monthOf strip. */
  usage: ViewState<UsageMonth>;
  /** The month asked for, as in the address (`2026-12`). */
  month: string;
  /** The months the picker offers, newest first. */
  months: readonly { value: string; label: string }[];
  /** The plan's monthly limit, or null when there is none to show. */
  perMonth?: number | null;
  /** True when `month` is the current month: then requests left and the reset date apply. */
  current?: boolean;
  /** False when nobody is signed in. */
  signedIn?: boolean;
};

function NotSignedIn({ children }: { children?: React.ReactNode }) {
  return (
    <div className="panel stack" style={{ maxWidth: 560 }}>
      <h2 style={{ fontSize: 20 }}>Log in to continue</h2>
      <p className="muted">Usage belongs to your account. Log in, or create a free account to get an API key.</p>
      {children}
      <div className="row">
        <a href="/login" className="btn btn-primary">
          Log in
        </a>
        <a href="/signup" className="btn">
          Create an account
        </a>
      </div>
    </div>
  );
}

/** A GET form, so choosing a month works without JavaScript and the month stays in the address. */
function MonthPicker({ month, months }: { month: string; months: UsagePanelProps["months"] }) {
  const known = months.some((m) => m.value === month);
  return (
    <form method="get" action="/usage" className="row" style={{ gap: 8, alignItems: "flex-end" }}>
      <div style={{ minWidth: 0 }}>
        <label htmlFor="usage-month" className="field-label">
          Month
        </label>
        <select id="usage-month" name="month" className="field" defaultValue={month} style={{ width: "auto", minWidth: 200 }}>
          {known ? null : <option value={month}>{month}</option>}
          {months.map((m) => (
            <option key={m.value} value={m.value}>
              {m.label} ({m.value})
            </option>
          ))}
        </select>
      </div>
      <button type="submit" className="btn">
        Show
      </button>
    </form>
  );
}

function Summary({ month, total, perMonth, current }: { month: string; total: number; perMonth: number | null; current: boolean }) {
  const pct = percentUsed(total, perMonth);
  const left = requestsLeft(total, perMonth);
  const reset = resetDate(month);
  return (
    <section className="panel stack-sm" aria-labelledby="usage-total">
      <p className="label">Requests in {monthLabel(month)}</p>
      <p id="usage-total" className="num" style={{ fontSize: 32, fontWeight: 600, lineHeight: 1.1 }}>
        {fmt(total)}
        {perMonth !== null ? <span className="muted" style={{ fontSize: 18, fontWeight: 400 }}> / {fmt(perMonth)}</span> : null}
      </p>
      {pct !== null ? (
        <>
          <div className="bar" role="progressbar" aria-label="Share of the monthly limit used" aria-valuemin={0} aria-valuemax={100} aria-valuenow={pct}>
            <span style={{ width: `${pct}%` }} />
          </div>
          <p className="small muted num">
            {pct}% of the monthly limit
            {current && left !== null ? ` · ${fmt(left)} requests left` : ""}
            {current && reset ? ` · resets ${reset}` : ""}
          </p>
        </>
      ) : (
        <p className="small muted">{current && reset ? `The count starts again on ${reset}.` : "Your plan sets no monthly limit to compare with."}</p>
      )}
    </section>
  );
}

function EndpointTable({ rows }: { rows: UsageMonth["byEndpoint"] }) {
  const t = totalRow(rows);
  return (
    <div className="table-box">
      <table className="data">
        <caption className="sr">Requests by endpoint</caption>
        <thead>
          <tr>
            <th scope="col">Endpoint</th>
            <th scope="col" className="n">
              OK
            </th>
            <th scope="col" className="n">
              Client errors
            </th>
            <th scope="col" className="n">
              Server errors
            </th>
            <th scope="col" className="n">
              Total
            </th>
          </tr>
        </thead>
        <tbody>
          {rows.map((r) => {
            const e = endpointLabel(r.endpoint);
            return (
              <tr key={r.endpoint}>
                <th scope="row" style={{ textTransform: "none", letterSpacing: 0, fontFamily: "inherit", fontSize: 15, color: "var(--ink)", fontWeight: 600, whiteSpace: "normal", minWidth: 120 }}>
                  {e.label}
                  {e.path ? (
                    <span className="mono small muted hide-sm" style={{ display: "block", fontWeight: 400 }}>
                      {e.path}
                    </span>
                  ) : null}
                </th>
                <td className="n">{fmt(r.ok)}</td>
                <td className="n">{fmt(r.clientError)}</td>
                <td className="n">{fmt(r.serverError)}</td>
                <td className="n">{fmt(r.total)}</td>
              </tr>
            );
          })}
        </tbody>
        <tfoot>
          <tr>
            <th scope="row" style={{ textTransform: "none", letterSpacing: 0, fontFamily: "inherit", fontSize: 15, color: "var(--ink)", fontWeight: 600, borderTop: "2px solid var(--ink)" }}>
              Total
            </th>
            <td className="n">{fmt(t.ok)}</td>
            <td className="n">{fmt(t.clientError)}</td>
            <td className="n">{fmt(t.serverError)}</td>
            <td className="n">{fmt(t.total)}</td>
          </tr>
        </tfoot>
      </table>
    </div>
  );
}

/** Receives Result-shaped props only. It does not import or call a strip. */
export function UsagePanel({ usage, month, months, perMonth = null, current = false, signedIn = true }: UsagePanelProps) {
  if (!signedIn) {
    return <NotSignedIn>{usage.status === "error" ? <Toast display={usage.display} /> : null}</NotSignedIn>;
  }
  return (
    <div className="stack" style={{ gap: 24 }}>
      <MonthPicker month={month} months={months} />
      {usage.status === "loading" ? <p className="muted" aria-busy="true">Loading usage…</p> : null}
      {usage.status === "error" ? <Toast display={usage.display} /> : null}
      {usage.status === "empty" ? (
        <>
          <Summary month={month} total={0} perMonth={perMonth} current={current} />
          <p className="note">{EMPTY_TEXT}</p>
        </>
      ) : null}
      {usage.status === "ready" ? (
        <>
          <Summary month={usage.value.month} total={usage.value.total} perMonth={perMonth} current={current} />
          <section className="stack-sm" aria-labelledby="by-endpoint">
            <h2 id="by-endpoint" style={{ fontSize: 20 }}>
              By endpoint
            </h2>
            <EndpointTable rows={usage.value.byEndpoint} />
            <p className="small muted">{NOT_FOUND_NOTE}</p>
          </section>
        </>
      ) : null}
    </div>
  );
}
