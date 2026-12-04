"use client";

import { useActionState } from "react";
import type { PublicResult } from "../../../shared/ui/view-state.ts";
import { aiSearchAction } from "../actions.ts";
import type { SearchResult } from "../domain.ts";
import { AiBox } from "./AiBox/AiBox.tsx";

/** Connects the AI box to the Server Action. All presentation stays in AiBox, which Storybook shows. */
export function AiEditor({ signedIn }: { signedIn: boolean }) {
  const [last, action, pending] = useActionState<PublicResult<SearchResult> | null, FormData>(aiSearchAction, null);
  return <AiBox signedIn={signedIn} last={last} pending={pending} action={action} />;
}
