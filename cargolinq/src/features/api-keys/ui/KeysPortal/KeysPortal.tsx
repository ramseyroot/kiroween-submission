"use client";

import { useState } from "react";
import { KeyBadge } from "../../../../shared/ui/Badge/Badge.tsx";
import { Button, ButtonLink } from "../../../../shared/ui/Button/Button.tsx";
import { EmptyState } from "../../../../shared/ui/EmptyState/EmptyState.tsx";
import { Field, control } from "../../../../shared/ui/Field/Field.tsx";
import { formatDate } from "../../../../shared/ui/format.ts";
import { Icon } from "../../../../shared/ui/Icon/Icon.tsx";
import { Notice } from "../../../../shared/ui/Notice/Notice.tsx";
import { Toast } from "../../../../shared/ui/Toast/Toast.tsx";
import type { PublicResult, ViewState } from "../../../../shared/ui/view-state.ts";
import type { KeyRow } from "../../domain.ts";
import type { KeyOutcome } from "../../portal.ts";
import styles from "./KeysPortal.module.css";

export type KeysPortalProps = {
  /** The keys of the signed-in user: from the keys.list strip. */
  keys: ViewState<{ keys: KeyRow[] }>;
  /** The last result of keys.create, keys.rotate or keys.revoke, if a form was submitted. */
  last?: PublicResult<KeyOutcome> | null;
  /** True while a form is being sent. */
  pending?: boolean;
  /** The form action. The shell passes a Server Action. A story passes a no-op. */
  action: (formData: FormData) => void | Promise<void>;
};

type NewKey = Extract<KeyOutcome, { key: unknown }>;

/** The yellow panel with the full key. Shown once; the user can copy it and hide it. */
function NewKeyPanel({ outcome }: { outcome: NewKey }) {
  const [hidden, setHidden] = useState(false);
  const [copied, setCopied] = useState<"no" | "yes" | "failed">("no");
  if (hidden) return null;
  const { key } = outcome;
  const copy = async () => {
    try {
      await navigator.clipboard.writeText(key.key);
      setCopied("yes");
    } catch {
      setCopied("failed");
    }
  };
  const ends = key.expiresAt ? `expires ${formatDate(key.expiresAt)}` : "does not expire";
  return (
    <section aria-labelledby="newkey" role="status" className={styles.newKey}>
      <div className={styles.newHead}>
        <Icon name="warning" size={26} />
        <div>
          <h2 id="newkey" className={styles.newTitle}>
            Copy your new key now
          </h2>
          <p>
            This is the only time we show the full key. If you lose it, rotate it to get a new one.
            {outcome.kind === "rotated" ? " The old key is revoked." : ""}
          </p>
        </div>
      </div>
      <div className={styles.copyRow}>
        <label className={styles.keyField}>
          <span className={styles.keyLabel}>
            Key “{key.name}” · {ends}
          </span>
          <input type="text" readOnly value={key.key} className={styles.keyValue} onFocus={(e) => e.currentTarget.select()} />
        </label>
        <button type="button" className={styles.copy} onClick={copy}>
          <Icon name={copied === "yes" ? "check" : "copy"} size={18} />
          {copied === "yes" ? "Copied" : "Copy key"}
        </button>
      </div>
      {copied === "failed" ? <p className={styles.copyFailed}>Copying did not work here. Select the key and copy it by hand.</p> : null}
      <button type="button" className={styles.hide} onClick={() => setHidden(true)}>
        I have saved it, hide the key
      </button>
    </section>
  );
}

/** "Expires", "Expired" or "Revoked", and its date. */
function ending(k: KeyRow): [string, string] {
  if (k.state === "revoked") return ["Revoked", k.revokedAt ? formatDate(k.revokedAt) : "Not on file"];
  if (k.state === "expired") return ["Expired", k.expiresAt ? formatDate(k.expiresAt) : "Not on file"];
  return ["Expires", k.expiresAt ? formatDate(k.expiresAt) : "No expiry"];
}

function KeyItem({ k, pending, action }: { k: KeyRow; pending: boolean; action: KeysPortalProps["action"] }) {
  const [endLabel, end] = ending(k);
  const active = k.state === "active";
  return (
    <li className={`${styles.key} ${active ? "" : styles.keyOff}`}>
      <div className={styles.keyName}>
        <span className={styles.nameLine}>
          <span className={styles.name}>{k.name}</span>
          <KeyBadge state={k.state} />
        </span>
        <code className={styles.prefix}>
          sk_{k.prefix}_<span aria-label="hidden">••••••••</span>
        </code>
      </div>
      <dl className={styles.dates}>
        <div>
          <dt>Created</dt>
          <dd>{formatDate(k.createdAt)}</dd>
        </div>
        <div>
          <dt>Last used</dt>
          <dd>{k.lastUsedAt ? formatDate(k.lastUsedAt) : "Never"}</dd>
        </div>
        <div>
          <dt>{endLabel}</dt>
          <dd>{end}</dd>
        </div>
      </dl>
      {active ? (
        <form action={action} className={styles.actions}>
          <input type="hidden" name="keyId" value={k.id} />
          <Button type="submit" name="intent" value="rotate" variant="quiet" disabled={pending}>
            Rotate
          </Button>
          <Button type="submit" name="intent" value="revoke" variant="danger" disabled={pending}>
            Revoke
          </Button>
        </form>
      ) : null}
    </li>
  );
}

/** Receives Result-shaped props only. It does not import or call a strip. */
export function KeysPortal({ keys, last = null, pending = false, action }: KeysPortalProps) {
  return (
    <div className={styles.portal}>
      {last && !last.ok ? <Toast display={last.display} /> : null}
      {last?.ok && last.value.kind !== "revoked" ? <NewKeyPanel key={last.value.key.id} outcome={last.value} /> : null}
      {last?.ok && last.value.kind === "revoked" ? <Notice tone="success">Key revoked.</Notice> : null}

      <div className={styles.split}>
        <form action={action} className={styles.create}>
          <h2 className={styles.createTitle}>Create a key</h2>
          <input type="hidden" name="intent" value="create" />
          <Field label="Name" help="Up to 60 characters. Only you see it.">
            <input name="name" className={control} maxLength={60} disabled={pending} required placeholder="e.g. Warehouse sync" />
          </Field>
          <Field
            label={
              <>
                Expires after <span className={styles.optional}>(optional)</span>
              </>
            }
            help="1 to 365. Leave empty for a key that does not expire."
          >
            <span className={styles.days}>
              <input name="expiresInDays" type="number" inputMode="numeric" min={1} max={365} disabled={pending} placeholder="90" />
              <span aria-hidden="true">days</span>
            </span>
          </Field>
          <button type="submit" className={styles.submit} disabled={pending}>
            {pending ? "Working..." : "Create key"}
          </button>
        </form>

        <section aria-label="Your keys" className={styles.keys}>
          {keys.status === "loading" ? (
            <div aria-busy="true" aria-label="Loading keys" className={styles.keyList}>
              {[0, 1, 2].map((i) => (
                <div key={i} className={styles.bone} />
              ))}
            </div>
          ) : null}
          {keys.status === "empty" ? (
            <EmptyState title="You have no API keys yet." icon="key">
              Create one with the form to start calling the API. The free plan needs no payment.
            </EmptyState>
          ) : null}
          {keys.status === "error" ? (
            <div className={styles.error}>
              <Toast display={keys.display} />
              <ButtonLink href="/login">Sign in</ButtonLink>
            </div>
          ) : null}
          {keys.status === "ready" ? (
            <ul className={styles.keyList}>
              {keys.value.keys.map((k) => (
                <KeyItem key={k.id} k={k} pending={pending} action={action} />
              ))}
            </ul>
          ) : null}
        </section>
      </div>
    </div>
  );
}
