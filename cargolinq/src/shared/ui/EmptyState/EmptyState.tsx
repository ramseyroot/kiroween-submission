import type { ReactNode } from "react";
import { Icon } from "../Icon/Icon.tsx";
import type { IconName } from "../Icon/Icon.tsx";
import styles from "./EmptyState.module.css";

/** Nothing to show: a dashed box, an icon, the contract's sentence and one way out. */
export function EmptyState({ title, icon = "search", children, action }: { title: string; icon?: IconName; children?: ReactNode; action?: ReactNode }) {
  return (
    <div className={styles.empty}>
      <Icon name={icon} size={32} />
      <p className={styles.title}>{title}</p>
      {children ? <div className={styles.text}>{children}</div> : null}
      {action ?? null}
    </div>
  );
}
