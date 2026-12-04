"use client";

import { useState } from "react";
import { revealLabel } from "../auth-view.ts";

/** A password input with a Show / Hide button (44 px, keyboard reachable, `aria-pressed`). */
export function PasswordField({
  id,
  autoComplete,
  disabled,
  maxLength,
  describedBy,
}: {
  id: string;
  autoComplete: "current-password" | "new-password";
  disabled?: boolean;
  maxLength: number;
  describedBy?: string;
}) {
  const [shown, setShown] = useState(false);
  return (
    <div className="row" style={{ gap: 8, flexWrap: "nowrap" }}>
      <input
        id={id}
        name="password"
        type={shown ? "text" : "password"}
        className="field"
        autoComplete={autoComplete}
        disabled={disabled}
        maxLength={maxLength}
        required
        aria-describedby={describedBy}
        style={{ flex: 1, minWidth: 0 }}
      />
      <button type="button" className="btn" aria-pressed={shown} aria-controls={id} onClick={() => setShown((s) => !s)} disabled={disabled} style={{ minWidth: 72 }}>
        {revealLabel(shown)}
        <span className="sr"> password</span>
      </button>
    </div>
  );
}
