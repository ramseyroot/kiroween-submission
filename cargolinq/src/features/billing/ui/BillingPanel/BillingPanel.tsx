"use client";

import type { CurrentPlan } from "../../domain.ts";
import { ButtonLink } from "../../../../shared/ui/Button/Button.tsx";
import { EmptyState } from "../../../../shared/ui/EmptyState/EmptyState.tsx";
import { formatMoney, formatNumber } from "../../../../shared/ui/format.ts";
import { Notice } from "../../../../shared/ui/Notice/Notice.tsx";
import { Toast } from "../../../../shared/ui/Toast/Toast.tsx";
import type { PublicResult, ViewState } from "../../../../shared/ui/view-state.ts";
import type { BillingOutcome } from "../../billing.ts";
import { OnThisPlan, PlanCard } from "../PlanCard/PlanCard.tsx";
import styles from "./BillingPanel.module.css";

export type BillingPanelProps = {
  /** The current plan and the plans on offer: from the billing.plan strip. */
  plan: ViewState<CurrentPlan>;
  /** The last result of billing.checkout or billing.cancel, if a form was submitted. */
  last?: PublicResult<BillingOutcome> | null;
  /** True while a form is being sent. */
  pending?: boolean;
  /** The form action. The shell passes a Server Action. A story passes a no-op. */
  action: (formData: FormData) => void | Promise<void>;
};

const STATUS = { active: "Active", cancelled: "Cancelled" } as const;

/** Receives Result-shaped props only. It does not import or call a strip. */
export function BillingPanel({ plan, last = null, pending = false, action }: BillingPanelProps) {
  if (plan.status === "loading") {
    return (
      <div className={styles.panel} aria-busy="true" aria-label="Loading your plan">
        <div className={`${styles.skeleton} ${styles.short}`} />
        <div className={styles.skeleton} />
      </div>
    );
  }
  if (plan.status === "empty") return <EmptyState title="There are no plans yet." icon="key" />;
  if (plan.status === "error") {
    return (
      <div className={styles.panel}>
        <Toast display={plan.display} />
        <ButtonLink href="/login" variant="quiet">
          Sign in
        </ButtonLink>
      </div>
    );
  }
  const { plan: current, subscription, available } = plan.value;
  return (
    <div className={styles.panel}>
      {last && !last.ok ? <Toast display={last.display} /> : null}
      {last?.ok && last.value.kind === "cancelled" ? <Notice tone="success">Subscription cancelled. You are on the free plan.</Notice> : null}

      <section className={styles.yours} aria-label="Your plan">
        <div className={styles.yoursText}>
          <span className={styles.yoursLabel}>Your plan</span>
          <span className={styles.yoursName}>
            <span className={styles.planName}>{current.name}</span>
            {subscription ? <span className={`${styles.status} ${styles[subscription.status] ?? ""}`}>{STATUS[subscription.status]}</span> : null}
          </span>
          <span className={styles.yoursLine}>
            {formatMoney(current.priceMinor, current.currency)} a month · {formatNumber(current.perMinute)} calls a minute · {formatNumber(current.perMonth)} calls a month
          </span>
        </div>
        {subscription?.status === "active" ? (
          <form action={action}>
            <input type="hidden" name="intent" value="cancel" />
            <button type="submit" className={styles.cancel} disabled={pending}>
              {pending ? "Working..." : "Cancel subscription"}
            </button>
          </form>
        ) : null}
      </section>

      <section className={styles.section} aria-labelledby="change-plan">
        <div className={styles.head}>
          <h2 id="change-plan" className={styles.h2}>
            Change plan
          </h2>
          <span className={styles.sub}>Prices in Ghana cedis, billed monthly</span>
        </div>
        <div className={styles.grid}>
          {available.map((p) => (
            <PlanCard
              key={p.id}
              plan={p}
              current={p.id === current.id}
              action={
                p.id === current.id ? (
                  <OnThisPlan />
                ) : p.priceMinor > 0 ? (
                  <form action={action} className={styles.choose}>
                    <input type="hidden" name="intent" value="checkout" />
                    <input type="hidden" name="planId" value={p.id} />
                    <button type="submit" className={styles.switch} disabled={pending}>
                      {pending ? "Working..." : `Switch to ${p.name}`}
                    </button>
                    <span className={styles.note}>You pay on our payment page.</span>
                  </form>
                ) : null
              }
            />
          ))}
        </div>
      </section>
    </div>
  );
}
