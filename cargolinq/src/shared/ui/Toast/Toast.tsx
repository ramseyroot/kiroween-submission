"use client";

import type { Display } from "../../../lib/strip.ts";
import { Icon } from "../Icon/Icon.tsx";
import { displayText } from "../view-state.ts";
import styles from "./Toast.module.css";

/**
 * Shows a strip failure to the user. Receives the strip's `display`, never an error object.
 * A message error shows the server's sentence as it is. A reference error shows the fixed sentence and the code in
 * monospace. Both texts come from `displayText`, so an internal error never shows its own message.
 */
export function Toast({ display }: { display: Display }) {
  const text = displayText(display);
  if (display.type === "toast") {
    return (
      <div role="alert" data-kind={display.type} className={styles.toast}>
        <Icon name="warning" size={22} />
        <p className={styles.message}>{text}</p>
      </div>
    );
  }
  const marker = " Reference: ";
  const cut = text.lastIndexOf(marker);
  const sentence = cut >= 0 ? text.slice(0, cut) : text;
  return (
    <div role="alert" data-kind={display.type} className={styles.toast}>
      <Icon name="error" size={22} />
      <div className={styles.stack}>
        <p className={styles.message}>{sentence}</p>
        <p className={styles.reference}>
          Reference: <code>{display.reference}</code>
        </p>
      </div>
    </div>
  );
}
