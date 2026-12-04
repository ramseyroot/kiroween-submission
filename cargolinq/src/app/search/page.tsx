// Route stub: the page lives in its feature. Delete this file when the feature is removed.
import { SearchPage } from "../../features/search/page.tsx";
import { currentPrincipal } from "../session.ts";

export default async function Page({ searchParams }: { searchParams: Promise<Record<string, string | string[] | undefined>> }) {
  return SearchPage({ principal: await currentPrincipal(), params: await searchParams });
}
