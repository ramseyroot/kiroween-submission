import { Logo } from "../Logo/Logo.tsx";
import { ACCOUNT_ITEMS, navItems } from "../shell-view.ts";
import { ActiveLink } from "./ActiveLink.tsx";

export type HeaderProps = {
  /** True when the session cookie is present. The layout does not look the session up (requirement 4.3). */
  signedIn: boolean;
  /** The current address. Pages leave it out, and the links read it in the browser. Stories set it. */
  path?: string;
  /** Opens the phone menu (stories only). */
  menuOpen?: boolean;
};

function MenuIcon() {
  return (
    <svg width="20" height="20" viewBox="0 0 20 20" aria-hidden="true" focusable="false">
      <path d="M3 5h14M3 10h14M3 15h14" stroke="currentColor" strokeWidth="2" />
    </svg>
  );
}

function AccountIcon() {
  return (
    <svg width="20" height="20" viewBox="0 0 20 20" aria-hidden="true" focusable="false">
      <circle cx="10" cy="7" r="3.5" fill="none" stroke="currentColor" strokeWidth="1.8" />
      <path d="M3.5 17c1-3.2 3.4-4.8 6.5-4.8s5.5 1.6 6.5 4.8" fill="none" stroke="currentColor" strokeWidth="1.8" />
    </svg>
  );
}

/**
 * The site header. Guest: Check, API & services, Pricing, Docs, then Log in and Get API key. Signed in: Check,
 * API keys, Usage, Billing, Docs and an account button. On phones the links fold into a menu (a <details>, so it
 * works without JavaScript); Get API key, or the account button, stays visible.
 */
export function Header({ signedIn, path, menuOpen = false }: HeaderProps) {
  const items = navItems(signedIn);
  return (
    <header className="site-header">
      <a className="skip" href="#main">
        Skip to content
      </a>
      <div className="wrap">
        <a href="/" className="brand" aria-label="PharmaDB home">
          <Logo size={26} />
        </a>
        <nav className="nav hide-sm" aria-label="Main">
          {items.map((i) => (
            <ActiveLink key={i.href} href={i.href} label={i.label} path={path} />
          ))}
        </nav>
        <div className="nav-end">
          {signedIn ? (
            <details className="menu">
              <summary className="btn btn-ghost" aria-label="Account">
                <AccountIcon />
                <span className="hide-sm">Account</span>
              </summary>
              <div className="menu-panel">
                {ACCOUNT_ITEMS.map((i) => (
                  <ActiveLink key={i.href} href={i.href} label={i.label} path={path} />
                ))}
                <hr />
                <form method="post" action="/logout">
                  <button type="submit">Log out</button>
                </form>
              </div>
            </details>
          ) : (
            <>
              <a href="/login" className="navlink hide-sm">
                Log in
              </a>
              <a href="/signup" className="btn btn-primary">
                Get API key
              </a>
            </>
          )}
          <details className="menu show-sm" open={menuOpen || undefined}>
            <summary className="btn btn-ghost" aria-label="Menu">
              <MenuIcon />
            </summary>
            <nav className="menu-panel" aria-label="Main">
              {items.map((i) => (
                <ActiveLink key={i.href} href={i.href} label={i.label} path={path} />
              ))}
              {signedIn ? null : (
                <>
                  <hr />
                  <a href="/login">Log in</a>
                </>
              )}
            </nav>
          </details>
        </div>
      </div>
    </header>
  );
}
