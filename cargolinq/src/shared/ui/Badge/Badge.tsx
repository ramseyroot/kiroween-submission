import { Icon } from "../Icon/Icon.tsx";
import styles from "./Badge.module.css";

export type CompanyTag = "Verified" | "Pending" | "No account" | "Suspended";
export type KeyState = "active" | "expired" | "revoked";
export type Access = "Web" | "API" | "Free" | "Sign in" | "Paid plans" | "Free tier" | "Coming soon";

const TAG_CLASS: Record<CompanyTag, string | undefined> = {
  Verified: styles.verified,
  Pending: styles.pending,
  "No account": styles.noAccount,
  Suspended: styles.suspended,
};

/** A company's status. Each tag has its own shape as well as its colour: solid, yellow with a clock, dashed, black. */
export function TagBadge({ tag }: { tag: string }) {
  const known = tag in TAG_CLASS ? (tag as CompanyTag) : null;
  return (
    <span className={`${styles.badge} ${styles.tag} ${known ? (TAG_CLASS[known] ?? "") : styles.noAccount}`}>
      {known === "Verified" ? <Icon name="check" size={14} strokeWidth={3} /> : null}
      {known === "Pending" ? <Icon name="clock" size={14} strokeWidth={2.5} /> : null}
      {tag}
    </span>
  );
}

const KEY_CLASS: Record<KeyState, string | undefined> = { active: styles.active, expired: styles.expired, revoked: styles.revoked };
const KEY_TEXT: Record<KeyState, string> = { active: "Active", expired: "Expired", revoked: "Revoked" };

/** An API key's state. */
export function KeyBadge({ state }: { state: KeyState }) {
  return <span className={`${styles.badge} ${styles.small} ${KEY_CLASS[state] ?? ""}`}>{KEY_TEXT[state]}</span>;
}

const ACCESS_CLASS: Record<Access, string | undefined> = {
  Web: styles.web,
  API: styles.api,
  Free: styles.free,
  "Free tier": styles.free,
  "Sign in": styles.outline,
  "Paid plans": styles.outline,
  "Coming soon": styles.soon,
};

/** How a service is reached and what it costs. */
export function AccessBadge({ access }: { access: Access }) {
  return <span className={`${styles.badge} ${styles.small} ${ACCESS_CLASS[access] ?? ""}`}>{access}</span>;
}
