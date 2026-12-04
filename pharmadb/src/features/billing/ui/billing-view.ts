// Pricing and Billing decisions as plain functions: currencies, price text, the plan table, plan actions and the
// cancel wording. Prices are set in USD (design brief, 6.5). Until a USD price and an exchange-rate source are
// decided, the page shows placeholders and never invents a number. Nothing here imports React.

export const CURRENCIES = ["USD", "NGN", "GHS"] as const;
export type Currency = (typeof CURRENCIES)[number];

const SYMBOL: Record<string, string> = { USD: "$", NGN: "₦", GHS: "GH₵" };

export type PlanLike = { id: string; name: string; priceMinor: number; currency: string; perMinute: number; perMonth: number };

type Params = Record<string, string | string[] | undefined>;

/** The currency in the address (`?currency=GHS`). Anything else is USD. */
export function parseCurrency(params: Params): Currency {
  const raw = params.currency;
  const v = (Array.isArray(raw) ? raw[0] : raw)?.trim().toUpperCase() ?? "";
  return (CURRENCIES as readonly string[]).includes(v) ? (v as Currency) : "USD";
}

export const fmt = (n: number): string => n.toLocaleString("en-US");

/** A stored amount in minor units, with its currency's symbol: 500000 NGN is "₦5,000". */
export function money(minor: number, currency: string): string {
  const major = minor / 100;
  const text = Number.isInteger(major) ? fmt(major) : major.toLocaleString("en-US", { minimumFractionDigits: 2, maximumFractionDigits: 2 });
  return `${SYMBOL[currency] ?? `${currency} `}${text}`;
}

/**
 * The price of a plan in the chosen currency, and a note when it needs one. A free plan is 0 in any currency.
 * A price stored in the chosen currency is shown as stored. Otherwise USD shows "[USD price]" and NGN or GHS show
 * no number, only a note, until the price and the exchange rate are decided.
 */
export function priceView(plan: Pick<PlanLike, "priceMinor" | "currency">, currency: Currency): { amount: string; note: string | null } {
  if (plan.priceMinor === 0) return { amount: `${SYMBOL[currency]}0`, note: null };
  if (plan.currency === currency) return { amount: money(plan.priceMinor, currency), note: currency === "USD" ? null : "Price as stored. Prices are set in USD." };
  if (currency === "USD") return { amount: "[USD price]", note: "The USD price is not set yet." };
  return { amount: "—", note: `Converted from USD. The ${currency} price shows once the USD price and the exchange rate are set.` };
}

/** The conversion note under the Pricing heading, or null for USD. */
export function currencyNote(currency: Currency): string | null {
  return currency === "USD" ? null : `Prices are set in USD. ${currency} amounts are a conversion and the final charge is in the billing currency.`;
}

export type TableRow = { label: string; cells: string[] };

/**
 * The Pricing table: a "No key" column, then one column per plan, in the brief's rows. `anonymousPerMinute` is the
 * public limit per address. The keyless monthly cap is not decided, so it reads "Not set".
 */
export function planRows(plans: readonly PlanLike[], currency: Currency, anonymousPerMinute: number): { columns: string[]; rows: TableRow[] } {
  return {
    columns: ["No key", ...plans.map((p) => p.name)],
    rows: [
      { label: "Price / month", cells: [`${SYMBOL[currency]}0`, ...plans.map((p) => priceView(p, currency).amount)] },
      { label: "Requests per minute", cells: [`${fmt(anonymousPerMinute)} per address`, ...plans.map((p) => fmt(p.perMinute))] },
      { label: "Requests per month", cells: ["Not set", ...plans.map((p) => fmt(p.perMonth))] },
      { label: "Lookup by reg. number", cells: ["Not included", ...plans.map(() => "Included")] },
      { label: "Usage dashboard", cells: ["Not included", ...plans.map(() => "Included")] },
    ],
  };
}

/** The button on a plan card for someone on `currentId`. */
export function planAction(currentId: string, plan: Pick<PlanLike, "id" | "priceMinor">, currentPrice: number): "Current plan" | "Upgrade" | "Switch" {
  if (plan.id === currentId) return "Current plan";
  return plan.priceMinor > currentPrice ? "Upgrade" : "Switch";
}

/** What cancelling Pro does. There is no renewal date from the provider yet, so it names the billing period. */
export const CANCEL_TEXT = "Your limits drop to Free at the end of the current billing period. Your keys keep working.";

export const PRICING_ANSWERS: readonly { q: string; a: string }[] = [
  { q: "What happens when I go over the limit?", a: "The request gets a 429 answer with the wait in seconds. Nothing is charged for it." },
  { q: "Does a not_found lookup count?", a: "Yes. A registration number we do not hold is a normal answer and counts as one request." },
];
