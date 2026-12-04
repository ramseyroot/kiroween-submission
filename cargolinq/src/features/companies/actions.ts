"use server";

import { getRuntime } from "../../app/runtime.ts";
import { currentPrincipal } from "../../app/session.ts";
import { runStrip } from "../../lib/strip.ts";
import { toPublicResult } from "../../shared/ui/view-state.ts";
import type { PublicResult } from "../../shared/ui/view-state.ts";
import { rawProfileOf } from "./form.ts";
import { saveCompany } from "./strips/companies.save.strip.ts";

type Saved = PublicResult<{ companyId: string; created: boolean }>;

/**
 * The Server Action behind the profile form. The account id comes from the session, never from the form. A visitor
 * who is not signed in gets a message, and nothing runs.
 */
export async function saveCompanyAction(_previous: Saved | null, formData: FormData): Promise<Saved> {
  const principal = await currentPrincipal();
  if (principal.kind === "anonymous") {
    return { ok: false, display: { type: "toast", message: "Please sign in to edit your company." }, stripId: "" };
  }
  const runtime = await getRuntime();
  const result = await runStrip(saveCompany, runtime.ports, { accountId: principal.accountId, raw: rawProfileOf(formData) });
  return toPublicResult(result);
}
