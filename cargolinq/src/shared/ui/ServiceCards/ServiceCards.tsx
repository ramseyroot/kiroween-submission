import { AccessBadge } from "../Badge/Badge.tsx";
import type { Access } from "../Badge/Badge.tsx";
import { Icon } from "../Icon/Icon.tsx";
import type { IconName } from "../Icon/Icon.tsx";
import styles from "./ServiceCards.module.css";

export type ServiceInfo = { title: string; text: string; icon: IconName; access: readonly Access[]; href: string | null; tone: "green" | "yellow" | "soon" };

/** What CargoLinQ offers. Product text, not company data: the same on every page that lists the services. */
export const SERVICES: readonly ServiceInfo[] = [
  { title: "Carrier search", text: "Filter companies by cargo, vehicle, capacity and region.", icon: "search", access: ["Web", "Free"], href: "/search", tone: "green" },
  { title: "AI cargo search", text: "Describe your load in one sentence. We pick the filters.", icon: "ai", access: ["Web", "Sign in", "Free"], href: "/search", tone: "green" },
  { title: "List your company", text: "Add your fleet, cargo and prices so shippers find you.", icon: "truck", access: ["Web", "Sign in", "Free"], href: "/company", tone: "green" },
  { title: "Directory API", text: "Query companies and searches from your own systems.", icon: "code", access: ["API", "Free tier", "Paid plans"], href: "/developers", tone: "yellow" },
  { title: "Shipper–carrier workspace", text: "Shared jobs and documents with your carrier.", icon: "grid", access: ["Coming soon"], href: null, tone: "soon" },
  { title: "Carrier back office", text: "Internal tools to run your fleet and jobs.", icon: "table", access: ["Coming soon"], href: null, tone: "soon" },
];

/** The service cards. A card with a page links to it; a coming service is dashed and links nowhere. */
export function ServiceCards({ services = SERVICES, headingLevel = 3 }: { services?: readonly ServiceInfo[]; headingLevel?: 2 | 3 }) {
  const H = headingLevel === 2 ? "h2" : "h3";
  return (
    <ul className={styles.list}>
      {services.map((s) => {
        const body = (
          <>
            <span className={`${styles.icon} ${styles[s.tone] ?? ""}`}>
              <Icon name={s.icon} size={26} />
            </span>
            <span className={styles.text}>
              <H className={styles.title}>{s.title}</H>
              <span className={styles.desc}>{s.text}</span>
              <span className={styles.badges}>
                {s.access.map((a) => (
                  <AccessBadge key={a} access={a} />
                ))}
              </span>
            </span>
          </>
        );
        return (
          <li key={s.title}>
            {s.href ? (
              <a href={s.href} className={styles.card}>
                {body}
              </a>
            ) : (
              <div className={`${styles.card} ${styles.cardSoon}`}>{body}</div>
            )}
          </li>
        );
      })}
    </ul>
  );
}
