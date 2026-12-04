import type { ReactNode } from "react";
import { ButtonLink } from "../../../../shared/ui/Button/Button.tsx";
import { Notice } from "../../../../shared/ui/Notice/Notice.tsx";
import { Toast } from "../../../../shared/ui/Toast/Toast.tsx";
import type { ViewState } from "../../../../shared/ui/view-state.ts";
import type { OwnView } from "../../own.ts";
import styles from "./OwnCompany.module.css";

/**
 * The body of the your-company page. It receives a view state made from the `companies.mine` result, and the form to
 * show when the company can be changed. A company that cannot be changed shows a note, and no form.
 * The page title and the tag badge are drawn by the page, from the same view state (see `ownTag`).
 */
export function OwnCompany({ view, form }: { view: ViewState<OwnView>; form: ReactNode }) {
  if (view.status === "loading") {
    return (
      <div className={styles.loading} aria-busy="true" aria-label="Loading your company">
        <div className={styles.bone} style={{ height: 220 }} />
        <div className={styles.bone} style={{ height: 160 }} />
      </div>
    );
  }
  if (view.status === "empty") return <Notice tone="plain">There is nothing to show yet.</Notice>;
  if (view.status === "error") return <Toast display={view.display} />;
  if (!view.value.editable) return <p className={styles.locked}>This company cannot be changed here.</p>;
  return <>{form}</>;
}

/** The tag to show beside the title: the company's tag once the strip has answered, otherwise none. */
export const ownTag = (view: ViewState<OwnView>): string | null => (view.status === "ready" ? view.value.tag : null);

/** What a visitor sees on the your-company page. No strip runs for them. */
export function SignInPrompt() {
  return (
    <div className={styles.visitor}>
      <p>Please sign in to add or change your company.</p>
      <ButtonLink href="/login" variant="main">
        Sign in
      </ButtonLink>
    </div>
  );
}
