import { notFound } from "next/navigation.js";
import { connection } from "next/server.js";
import type { Principal } from "../../lib/principal.ts";
import { runStrip } from "../../lib/strip.ts";
import { toPublicResult, viewStateOf } from "../../shared/ui/view-state.ts";
import { getRuntime } from "../../app/runtime.ts";
import { hasFakeCheckout } from "./billing.ts";
import { plan } from "./strips/billing.plan.strip.ts";
import { offer } from "./strips/billing.offer.strip.ts";
import { ANONYMOUS_RULE } from "../../lib/http.ts";
import { parseCurrency, PRICING_ANSWERS } from "./ui/billing-view.ts";
import { CurrencySwitch } from "./ui/CurrencySwitch/CurrencySwitch.tsx";
import { PricingTable } from "./ui/PricingTable/PricingTable.tsx";
import { Toast } from "../../shared/ui/Toast/Toast.tsx";
import { AccountMenu } from "../../shared/ui/AccountMenu/AccountMenu.tsx";
import { BillingEditor } from "./ui/BillingEditor.tsx";
import { FakeCheckoutEditor } from "./ui/FakeCheckoutEditor.tsx";

// The pages in one file, because a route stub may import only this file (rule R42). Each stub re-exports one.

/** The billing page. The route stub passes the principal, so the feature does not need to know about sessions. */
export async function BillingPage({ principal, searchParams }: { principal: Principal; searchParams?: Promise<Record<string, string | string[] | undefined>> }) {
  await connection();
  const currency = parseCurrency((await searchParams) ?? {});
  const runtime = await getRuntime();
  const result = await runStrip(plan, runtime.ports, { principal });
  const view = viewStateOf(toPublicResult(result));
  const summary = view.status === "ready" ? view.value.plan : null;
  return (
    <div className="wrap">
      <div className="split aside" style={{ padding: "32px 0 0" }}>
        <AccountMenu active="/billing" plan={summary} />
        <div className="stack" style={{ gap: 24, minWidth: 0 }}>
          <div className="row" style={{ justifyContent: "space-between", alignItems: "flex-end" }}>
            <h1>Billing</h1>
            <CurrencySwitch current={currency} path="/billing" />
          </div>
          <BillingEditor plan={view} currency={currency} />
        </div>
      </div>
    </div>
  );
}

/** The offline checkout page. It exists only while the fake payments adapter is active. */
export async function FakeCheckoutPage({ searchParams }: { searchParams: Promise<{ reference?: string }> }) {
  await connection();
  const runtime = await getRuntime();
  if (!hasFakeCheckout(runtime.ports)) notFound();
  const { reference } = await searchParams;
  return (
    <div className="wrap section stack">
      <h1>Test checkout</h1>
      <FakeCheckoutEditor reference={reference ?? ""} />
    </div>
  );
}

export const pricingMetadata = {
  title: "Pricing | PharmaDB",
  description: "PharmaDB plans: search without a key, or use the API on the Free or Pro plan. Limits per minute and per month.",
  alternates: { canonical: "/pricing" },
};

/** Pricing: anyone can see it. The plans come from the billing.offer strip; the currency is in the address. */
export async function PricingPage({ searchParams }: { searchParams?: Promise<Record<string, string | string[] | undefined>> }) {
  await connection();
  const currency = parseCurrency((await searchParams) ?? {});
  const runtime = await getRuntime();
  const result = await runStrip(offer, runtime.ports, {});
  const view = toPublicResult(result);
  const anonymousPerMinute = Math.round(ANONYMOUS_RULE.limit * (60_000 / ANONYMOUS_RULE.windowMs));
  return (
    <div className="wrap">
      <section className="section stack" style={{ gap: 24 }}>
        <div className="row" style={{ justifyContent: "space-between", alignItems: "flex-end", gap: 16 }}>
          <div className="stack-sm">
            <p className="label">Pricing</p>
            <h1>Plans and limits</h1>
            <p className="lead">Search without a key, or get a key for the lookup API and a usage dashboard.</p>
          </div>
          <CurrencySwitch current={currency} path="/pricing" />
        </div>
        {view.ok ? <PricingTable plans={view.value.plans} currency={currency} anonymousPerMinute={anonymousPerMinute} /> : <Toast display={view.display} />}
      </section>
      <section className="section" aria-labelledby="answers-heading">
        <div className="stack" style={{ maxWidth: 720 }}>
          <h2 id="answers-heading">Two short answers</h2>
          <dl className="stack" style={{ margin: 0 }}>
            {PRICING_ANSWERS.map((x) => (
              <div key={x.q} className="stack-sm" style={{ borderTop: "1px solid var(--rule)", paddingTop: 14 }}>
                <dt style={{ fontWeight: 600 }}>{x.q}</dt>
                <dd className="muted" style={{ margin: 0 }}>
                  {x.a}
                </dd>
              </div>
            ))}
          </dl>
        </div>
      </section>
    </div>
  );
}
