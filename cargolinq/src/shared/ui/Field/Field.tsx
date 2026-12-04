import type { ReactNode } from "react";
import { Icon } from "../Icon/Icon.tsx";
import styles from "./Field.module.css";

/** The class for an input, select or textarea inside a Field: 48px tall, 2px border, 16px text. */
export const control = styles.control ?? "";
/** The class for a group of checkbox or radio tiles. */
export const tiles = styles.tiles ?? "";
/** The class for one checkbox or radio tile, a 48px label. */
export const tile = styles.tile ?? "";

/**
 * A labelled control. `caps` gives the condensed upper-case label of the filters; `plain` the bold label of long forms.
 * Help text sits under the control, always visible. An error replaces nothing: it is shown under the help.
 */
export function Field({
  label,
  help,
  error,
  look = "plain",
  children,
}: {
  label: ReactNode;
  help?: ReactNode;
  error?: string;
  look?: "caps" | "plain";
  children: ReactNode;
}) {
  return (
    <label className={styles.field}>
      <span className={look === "caps" ? styles.caps : styles.plain}>{label}</span>
      {children}
      {help ? <span className={styles.help}>{help}</span> : null}
      {error ? (
        <span className={styles.error}>
          <Icon name="error" size={16} strokeWidth={2.5} />
          {error}
        </span>
      ) : null}
    </label>
  );
}
