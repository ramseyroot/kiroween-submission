"use client";

import { useState } from "react";
import type { ReactNode } from "react";
import type { CreatedKey, KeyRow } from "../../domain.ts";
import { StatusBadge } from "../../../../shared/ui/StatusBadge/StatusBadge.tsx";
import { Toast } from "../../../../shared/ui/Toast/Toast.tsx";
import type { PublicResult, ViewState } from "../../../../shared/ui/view-state.ts";
import type { KeyOutcome } from "../../portal.ts";
import {
  canChange,
  dateText,
  DEFAULT_EXPIRY,
  EMPTY_TEXT,
  EXPIRY_CHOICES,
  expiryDays,
  expiryText,
  lastUsedText,
  maskedKey,
  MAX_EXPIRY_DAYS,
  REVOKED_TEXT,
  SHOW_ONCE_WARNING,
  showOnceTitle,
  stateBadge,
} from "../keys-view.ts";
import type { ExpiryChoice } from "../keys-view.ts";

export type KeysPortalProps = {
  /** The keys of the signed-in user: from the keys.list strip. */
  keys: ViewState<{ keys: KeyRow[] }>;
  /** The last result of keys.create, keys.rotate or keys.revoke, if a form was submitted. */
  last?: PublicResult<KeyOutcome> | null;
  /** True while a form is being sent. */
  pending?: boolean;
  /** The form action. The shell passes a Server Action. A story passes a no-op. */
  action: (formData: FormData) => void | Promise<void>;
  /** The key whose Revoke asks for a second click (stories only; the page keeps it in state). */
  confirming?: string | null;
};

/** Shown when the keys cannot be read because nobody is signed in, or the read failed. */
function NotSignedIn({ children }: { children?: ReactNode }) {
  return (
    <div className="panel stack" style={{ maxWidth: 560 }}>
      <h2 style={{ fontSize: 20 }}>Log in to continue</h2>
      <p className="muted">Your API keys belong to your account. Log in, or create a free account to get a key.</p>
      {children}
      <div className="row">
        <a href="/login" className="btn btn-primary">
          Log in
        </a>
        <a href="/signup" className="btn">
          Create an account
        </a>
      </div>
    </div>
  );
}

/** The full key, once, after create or rotate. "I have saved it" hides it; it cannot be shown again. */
function ShowOnce({ kind, created }: { kind: "created" | "rotated"; created: CreatedKey }) {
  const [hidden, setHidden] = useState(false);
  const [copied, setCopied] = useState(false);
  if (hidden) return null;
  const copy = async () => {
    try {
      await navigator.clipboard.writeText(created.key);
      setCopied(true);
    } catch {
      setCopied(false);
    }
  };
  return (
    <section role="status" className="panel stack-sm" style={{ borderColor: "var(--ink)", borderWidth: 2 }} aria-labelledby="show-once-title">
      <h2 id="show-once-title" style={{ fontSize: 18 }}>
        {showOnceTitle(kind)}
      </h2>
      <p className="small muted">
        <strong style={{ color: "var(--ink)" }}>{created.name}</strong> · {expiryText(created.expiresAt)}
      </p>
      <code className="chipcode" style={{ display: "block", padding: "12px 14px", fontSize: 14 }}>
        {created.key}
      </code>
      <p className="small">{SHOW_ONCE_WARNING}</p>
      <div className="row">
        <button type="button" className="btn btn-primary" onClick={() => void copy()} aria-live="polite">
          {copied ? "Copied" : "Copy key"}
        </button>
        <button type="button" className="btn" onClick={() => setHidden(true)}>
          I have saved it
        </button>
      </div>
    </section>
  );
}

function CreateForm({ pending, action }: { pending: boolean; action: KeysPortalProps["action"] }) {
  const [choice, setChoice] = useState<ExpiryChoice>(DEFAULT_EXPIRY);
  const [custom, setCustom] = useState("");
  return (
    <form action={action} className="panel stack" aria-labelledby="create-title">
      <h2 id="create-title" style={{ fontSize: 18 }}>
        Create a key
      </h2>
      <input type="hidden" name="intent" value="create" />
      {choice !== "custom" ? <input type="hidden" name="expiresInDays" value={expiryDays(choice, custom)} /> : null}
      <div className="stack-sm">
        <label htmlFor="key-name" className="field-label">
          Key name
        </label>
        <input id="key-name" name="name" className="field" maxLength={60} disabled={pending} required placeholder="For example: Production server" autoComplete="off" />
        <p className="hint">1 to 60 characters, so you can tell your keys apart.</p>
      </div>
      <fieldset className="stack-sm" style={{ border: 0, padding: 0, margin: 0 }} disabled={pending}>
        <legend className="field-label" style={{ padding: 0, marginBottom: 8 }}>
          Expires
        </legend>
        <div className="row" style={{ gap: 8 }}>
          {EXPIRY_CHOICES.map((c) => (
            <label key={c.value} className="chip">
              <input type="radio" name="expiry" value={c.value} checked={choice === c.value} onChange={() => setChoice(c.value)} />
              {c.label}
            </label>
          ))}
        </div>
        {choice === "custom" ? (
          <div className="stack-sm" style={{ maxWidth: 220 }}>
            <label htmlFor="key-days" className="field-label">
              Days (1 to {MAX_EXPIRY_DAYS})
            </label>
            <input id="key-days" name="expiresInDays" className="field num" type="number" inputMode="numeric" min={1} max={MAX_EXPIRY_DAYS} required value={custom} onChange={(e) => setCustom(e.target.value)} />
          </div>
        ) : null}
      </fieldset>
      <div>
        <button type="submit" className="btn btn-primary" disabled={pending}>
          {pending ? "Working…" : "Create key"}
        </button>
      </div>
    </form>
  );
}

/** Rotate, and Revoke with a second click to confirm. Only for an active key. */
function KeyActions({ row, pending, action, confirming, setConfirming, inTable = false }: { inTable?: boolean; row: KeyRow; pending: boolean; action: KeysPortalProps["action"]; confirming: boolean; setConfirming: (id: string | null) => void }) {
  if (!canChange(row.state)) return null;
  return (
    <form action={action} className="row" style={{ gap: 8, flexWrap: inTable ? "nowrap" : "wrap", justifyContent: inTable ? "flex-end" : undefined }}>
      <input type="hidden" name="keyId" value={row.id} />
      {confirming ? (
        <>
          <span className="small" style={{ alignSelf: "center", whiteSpace: inTable ? "nowrap" : undefined }}>
            Revoke {row.name}?
          </span>
          <button type="submit" name="intent" value="revoke" className="btn btn-danger" disabled={pending}>
            Yes, revoke
          </button>
          <button type="button" className="btn btn-ghost" onClick={() => setConfirming(null)}>
            Keep it
          </button>
        </>
      ) : (
        <>
          <button type="submit" name="intent" value="rotate" className="btn" disabled={pending}>
            Rotate
          </button>
          <button type="button" className="btn btn-danger" disabled={pending} onClick={() => setConfirming(row.id)}>
            Revoke
          </button>
        </>
      )}
    </form>
  );
}

function KeyList({ rows, pending, action, confirming, setConfirming }: { rows: KeyRow[]; pending: boolean; action: KeysPortalProps["action"]; confirming: string | null; setConfirming: (id: string | null) => void }) {
  const actions = (k: KeyRow, inTable = false) => <KeyActions inTable={inTable} row={k} pending={pending} action={action} confirming={confirming === k.id} setConfirming={setConfirming} />;
  return (
    <>
      <div className="table-box hide-sm">
        <table className="data">
          <thead>
            <tr>
              <th scope="col">Name</th>
              <th scope="col">State</th>
              <th scope="col">Key</th>
              <th scope="col">Created</th>
              <th scope="col">Last used</th>
              <th scope="col">Expires</th>
              <th scope="col">
                <span className="sr">Actions</span>
              </th>
            </tr>
          </thead>
          <tbody>
            {rows.map((k) => {
              const badge = stateBadge(k.state);
              return (
                <tr key={k.id}>
                  <td style={{ fontWeight: 600, overflowWrap: "anywhere", minWidth: 160 }}>{k.name}</td>
                  <td>
                    <StatusBadge shape={badge.shape}>{badge.label}</StatusBadge>
                  </td>
                  <td className="mono small" style={{ whiteSpace: "nowrap" }}>
                    {maskedKey(k.prefix)}
                  </td>
                  <td className="small" style={{ whiteSpace: "nowrap" }}>
                    {dateText(k.createdAt)}
                  </td>
                  <td className="small" style={{ whiteSpace: "nowrap" }}>
                    {lastUsedText(k.lastUsedAt)}
                  </td>
                  <td className="small" style={{ whiteSpace: "nowrap" }}>
                    {k.state === "revoked" ? `Revoked ${dateText(k.revokedAt)}` : expiryText(k.expiresAt)}
                  </td>
                  <td>{actions(k, true)}</td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
      <ul className="show-sm stack-sm" style={{ listStyle: "none", padding: 0, margin: 0 }}>
        {rows.map((k) => {
          const badge = stateBadge(k.state);
          return (
            <li key={k.id} className="panel stack-sm" style={{ padding: 16 }}>
              <div className="row" style={{ justifyContent: "space-between", alignItems: "flex-start", flexWrap: "nowrap" }}>
                <p style={{ fontWeight: 600, overflowWrap: "anywhere", minWidth: 0 }}>{k.name}</p>
                <StatusBadge shape={badge.shape}>{badge.label}</StatusBadge>
              </div>
              <dl className="facts small">
                <dt>Key</dt>
                <dd className="mono">{maskedKey(k.prefix)}</dd>
                <dt>Created</dt>
                <dd>{dateText(k.createdAt)}</dd>
                <dt>Last used</dt>
                <dd>{lastUsedText(k.lastUsedAt)}</dd>
                <dt>{k.state === "revoked" ? "Revoked" : "Expires"}</dt>
                <dd>{k.state === "revoked" ? dateText(k.revokedAt) : expiryText(k.expiresAt)}</dd>
              </dl>
              {actions(k)}
            </li>
          );
        })}
      </ul>
    </>
  );
}

/** Receives Result-shaped props only. It does not import or call a strip. */
export function KeysPortal({ keys, last = null, pending = false, action, confirming: initialConfirming = null }: KeysPortalProps) {
  const [confirming, setConfirming] = useState<string | null>(initialConfirming);
  if (keys.status === "error") {
    return (
      <NotSignedIn>
        <Toast display={keys.display} />
      </NotSignedIn>
    );
  }
  return (
    <div className="stack" style={{ gap: 24 }}>
      {last && !last.ok ? <Toast display={last.display} /> : null}
      {last?.ok && last.value.kind !== "revoked" ? <ShowOnce key={last.value.key.id} kind={last.value.kind} created={last.value.key} /> : null}
      {last?.ok && last.value.kind === "revoked" ? (
        <p role="status" className="note">
          {REVOKED_TEXT}
        </p>
      ) : null}

      <CreateForm pending={pending} action={action} />

      <section className="stack-sm" aria-labelledby="keys-title" aria-busy={keys.status === "loading"}>
        <h2 id="keys-title" style={{ fontSize: 20 }}>
          Your keys
        </h2>
        {keys.status === "loading" ? <p className="muted">Loading your keys…</p> : null}
        {keys.status === "empty" ? <p className="note">{EMPTY_TEXT}</p> : null}
        {keys.status === "ready" ? <KeyList rows={keys.value.keys} pending={pending} action={action} confirming={confirming} setConfirming={setConfirming} /> : null}
      </section>
    </div>
  );
}
