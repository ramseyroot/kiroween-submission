import type { ReactNode } from "react";
import { Icon } from "../Icon/Icon.tsx";
import type { IconName } from "../Icon/Icon.tsx";
import styles from "./Notice.module.css";

export type NoticeTone = "success" | "info" | "warn" | "off" | "plain";

const ICON: Record<NoticeTone, IconName> = { success: "check", info: "ai", warn: "warning", off: "off", plain: "lock" };

/** A notice that is not an error: `role="status"`. Errors use Toast. */
export function Notice({ tone = "info", icon, children }: { tone?: NoticeTone; icon?: IconName; children: ReactNode }) {
  return (
    <div role="status" className={`${styles.notice} ${styles[tone] ?? ""}`}>
      <Icon name={icon ?? ICON[tone]} size={20} />
      <div className={styles.body}>{children}</div>
    </div>
  );
}
