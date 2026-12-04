// Route stub: the page lives in its feature. Delete this file when the feature is removed.
import { UsagePage } from "../../features/usage/page.tsx";
import { planLimits } from "../limits.ts";
import { currentPrincipal } from "../session.ts";

export default async function Page({ searchParams }: { searchParams: Promise<Record<string, string | string[] | undefined>> }) {
  const principal = await currentPrincipal();
  return UsagePage({ principal, limits: await planLimits(principal), searchParams });
}
