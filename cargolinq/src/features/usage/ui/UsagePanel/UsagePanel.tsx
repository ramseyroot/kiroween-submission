import { ButtonLink } from "../../../../shared/ui/Button/Button.tsx";
import { EmptyState } from "../../../../shared/ui/EmptyState/EmptyState.tsx";
import { formatMonth, formatNumber } from "../../../../shared/ui/format.ts";
import { Toast } from "../../../../shared/ui/Toast/Toast.tsx";
import type { ViewState } from "../../../../shared/ui/view-state.ts";
import type { UsageMonth } from "../../domain.ts";
import styles from "./UsagePanel.module.css";

export type UsagePanelProps = {
  /** This month's usage by endpoint: from the usage.month strip. */
  usage: ViewState<UsageMonth>;
};

/** Receives Result-shaped props only. It does not import or call a strip. */
export function UsagePanel({ usage }: UsagePanelProps) {
  if (usage.status === "loading") {
    return (
      <div className={styles.panel} aria-busy="true" aria-label="Loading usage">
        <div className={styles.bone} style={{ height: 120 }} />
        <div className={styles.bone} style={{ height: 180 }} />
      </div>
    );
  }
  if (usage.status === "empty") {
    return (
      <EmptyState title="No requests yet this month." icon="code" action={<ButtonLink href="/developers">Read the API guide →</ButtonLink>}>
        Requests you send with your API keys are counted here.
      </EmptyState>
    );
  }
  if (usage.status === "error") {
    return (
      <div className={styles.error}>
        <Toast display={usage.display} />
        <ButtonLink href="/login">Sign in</ButtonLink>
      </div>
    );
  }
  const { month, total, byEndpoint } = usage.value;
  return (
    <div className={styles.panel}>
      <section className={styles.total} aria-label="Requests this month">
        <span className={styles.totalLabel}>Requests in {formatMonth(month)}</span>
        <span className={styles.totalValue}>{formatNumber(total)}</span>
      </section>

      <section aria-labelledby="by-endpoint" className={styles.endpoints}>
        <h2 id="by-endpoint" className={styles.heading}>
          By endpoint
        </h2>
        <ul className={styles.rows}>
          {byEndpoint.map((e) => (
            <li key={e.endpoint} className={styles.row}>
              <div className={styles.rowHead}>
                <code className={styles.endpoint}>{e.endpoint}</code>
                <span className={styles.count}>{formatNumber(e.total)}</span>
              </div>
              <div className={styles.bar} aria-hidden="true">
                <span style={{ width: `${total > 0 ? (e.total / total) * 100 : 0}%` }} />
              </div>
              <dl className={styles.split}>
                <div>
                  <dt>Succeeded</dt>
                  <dd>{formatNumber(e.ok)}</dd>
                </div>
                <div>
                  <dt>Client errors</dt>
                  <dd>{formatNumber(e.clientError)}</dd>
                </div>
                <div>
                  <dt>Server errors</dt>
                  <dd>{formatNumber(e.serverError)}</dd>
                </div>
              </dl>
            </li>
          ))}
        </ul>
      </section>
    </div>
  );
}
