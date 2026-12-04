"use client";

import { displayText } from "../../../../shared/ui/view-state.ts";
import type { PublicResult } from "../../../../shared/ui/view-state.ts";
import type { AccountView } from "../../domain.ts";
import { ACCOUNT_POINTS, authText, EXAMPLE_KEY, NO_ACCOUNT_NEEDED, PASSWORD_MAX, PASSWORD_RULE } from "../auth-view.ts";
import type { AuthMode } from "../auth-view.ts";
import { PasswordField } from "./PasswordField.tsx";

export type AuthFormProps = {
  mode: AuthMode;
  /** The last result of accounts.login or accounts.signup, if the form was submitted. */
  result?: PublicResult<AccountView> | null;
  /** True while the form is being sent. */
  pending?: boolean;
  /** The form action. The shell passes a Server Action. A story passes a no-op. */
  action: (formData: FormData) => void | Promise<void>;
};

/** What an account gives. Left out on phones. */
function SidePanel() {
  return (
    <aside className="panel-sunk stack hide-sm" aria-label="What an account gives" style={{ padding: 28 }}>
      <p className="label">With an account</p>
      <ul className="stack" style={{ listStyle: "none", padding: 0, margin: 0 }}>
        {ACCOUNT_POINTS.map((p) => (
          <li key={p.title} className="stack-sm">
            <strong style={{ fontWeight: 600 }}>{p.title}</strong>
            <span className="muted small">{p.text}</span>
          </li>
        ))}
      </ul>
      <p className="small muted">
        Keys look like <code className="chipcode">{EXAMPLE_KEY}</code>
      </p>
    </aside>
  );
}

/** Receives Result-shaped props only. It does not import or call a strip. */
export function AuthForm({ mode, result = null, pending = false, action }: AuthFormProps) {
  const t = authText(mode);
  const failed = result !== null && !result.ok;
  const errorId = `${mode}-error`;
  const ruleId = `${mode}-rule`;
  return (
    <div className="wrap section">
      <div className="split" style={{ maxWidth: 960, margin: "0 auto", alignItems: "start" }}>
        <form action={action} className="panel stack" aria-labelledby={`${mode}-title`} aria-describedby={failed ? errorId : undefined} style={{ padding: 28 }}>
          <div className="stack-sm">
            <h1 id={`${mode}-title`}>{t.title}</h1>
            <p className="muted">{t.intro}</p>
          </div>
          <div>
            <label htmlFor={`${mode}-email`} className="field-label">
              Email
            </label>
            <input id={`${mode}-email`} name="email" type="email" className="field" autoComplete="email" inputMode="email" disabled={pending} maxLength={254} required />
          </div>
          <div>
            <label htmlFor={`${mode}-password`} className="field-label">
              Password
            </label>
            <PasswordField id={`${mode}-password`} autoComplete={t.autocomplete} disabled={pending} maxLength={PASSWORD_MAX} describedBy={mode === "signup" ? ruleId : undefined} />
            {mode === "signup" ? (
              <p id={ruleId} className="hint">
                {PASSWORD_RULE}
              </p>
            ) : null}
          </div>
          {failed ? (
            <p id={errorId} role="alert" className="alert">
              {displayText(result.display)}
            </p>
          ) : null}
          <button type="submit" className="btn btn-primary btn-block" disabled={pending} aria-busy={pending}>
            {pending ? t.busy : t.button}
          </button>
          <p className="small">
            {t.other.lead} <a href={t.other.href}>{t.other.label}</a>
          </p>
          {mode === "signup" ? (
            <p className="small muted">
              {NO_ACCOUNT_NEEDED.lead} <a href={NO_ACCOUNT_NEEDED.href}>{NO_ACCOUNT_NEEDED.label}</a>.
            </p>
          ) : null}
        </form>
        <SidePanel />
      </div>
    </div>
  );
}
