import styles from "./AccountTabs.module.css";

export type AccountTab = "keys" | "usage" | "billing" | "company";

const TABS: readonly { id: AccountTab; href: string; text: string }[] = [
  { id: "keys", href: "/keys", text: "API keys" },
  { id: "usage", href: "/usage", text: "Usage" },
  { id: "billing", href: "/billing", text: "Billing" },
  { id: "company", href: "/company", text: "Your company" },
];

/** The tab row the account pages share. The current page carries `aria-current="page"`. */
export function AccountTabs({ current }: { current: AccountTab }) {
  return (
    <div className={styles.band}>
      <div className={styles.inner}>
        <p className={styles.label}>Your account</p>
        <nav aria-label="Your account" className={styles.tabs}>
          {TABS.map((t) => (
            <a key={t.id} href={t.href} className={styles.tab} aria-current={t.id === current ? "page" : undefined}>
              {t.text}
            </a>
          ))}
        </nav>
      </div>
    </div>
  );
}
