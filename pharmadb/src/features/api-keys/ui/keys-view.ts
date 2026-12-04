// The API keys page's decisions as plain functions, so they can be tested without a browser: the expiry choices,
// the number of days a choice sends, state badges, dates and the masked key. Nothing here imports React.

import type { BadgeShape } from "../../../shared/ui/StatusBadge/StatusBadge.tsx";

export type KeyState = "active" | "revoked" | "expired";

export type ExpiryChoice = "30" | "90" | "365" | "custom" | "never";

/** The expiry choices of the create form, in order. The first is the default. */
export const EXPIRY_CHOICES: readonly { value: ExpiryChoice; label: string }[] = [
  { value: "90", label: "90 days" },
  { value: "30", label: "30 days" },
  { value: "365", label: "365 days" },
  { value: "custom", label: "Custom" },
  { value: "never", label: "Never" },
];

export const DEFAULT_EXPIRY: ExpiryChoice = "90";

/** The longest custom expiry, the same as the create step's rule. */
export const MAX_EXPIRY_DAYS = 365;

/**
 * What the form sends as `expiresInDays` for a choice: the number of days as text, or "" for no expiry. A custom
 * value is sent as typed, so the create step's own rule (1 to 365) decides and its message is shown.
 */
export function expiryDays(choice: ExpiryChoice, custom: string): string {
  if (choice === "never") return "";
  if (choice === "custom") return custom.trim();
  return choice;
}

const STATES: Record<KeyState, { label: string; shape: BadgeShape }> = {
  active: { label: "Active", shape: "solid" },
  expired: { label: "Expired", shape: "outline" },
  revoked: { label: "Revoked", shape: "struck" },
};

/** The badge of a key state. Told apart by shape, like product status. */
export function stateBadge(state: string): { label: string; shape: BadgeShape } {
  return STATES[state as KeyState] ?? { label: "Unknown", shape: "dashed" };
}

const MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];

/** A date in UTC as "24 Nov 2026", or "—" when there is none or it cannot be read. */
export function dateText(iso: string | null | undefined): string {
  if (!iso) return "—";
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return "—";
  return `${d.getUTCDate()} ${MONTHS[d.getUTCMonth()]} ${d.getUTCFullYear()}`;
}

/** The last-used column: the date, or "Never used". */
export function lastUsedText(iso: string | null | undefined): string {
  const t = dateText(iso);
  return t === "—" ? "Never used" : t;
}

/** The expiry column: the date, or "No expiry". */
export function expiryText(iso: string | null | undefined): string {
  const t = dateText(iso);
  return t === "—" ? "No expiry" : t;
}

/** How a key is shown in the list: its prefix only. The rest is never stored. */
export function maskedKey(prefix: string): string {
  return `sk_${prefix}_…`;
}

/** Only an active key can be rotated or revoked. */
export function canChange(state: string): boolean {
  return state === "active";
}

export const SHOW_ONCE_WARNING = "Copy it now. This is the only time it is shown; we keep only a hash and cannot show it again.";

/** The heading of the show-once panel. */
export function showOnceTitle(kind: "created" | "rotated"): string {
  return kind === "rotated" ? "Your new key. The old one is revoked." : "Your new key";
}

/** The status line after a revoke. */
export const REVOKED_TEXT = "Key revoked. Requests that send it now get 401.";

export const EMPTY_TEXT = "You have no keys yet. Create one above to call the lookup API.";
