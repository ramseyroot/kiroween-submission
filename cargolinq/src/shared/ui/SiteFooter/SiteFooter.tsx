import { Logo } from "../Logo/Logo.tsx";
import styles from "./SiteFooter.module.css";

/** The footer on every page. The layout passes the year from the clock. */
export function SiteFooter({ year }: { year: number }) {
  return (
    <footer className={styles.footer}>
      <div className={styles.inner}>
        <Logo variant="mono" size={28} />
        <nav aria-label="Footer" className={styles.nav}>
          <a href="/services">Services</a>
          <a href="/pricing">Pricing</a>
          <a href="/developers">Developers</a>
          <a href="/company">List your company</a>
        </nav>
        <span className={styles.copy}>
          © {year} CargoLinQ ·{" "}
          <a href="https://kiro.dev" target="_blank" rel="noopener noreferrer" className={styles.kiro}>
            Made with Kiro
          </a>
        </span>
      </div>
    </footer>
  );
}
