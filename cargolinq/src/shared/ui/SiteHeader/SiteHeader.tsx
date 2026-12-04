import { Icon } from "../Icon/Icon.tsx";
import { Logo } from "../Logo/Logo.tsx";
import { NavLinks } from "./NavLinks.tsx";
import styles from "./SiteHeader.module.css";

export type SiteHeaderProps = {
  /** True when a session cookie belongs to an account. Comes from the Auth port, not from a strip. */
  signedIn: boolean;
  /** The sign-out form action. The layout passes the accounts feature's Server Action; a story passes a no-op. */
  logout: (formData: FormData) => void | Promise<void>;
  /** For stories only: the address to mark in the nav. */
  pathname?: string;
};

/**
 * The header on every page: logo, nav and actions on one 56px row. Below about 760px the nav drops to a row of its own
 * that scrolls sideways, with no media query (the flex-basis grows past the row when the row is narrow).
 */
export function SiteHeader({ signedIn, logout, pathname }: SiteHeaderProps) {
  return (
    <header className={styles.header}>
      <div className={styles.inner}>
        <a href="/" className={styles.home} aria-label="CargoLinQ home">
          <Logo />
        </a>
        <NavLinks {...(pathname !== undefined ? { pathname } : {})} />
        <div className={styles.actions}>
          {signedIn ? null : (
            <a href="/login" className={styles.action}>
              Sign in
            </a>
          )}
          <a href="/keys" className={styles.key}>
            API key
          </a>
          {signedIn ? (
            <details className={styles.menu}>
              <summary className={styles.avatar}>
                <Icon name="user" size={20} />
                <span className="visually-hidden">Account</span>
              </summary>
              <div className={styles.panel}>
                <a href="/keys">API keys</a>
                <a href="/usage">Usage</a>
                <a href="/billing">Billing</a>
                <a href="/company">Your company</a>
                <form action={logout}>
                  <button type="submit">Sign out</button>
                </form>
              </div>
            </details>
          ) : null}
        </div>
      </div>
    </header>
  );
}
