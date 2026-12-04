"use client";

import { useActionState, useState } from "react";
import type { PublicResult } from "../../../shared/ui/view-state.ts";
import { saveCompanyAction } from "../actions.ts";
import type { RawProfile } from "../domain.ts";
import { rawProfileOf } from "../form.ts";
import { CompanyForm } from "./CompanyForm/CompanyForm.tsx";

type Saved = PublicResult<{ companyId: string; created: boolean }>;

/**
 * Connects the form to the Server Action. All presentation stays in CompanyForm, which Storybook shows.
 * The form's fields are uncontrolled and React resets a form after its action, so the editor keeps what was sent
 * (read with the server's own reader) and mounts the form again with it. The user then sees what was saved, or keeps
 * their input after an error.
 */
export function CompanyEditor({ values }: { values: RawProfile }) {
  const [saved, action, pending] = useActionState<Saved | null, FormData>(saveCompanyAction, null);
  const [sent, setSent] = useState<{ values: RawProfile; count: number } | null>(null);
  const send = (formData: FormData) => {
    setSent((previous) => ({ values: rawProfileOf(formData), count: (previous?.count ?? 0) + 1 }));
    action(formData);
  };
  return <CompanyForm key={sent?.count ?? 0} values={sent?.values ?? values} saved={saved} pending={pending} action={send} />;
}
