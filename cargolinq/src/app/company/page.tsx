// Route stub: the page lives in its feature. Delete this file when the feature is removed.
import { MyCompanyPage } from "../../features/companies/page.tsx";
import { currentPrincipal } from "../session.ts";

export default async function Page() {
  return MyCompanyPage({ principal: await currentPrincipal() });
}
