import { ButtonLink } from "../../../../shared/ui/Button/Button.tsx";
import { EmptyState } from "../../../../shared/ui/EmptyState/EmptyState.tsx";
import { Toast } from "../../../../shared/ui/Toast/Toast.tsx";
import type { ViewState } from "../../../../shared/ui/view-state.ts";
import type { Plan } from "../../domain.ts";
import { FREE_PLAN_ID } from "../../domain.ts";
import { PlanCard } from "../PlanCard/PlanCard.tsx";
import styles from "./PricingPlans.module.css";

/** The free parts of the website. Product text, the same for everyone. */
const WEBSITE: readonly { name: string; access: string }[] = [
  { name: "Search carriers", access: "No sign-in" },
  { name: "AI cargo search", access: "Sign in · daily limit" },
  { name: "List your company", access: "Sign in" },
];

/** "On the website": what costs nothing. */
export function WebsiteFree() {
  return (
    <section className={styles.section} aria-labelledby="on-the-website">
      <h2 id="on-the-website" className={styles.h2}>
        On the website
      </h2>
      <ul className={styles.free}>
        {WEBSITE.map((w) => (
          <li key={w.name} className={styles.freeItem}>
            <span className={styles.freeText}>
              <span className={styles.freeName}>{w.name}</span>
              <span className={styles.freeAccess}>{w.access}</span>
            </span>
            <span className={styles.freeTag}>Free</span>
          </li>
        ))}
      </ul>
    </section>
  );
}

/** The API plans on the pricing page. Receives a view state made from the `billing.offer` result. */
export function PricingPlans({ offer }: { offer: ViewState<{ plans: Plan[] }> }) {
  return (
    <section className={styles.section} aria-labelledby="api-plans">
      <div className={styles.head}>
        <h2 id="api-plans" className={styles.h2}>
          API plans
        </h2>
        <span className={styles.sub}>Prices in Ghana cedis, billed monthly</span>
      </div>
      {offer.status === "loading" ? (
        <div className={styles.grid} aria-busy="true" aria-label="Loading plans">
          <div className={styles.skeleton} />
          <div className={styles.skeleton} />
        </div>
      ) : offer.status === "empty" ? (
        <EmptyState title="No plans are on offer yet." icon="key" />
      ) : offer.status === "error" ? (
        <Toast display={offer.display} />
      ) : (
        <div className={styles.grid}>
          {offer.value.plans.map((p) => (
            <PlanCard
              key={p.id}
              plan={p}
              action={
                p.id === FREE_PLAN_ID ? (
                  <ButtonLink href="/keys" variant="main" wide>
                    Get a free key
                  </ButtonLink>
                ) : (
                  <ButtonLink href="/billing" wide>
                    Choose {p.name}
                  </ButtonLink>
                )
              }
            />
          ))}
        </div>
      )}
    </section>
  );
}
