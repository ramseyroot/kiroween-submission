import { connection } from "next/server.js";
import { getRuntime } from "../../app/runtime.ts";
import type { Principal } from "../../lib/principal.ts";
import { runStrip } from "../../lib/strip.ts";
import { AccountTabs } from "../../shared/ui/AccountTabs/AccountTabs.tsx";
import { TagBadge } from "../../shared/ui/Badge/Badge.tsx";
import { PageTitle } from "../../shared/ui/PageTitle/PageTitle.tsx";
import { toPublicResult, viewStateOf } from "../../shared/ui/view-state.ts";
import { getCompany } from "./strips/companies.get.strip.ts";
import { listCompanies } from "./strips/companies.list.strip.ts";
import { mineCompany } from "./strips/companies.mine.strip.ts";
import { CompanyDetail } from "./ui/CompanyDetail/CompanyDetail.tsx";
import { CompanyEditor } from "./ui/CompanyEditor.tsx";
import { CompanyList } from "./ui/CompanyList/CompanyList.tsx";
import { OwnCompany, SignInPrompt, ownTag } from "./ui/OwnCompany/OwnCompany.tsx";

/** The list page. The route stub passes the cursor from the address. Anyone may read it. */
export async function CompaniesPage({ cursor }: { cursor: string | null }) {
  await connection();
  const runtime = await getRuntime();
  const result = await runStrip(listCompanies, runtime.ports, { cursor, limit: null });
  const state = viewStateOf(toPublicResult(result), (v) => v.total === 0);
  const next = result.ok && result.value.nextCursor !== null ? `/companies?cursor=${encodeURIComponent(result.value.nextCursor)}` : undefined;
  return (
    <main className="page">
      <PageTitle title="Logistics companies" lead="Every company we list, verified first. Tap a company to see its vehicles, services and phone numbers." />
      <CompanyList page={state} {...(next ? { nextHref: next } : {})} />
    </main>
  );
}

/** The page of one company. The route stub passes the id from the address. Anyone may read it. */
export async function CompanyPage({ id }: { id: string }) {
  await connection();
  const runtime = await getRuntime();
  const result = await runStrip(getCompany, runtime.ports, { id });
  return <CompanyDetail company={viewStateOf(toPublicResult(result))} />;
}

/**
 * The profile of the signed-in company: its status tag and the form, filled in with what is stored. A company that
 * cannot be changed sees its tag and a note. A visitor is asked to sign in, and no strip runs for them.
 */
export async function MyCompanyPage({ principal }: { principal: Principal }) {
  await connection();
  if (principal.kind === "anonymous") {
    return (
      <main className="page">
        <PageTitle title="Your company" />
        <SignInPrompt />
      </main>
    );
  }
  const runtime = await getRuntime();
  const result = await runStrip(mineCompany, runtime.ports, { accountId: principal.accountId });
  const view = viewStateOf(toPublicResult(result));
  const tag = ownTag(view);
  return (
    <>
      <AccountTabs current="company" />
      <main className="page">
        <PageTitle
          title={
            <>
              Your company {tag ? <TagBadge tag={tag} /> : null}
            </>
          }
        />
        <OwnCompany view={view} form={view.status === "ready" ? <CompanyEditor values={view.value.values} /> : null} />
      </main>
    </>
  );
}
