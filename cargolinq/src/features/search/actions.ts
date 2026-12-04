"use server";

import { redirect } from "next/navigation.js";
import { getRuntime } from "../../app/runtime.ts";
import { currentPrincipal } from "../../app/session.ts";
import { runStrip } from "../../lib/strip.ts";
import { toPublicResult } from "../../shared/ui/view-state.ts";
import type { PublicResult } from "../../shared/ui/view-state.ts";
import type { SearchResult } from "./domain.ts";
import { noticeCode, searchUrl } from "./form.ts";
import { aiSearch } from "./strips/search.ai.strip.ts";

/**
 * The Server Action behind the AI box. The model turns the typed line into filters, and the shipper is sent to the
 * manual search with those filters chosen, so the list is the same one a manual search shows. The account id comes
 * from the session. A visitor, or a line that is not valid, gets a message and stays on the page. A model that fails
 * is not an error: the shipper lands on the full list with a notice.
 */
export async function aiSearchAction(_previous: PublicResult<SearchResult> | null, formData: FormData): Promise<PublicResult<SearchResult>> {
  const principal = await currentPrincipal();
  if (principal.kind === "anonymous") {
    return { ok: false, display: { type: "toast", message: "Please sign in to use the AI search." }, stripId: "" };
  }
  const typed = formData.get("text");
  const runtime = await getRuntime();
  const result = await runStrip(aiSearch, runtime.ports, { accountId: principal.accountId, text: typeof typed === "string" ? typed : "" });
  if (!result.ok) return toPublicResult(result);
  redirect(searchUrl(result.value.filters, { ai: true, notice: noticeCode(result.value.notice) }));
}
