// The Usage page's decisions as plain functions, so they can be tested without a browser: the month in the address,
// the month list, the share of the plan used, requests left, the reset date, the total row and endpoint names.
// Nothing here imports React.

export type EndpointRow = { endpoint: string; ok: number; clientError: number; serverError: number; total: number };

const MONTHS = ["January", "February", "March", "April", "May", "June", "July", "August", "September", "October", "November", "December"];
const SHORT = MONTHS.map((m) => m.slice(0, 3));

/** `2026-12` of a time, in UTC. */
export function monthKey(d: Date): string {
  return `${d.getUTCFullYear()}-${String(d.getUTCMonth() + 1).padStart(2, "0")}`;
}

type Params = Record<string, string | string[] | undefined>;

/**
 * The month to show: `?month=` as given (the usage.monthOf strip checks it and says what is wrong), or the current
 * month when there is none.
 */
export function monthParam(params: Params, now: Date): string {
  const v = params.month;
  const s = (Array.isArray(v) ? v[0] : v)?.trim() ?? "";
  return s === "" ? monthKey(now) : s.slice(0, 20);
}

/** "December 2026" for `2026-12`; the text as given when it is not a month. */
export function monthLabel(month: string): string {
  const m = /^(\d{4})-(0[1-9]|1[0-2])$/.exec(month);
  return m ? `${MONTHS[Number(m[2]) - 1]} ${m[1]}` : month;
}

/** The last `n` months, newest first, for the month picker. */
export function monthOptions(now: Date, n = 12): { value: string; label: string }[] {
  const out: { value: string; label: string }[] = [];
  for (let i = 0; i < n; i++) {
    const d = new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth() - i, 1));
    const value = monthKey(d);
    out.push({ value, label: monthLabel(value) });
  }
  return out;
}

/** The share of the monthly limit used, 0 to 100 with one decimal, capped at 100. Null without a limit. */
export function percentUsed(total: number, limit: number | null | undefined): number | null {
  if (!limit || limit <= 0 || !Number.isFinite(limit)) return null;
  return Math.min(100, Math.round((total / limit) * 1000) / 10);
}

/** Requests left this month, never below 0. Null without a limit. */
export function requestsLeft(total: number, limit: number | null | undefined): number | null {
  if (!limit || limit <= 0 || !Number.isFinite(limit)) return null;
  return Math.max(0, limit - total);
}

/** When the month's count starts again: the first day of the next month, UTC. "1 Jan 2027" for `2026-12`. */
export function resetDate(month: string): string | null {
  const m = /^(\d{4})-(0[1-9]|1[0-2])$/.exec(month);
  if (!m) return null;
  const d = new Date(Date.UTC(Number(m[1]), Number(m[2]), 1));
  return `1 ${SHORT[d.getUTCMonth()]} ${d.getUTCFullYear()}`;
}

/** True when the month is the current one, so the reset date and requests left apply. */
export function isCurrentMonth(month: string, now: Date): boolean {
  return month === monthKey(now);
}

/** The table's total row. */
export function totalRow(rows: readonly EndpointRow[]): Omit<EndpointRow, "endpoint"> {
  return rows.reduce((t, r) => ({ ok: t.ok + r.ok, clientError: t.clientError + r.clientError, serverError: t.serverError + r.serverError, total: t.total + r.total }), {
    ok: 0,
    clientError: 0,
    serverError: 0,
    total: 0,
  });
}

const ENDPOINTS: Record<string, { label: string; path: string }> = {
  "products.lookup": { label: "Product lookup", path: "GET /api/v1/products/{country}/{regNo}" },
  "products.search": { label: "Search", path: "GET /api/v1/search" },
  "products.publicSearch": { label: "Public search", path: "GET /api/v1/public/search" },
  "me.get": { label: "Account", path: "GET /api/v1/me" },
};

/** A readable name and the path of an endpoint. An unknown endpoint keeps its own name and has no path. */
export function endpointLabel(endpoint: string): { label: string; path: string | null } {
  return ENDPOINTS[endpoint] ?? { label: endpoint, path: null };
}

/** Numbers with thousands separators. */
export function fmt(n: number): string {
  return n.toLocaleString("en-US");
}

export const NOT_FOUND_NOTE = "A lookup that finds nothing (not_found) is a correct answer, so it counts as OK and as one request.";

export const EMPTY_TEXT = "No requests in this month.";
