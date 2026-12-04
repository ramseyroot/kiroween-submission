import { KiroLogo } from "../KiroLogo.tsx";
import { Logo } from "../Logo/Logo.tsx";
import { COPYRIGHT, footerGroups, SOURCE_ERRORS_NOTE } from "../shell-view.ts";

/** The site footer: what PharmaDB is, the source-errors note, three link groups, "Not medical advice" and "Made with Kiro". */
export function Footer() {
  return (
    <footer className="site-footer">
      <div className="wrap">
        <div className="footer-grid">
          <div className="stack-sm" style={{ maxWidth: 420 }}>
            <Logo size={24} />
            <p>PharmaDB serves official health register data: a free product check on the web, and APIs for developers.</p>
            <p>{SOURCE_ERRORS_NOTE}</p>
          </div>
          {footerGroups().map((g) => (
            <nav key={g.title} aria-label={g.title}>
              <p className="label" style={{ marginBottom: 8 }}>
                {g.title}
              </p>
              <ul>
                {g.links.map((l) => (
                  <li key={l.href}>
                    {l.external ? (
                      <a href={l.href} target="_blank" rel="noopener noreferrer" className="mono" style={{ fontSize: 13 }}>
                        {l.label}
                      </a>
                    ) : (
                      <a href={l.href}>{l.label}</a>
                    )}
                  </li>
                ))}
              </ul>
            </nav>
          ))}
        </div>
        <div className="footer-base">
          <p>{COPYRIGHT}</p>
          <a href="https://kiro.dev" target="_blank" rel="noopener noreferrer" className="kiro">
            <KiroLogo size={24} />
            Made with Kiro
          </a>
        </div>
      </div>
    </footer>
  );
}
