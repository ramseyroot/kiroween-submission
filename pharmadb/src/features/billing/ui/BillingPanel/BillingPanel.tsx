"use client";

import type { CurrentPlan } from "../../domain.ts";
import { Toast } from "../../../../shared/ui/Toast/Toast.tsx";
import type { PublicResult, ViewState } from "../../../../shared/ui/view-state.ts";
import type { BillingOutcome } from "../../billing.ts";
import { CANCEL_TEXT, fmt, planAction, priceView } from "../billing-view.ts";
import type { Currency } from "../billing-view.ts";

export type BillingPanelProps = {
  /** The current plan and the plans on offer: from the billing.plan strip. */
  plan: ViewState<CurrentPlan>;
  /** The currency the prices are shown in (from the address). */
  currency?: Currency;
  /** The last result of billing.checkout or billing.cancel, if a form was submitted. */
  last?: PublicResult<BillingOutcome> | null;
  /** True while a form is being sent. */
  pending?: boolean;
  /** The form action. The shell passes a Server Action. A story passes a no-op. */
  action: (formData: FormData) => void | Promise<void>;
};

/** Shown when the page cannot read a plan because nobody is signed in, or the read failed. */
export function NotSignedIn({ children }: { children?: React.ReactNode }) {
  return (
    <div className="panel stack" style={{ maxWidth: 560 }}>
      <h2 style={{ fontSize: 20 }}>Log in to continue</h2>
      <p className="muted">This page belongs to your account. Log in, or create a free account to get an API key.</p>
      {children}
      <div className="row">
        <a href="/login" className="btn btn-primary">
          Log in
        </a>
        <a href="/signup" className="btn">
          Create an account
        </a>
      </div>
    </div>
  );
}

/** Receives Result-shaped props only. It does not import or call a strip. */
export function BillingPanel({ plan, currency = "USD", last = null, pending = false, action }: BillingPanelProps) {
  if (plan.status === "loading") return <p aria-busy="true">Loading your plan…</p>;
  if (plan.status === "empty") return <p className="note">There are no plans yet.</p>;
  if (plan.status === "error") {
    return (
      <NotSignedIn>
        <Toast display={plan.display} />
      </NotSignedIn>
    );
  }
  const { plan: current, subscription, available } = plan.value;
  const onPaid = subscription?.status === "active" && current.priceMinor > 0;
  return (
    <div className="stack" style={{ gap: 32 }}>
      {last && !last.ok ? <Toast display={last.display} /> : null}
      {last?.ok && last.value.kind === "cancelled" ? (
        <p role="status" className="note">
          Your subscription is cancelled. {CANCEL_TEXT}
        </p>
      ) : null}

      <section className="panel stack-sm" aria-labelledby="current-heading">
        <p className="label" id="current-heading">
          Current plan
        </p>
        <p style={{ fontSize: 28, fontWeight: 600, letterSpacing: "-0.02em" }}>{current.name}</p>
        <dl className="facts">
          <dt>Per minute</dt>
          <dd className="num">{fmt(current.perMinute)} requests</dd>
          <dt>Per month</dt>
          <dd className="num">{fmt(current.perMonth)} requests</dd>
          <dt>Price</dt>
          <dd className="num">{priceView(current, currency).amount} / month</dd>
          {onPaid ? (
            <>
              <dt>Next charge</dt>
              <dd className="muted">Shown here once the payment provider sends it</dd>
            </>
          ) : null}
        </dl>
      </section>

      <section className="stack" aria-labelledby="plans-heading">
        <h2 id="plans-heading">Plans</h2>
        <div className="cards">
          {available.map((p) => {
            const label = planAction(current.id, p, current.priceMinor);
            const price = priceView(p, currency);
            const isCurrent = label === "Current plan";
            return (
              <div key={p.id} className="panel stack-sm" style={isCurrent ? { borderColor: "var(--ink)", borderWidth: 2 } : undefined}>
                <div className="row" style={{ justifyContent: "space-between" }}>
                  <h3>{p.name}</h3>
                  {isCurrent ? <span className="badge badge-solid">Current</span> : null}
                </div>
                <p>
                  <span className="num" style={{ fontSize: 24, fontWeight: 600 }}>
                    {price.amount}
                  </span>
                  <span className="muted"> / month</span>
                </p>
                {price.note ? <p className="small muted">{price.note}</p> : null}
                <p className="small muted num">
                  {fmt(p.perMinute)}/min · {fmt(p.perMonth)}/month
                </p>
                {isCurrent ? (
                  <button type="button" className="btn" disabled>
                    Current plan
                  </button>
                ) : (
                  <form action={action}>
                    {p.priceMinor > 0 ? (
                      <>
                        <input type="hidden" name="intent" value="checkout" />
                        <input type="hidden" name="planId" value={p.id} />
                      </>
                    ) : (
                      <input type="hidden" name="intent" value="cancel" />
                    )}
                    <button type="submit" className={label === "Upgrade" ? "btn btn-primary btn-block" : "btn btn-block"} disabled={pending}>
                      {pending ? "Working…" : `${label} to ${p.name}`}
                    </button>
                  </form>
                )}
              </div>
            );
          })}
        </div>
        <p className="small muted">Checkout opens on our payment provider&apos;s page. You come back here when it is done.</p>
      </section>

      {onPaid ? (
        <section className="panel stack-sm" aria-labelledby="cancel-heading" style={{ borderColor: "var(--danger)" }}>
          <h2 id="cancel-heading" style={{ fontSize: 20 }}>
            Cancel {current.name}
          </h2>
          <p className="muted">{CANCEL_TEXT}</p>
          <form action={action}>
            <input type="hidden" name="intent" value="cancel" />
            <button type="submit" className="btn btn-danger" disabled={pending}>
              {pending ? "Working…" : `Cancel ${current.name}`}
            </button>
          </form>
        </section>
      ) : null}
    </div>
  );
}
