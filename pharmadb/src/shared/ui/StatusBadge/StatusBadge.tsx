import type { ReactNode } from "react";

/**
 * Badge shapes. Status is told apart by shape, never by traffic-light colour, so no badge reads as a verdict:
 * solid (Active), outline (Expired), struck (Withdrawn, Revoked), dashed (Status unknown).
 */
export type BadgeShape = "solid" | "outline" | "struck" | "dashed";

/** A status badge. The caller decides the label and shape (in its view functions); the badge only draws. */
export function StatusBadge({ shape, children }: { shape: BadgeShape; children: ReactNode }) {
  return <span className={`badge badge-${shape}`}>{children}</span>;
}

/** A small uppercase mono tag, such as a product category. */
export function Tag({ children }: { children: ReactNode }) {
  return <span className="tag">{children}</span>;
}
