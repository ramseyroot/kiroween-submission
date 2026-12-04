import { notFound } from "next/navigation.js";
import { connection } from "next/server.js";
import type { Principal } from "../../lib/principal.ts";
import { runStrip } from "../../lib/strip.ts";
import { AccountTabs } from "../../shared/ui/AccountTabs/AccountTabs.tsx";
import { PageTitle } from "../../shared/ui/PageTitle/PageTitle.tsx";
import { toPublicResult, viewStateOf } from "../../shared/ui/view-state.ts";
import { getRuntime } from "../../app/runtime.ts";
import { hasFakeCheckout } from "./billing.ts";
import { offer } from "./strips/billing.offer.strip.ts";
import { plan } from "./strips/billing.plan.strip.ts";
import { BillingEditor } from "./ui/BillingEditor.tsx";
import { PricingPlans, WebsiteFree } from "./ui/PricingPlans/PricingPlans.tsx";
import { FakeCheckoutEditor } from "./ui/FakeCheckoutEditor.tsx";

// The pages of the billing feature, in one file, because a route stub may import only this file (rule R42).

/** The billing page. The route stub passes the principal, so the feature does not need to know about sessions. */
export async function BillingPage({ principal }: { principal: Principal }) {
  await connection();
  const runtime = await getRuntime();
  const result = await runStrip(plan, runtime.ports, { principal });
  return (
    <>
      <AccountTabs current="billing" />
      <main className="page">
        <PageTitle title="Billing" />
        <BillingEditor plan={viewStateOf(toPublicResult(result))} />
      </main>
    </>
  );
}

/** The pricing page. Anyone may read it: the plans come from `billing.offer`, which needs no sign-in. */
export async function PricingPage() {
  await connection();
  const runtime = await getRuntime();
  const result = await runStrip(offer, runtime.ports, {});
  return (
    <main className="page">
      <PageTitle title="Pricing" lead="Searching for carriers costs nothing. The API is free to start, and paid plans raise your limits." />
      <WebsiteFree />
      <PricingPlans offer={viewStateOf(toPublicResult(result), (v) => v.plans.length === 0)} />
    </main>
  );
}

/** The offline checkout page. It exists only while the fake payments adapter is active. */
export async function FakeCheckoutPage({ searchParams }: { searchParams: Promise<{ reference?: string }> }) {
  await connection();
  const runtime = await getRuntime();
  if (!hasFakeCheckout(runtime.ports)) notFound();
  const { reference } = await searchParams;
  return (
    <main className="page">
      <PageTitle title="Test checkout" />
      <FakeCheckoutEditor reference={reference ?? ""} />
    </main>
  );
}
