"use client";

import { Field, control } from "../../../../shared/ui/Field/Field.tsx";
import { Logo } from "../../../../shared/ui/Logo/Logo.tsx";
import { Toast } from "../../../../shared/ui/Toast/Toast.tsx";
import type { PublicResult } from "../../../../shared/ui/view-state.ts";
import type { AccountView } from "../../domain.ts";
import styles from "./AuthForm.module.css";

export type AuthFormProps = {
  mode: "login" | "signup";
  /** The last result of accounts.login or accounts.signup, if the form was submitted. */
  result?: PublicResult<AccountView> | null;
  /** True while the form is being sent. */
  pending?: boolean;
  /** The form action. The shell passes a Server Action. A story passes a no-op. */
  action: (formData: FormData) => void | Promise<void>;
};

const TEXT = {
  login: {
    title: "Sign in",
    lead: "Sign in to list your company, use AI search and manage your API keys.",
    button: "Sign in",
    busy: "Signing in...",
    passwordHelp: undefined,
    otherLead: "New to CargoLinQ?",
    other: "/signup",
    otherText: "Create an account",
  },
  signup: {
    title: "Create an account",
    lead: "Free. You need an account to list your company or get an API key.",
    button: "Create account",
    busy: "Creating...",
    passwordHelp: "At least 10 characters.",
    otherLead: "Have an account?",
    other: "/login",
    otherText: "Sign in",
  },
} as const;

/** One narrow card. Receives Result-shaped props only. It does not import or call a strip. */
export function AuthForm({ mode, result = null, pending = false, action }: AuthFormProps) {
  const t = TEXT[mode];
  return (
    <div className={styles.card}>
      <Logo size={40} wordmark={false} />
      <h1 className={styles.title}>{t.title}</h1>
      <p className={styles.lead}>{t.lead}</p>
      {result && !result.ok ? <Toast display={result.display} /> : null}
      <form action={action} className={styles.form}>
        <Field label="Email">
          <input name="email" type="email" className={control} autoComplete="email" disabled={pending} maxLength={254} required />
        </Field>
        <Field label="Password" help={t.passwordHelp}>
          <input
            name="password"
            type="password"
            className={control}
            autoComplete={mode === "login" ? "current-password" : "new-password"}
            disabled={pending}
            maxLength={200}
            required
          />
        </Field>
        <button type="submit" className={styles.submit} disabled={pending}>
          {pending ? t.busy : t.button}
        </button>
      </form>
      <p className={styles.other}>
        {t.otherLead} <a href={t.other}>{t.otherText}</a>
      </p>
    </div>
  );
}
