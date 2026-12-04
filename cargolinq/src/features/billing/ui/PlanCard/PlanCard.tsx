import type { ReactNode } from "react";
import { formatMoney, formatNumber } from "../../../../shared/ui/format.ts";
import { Icon } from "../../../../shared/ui/Icon/Icon.tsx";
import type { Plan } from "../../domain.ts";
import styles from "./PlanCard.module.css";

/** One plan as the server returns it: price, limits and features. The caller passes what the card offers to do. */
export function PlanCard({ plan, current = false, action }: { plan: Plan; current?: boolean; action: ReactNode }) {
  const money = formatMoney(plan.priceMinor, plan.currency);
  const amount = money.slice(plan.currency.length + 1);
  return (
    <article className={`${styles.card} ${current ? styles.current : ""}`} aria-label={`${plan.name} plan`}>
      <div className={styles.head}>
        <h3 className={styles.name}>{plan.name}</h3>
        {current ? (
          <span className={styles.badge}>
            <Icon name="check" size={14} strokeWidth={3} />
            Current plan
          </span>
        ) : null}
      </div>
      <p className={styles.price}>
        <span className={styles.currency}>{plan.currency}</span>
        <span className={styles.amount}>{amount}</span>
        <span className={styles.per}>/ month</span>
      </p>
      <div className={styles.limits}>
        <div className={styles.limit}>
          <span className={styles.figure}>{formatNumber(plan.perMinute)}</span>
          <span>calls a minute</span>
        </div>
        <div className={styles.limit}>
          <span className={styles.figure}>{formatNumber(plan.perMonth)}</span>
          <span>calls a month</span>
        </div>
      </div>
      {plan.features.length > 0 ? (
        <ul className={styles.features}>
          {plan.features.map((f) => (
            <li key={f}>
              <Icon name="check" size={18} />
              {f}
            </li>
          ))}
        </ul>
      ) : null}
      <div className={styles.action}>{action}</div>
    </article>
  );
}

/** The dashed "current" box in place of an action. Not a button: there is nothing to do. */
export function OnThisPlan() {
  return <span className={styles.onPlan}>You are on this plan</span>;
}
