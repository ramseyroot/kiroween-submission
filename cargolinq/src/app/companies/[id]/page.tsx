// Route stub: the page lives in its feature. Delete this file when the feature is removed.
import { CompanyPage } from "../../../features/companies/page.tsx";

export default async function Page({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  return CompanyPage({ id });
}
