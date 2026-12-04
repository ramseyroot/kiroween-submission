"use client";

import { useActionState } from "react";
import type { CurrentPlan } from "../domain.ts";
import { BillingPanel } from "./BillingPanel/BillingPanel.tsx";
import type { PublicResult, ViewState } from "../../../shared/ui/view-state.ts";
import { billingAction } from "../actions.ts";
import type { BillingOutcome } from "../billing.ts";
import type { Currency } from "./billing-view.ts";

/** Connects the panel to the Server Action. All presentation stays in BillingPanel, which Storybook shows. */
export function BillingEditor({ plan, currency }: { plan: ViewState<CurrentPlan>; currency: Currency }) {
  const [last, action, pending] = useActionState<PublicResult<BillingOutcome> | null, FormData>(billingAction, null);
  return <BillingPanel plan={plan} currency={currency} last={last} pending={pending} action={action} />;
}
