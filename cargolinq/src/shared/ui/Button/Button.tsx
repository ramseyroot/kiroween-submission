import type { AnchorHTMLAttributes, ButtonHTMLAttributes } from "react";
import styles from "./Button.module.css";

export type ButtonVariant = "main" | "second" | "quiet" | "danger" | "dashed";

const cls = (variant: ButtonVariant, wide: boolean, extra?: string) =>
  [styles.button, styles[variant], wide ? styles.wide : "", extra ?? ""].filter(Boolean).join(" ");

/**
 * Main: yellow, one per screen. Second: black, for paging and copy. Quiet: outlined. Danger: red outline, never filled.
 * Dashed: a choice that is not available, such as the current plan.
 */
export function Button({ variant = "second", wide = false, className, ...rest }: ButtonHTMLAttributes<HTMLButtonElement> & { variant?: ButtonVariant; wide?: boolean }) {
  return <button type="button" {...rest} className={cls(variant, wide, className)} />;
}

/** A link that looks like a button. */
export function ButtonLink({ variant = "second", wide = false, className, ...rest }: AnchorHTMLAttributes<HTMLAnchorElement> & { variant?: ButtonVariant; wide?: boolean; href: string }) {
  return <a {...rest} className={cls(variant, wide, className)} />;
}
