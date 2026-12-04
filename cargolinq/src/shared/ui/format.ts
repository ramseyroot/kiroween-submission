// Formatting shared by every screen. Pure: the same input always gives the same text, in English and UTC, so a page
// rendered on the server and a story render the same.

const MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"] as const;
const MONTHS_LONG = ["January", "February", "March", "April", "May", "June", "July", "August", "September", "October", "November", "December"] as const;

const whole = new Intl.NumberFormat("en-GB", { maximumFractionDigits: 0 });
const cents = new Intl.NumberFormat("en-GB", { minimumFractionDigits: 2, maximumFractionDigits: 2 });

/** A whole number with grouping: 7000 gives "7,000". */
export function formatNumber(n: number): string {
  return Number.isInteger(n) ? whole.format(n) : new Intl.NumberFormat("en-GB", { maximumFractionDigits: 2 }).format(n);
}

/** A price from minor units: (120000, "GHS") gives "GHS 1,200"; (1250, "GHS") gives "GHS 12.50". */
export function formatMoney(priceMinor: number, currency: string): string {
  const major = priceMinor / 100;
  return `${currency} ${Number.isInteger(major) ? whole.format(major) : cents.format(major)}`;
}

/** A date as "12 Nov 2026", in UTC. Text that is not a date is returned as it is. */
export function formatDate(iso: string): string {
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return iso;
  return `${d.getUTCDate()} ${MONTHS[d.getUTCMonth()]} ${d.getUTCFullYear()}`;
}

/** A month key "2026-12" as "December 2026". Anything else is returned as it is. */
export function formatMonth(month: string): string {
  const m = /^(\d{4})-(\d{2})$/.exec(month);
  const name = m ? MONTHS_LONG[Number(m[2]) - 1] : undefined;
  return m && name ? `${name} ${m[1]}` : month;
}

/** A lowercase choice such as "bono east" or "motorbike" with its first letter upper case. */
export function label(value: string): string {
  return value.length === 0 ? value : value[0]!.toUpperCase() + value.slice(1);
}
