import type { ReactNode } from "react";
import styles from "./PageTitle.module.css";

/** The page's one `h1`, with an optional lead line and something on its right (a count, a link). */
export function PageTitle({ title, lead, aside, eyebrow }: { title: ReactNode; lead?: ReactNode; aside?: ReactNode; eyebrow?: ReactNode }) {
  return (
    <div className={styles.wrap}>
      <div className={styles.row}>
        <div className={styles.main}>
          {eyebrow ? <p className={styles.eyebrow}>{eyebrow}</p> : null}
          <h1 className={styles.title}>{title}</h1>
        </div>
        {aside ? <div className={styles.aside}>{aside}</div> : null}
      </div>
      {lead ? <p className={styles.lead}>{lead}</p> : null}
    </div>
  );
}
