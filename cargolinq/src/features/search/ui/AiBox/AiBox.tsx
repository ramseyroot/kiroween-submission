"use client";

import { Icon } from "../../../../shared/ui/Icon/Icon.tsx";
import { Notice } from "../../../../shared/ui/Notice/Notice.tsx";
import { Toast } from "../../../../shared/ui/Toast/Toast.tsx";
import type { PublicResult } from "../../../../shared/ui/view-state.ts";
import type { SearchResult } from "../../domain.ts";
import { MAX_TEXT } from "../../domain.ts";
import styles from "./AiBox.module.css";

export type AiBoxProps = {
  /** False for a visitor: the box asks them to sign in instead. */
  signedIn: boolean;
  /** The last result of search.ai, when it failed. A success leaves the page, so only a failure is shown here. */
  last?: PublicResult<SearchResult> | null;
  pending?: boolean;
  /** The form action. The shell passes a Server Action. A story passes a no-op. */
  action: (formData: FormData) => void | Promise<void>;
};

/** Receives Result-shaped props only. It does not import or call a strip. */
export function AiBox({ signedIn, last = null, pending = false, action }: AiBoxProps) {
  if (!signedIn) {
    return (
      <Notice tone="plain" icon="lock">
        <a href="/login">Sign in</a> to describe your cargo in your own words. You can still use the filters below.
      </Notice>
    );
  }
  return (
    <div className={styles.wrap}>
      <form action={action} className={styles.form} aria-label="Describe your cargo">
        <label className={styles.label}>
          <span className={styles.caption}>Describe your cargo</span>
          <span className={styles.box}>
            <Icon name="ai" size={20} />
            <input name="text" required minLength={1} maxLength={MAX_TEXT} disabled={pending} className={styles.input} placeholder="e.g. frozen fish to Kumasi" />
          </span>
        </label>
        <button type="submit" className={styles.button} disabled={pending}>
          {pending ? "Choosing filters..." : "Ask AI"}
        </button>
        <p className={styles.help}>Up to 300 characters. The AI fills in the filters; you can change them after.</p>
      </form>
      {last && !last.ok ? <Toast display={last.display} /> : null}
    </div>
  );
}
