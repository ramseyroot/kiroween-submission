// Route stub: the page lives in its feature. Delete this file when the feature is removed.
import { BillingPage } from "../../features/billing/page.tsx";
import { currentPrincipal } from "../session.ts";

export default async function Page({ searchParams }: { searchParams: Promise<Record<string, string | string[] | undefined>> }) {
  return BillingPage({ principal: await currentPrincipal(), searchParams });
}