// Route stub: the page lives in its feature. Delete this file when the feature is removed.
import { CompaniesPage } from "../../features/companies/page.tsx";

export default async function Page({ searchParams }: { searchParams: Promise<{ cursor?: string }> }) {
  const { cursor } = await searchParams;
  return CompaniesPage({ cursor: cursor ?? null });
}
