// Route stub: the page lives in its feature. Delete this file when the feature is removed.
import { HomePage } from "../features/search/page.tsx";
import { currentPrincipal } from "./session.ts";

export default async function Page() {
  return HomePage({ principal: await currentPrincipal() });
}
