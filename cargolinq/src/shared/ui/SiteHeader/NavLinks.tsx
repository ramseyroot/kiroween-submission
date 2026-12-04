"use client";

import { usePathname } from "next/navigation.js";
import styles from "./SiteHeader.module.css";

export const NAV: readonly { href: string; text: string; match: readonly string[] }[] = [
  { href: "/search", text: "Search", match: ["/search", "/companies"] },
  { href: "/services", text: "Services", match: ["/services"] },
  { href: "/pricing", text: "Pricing", match: ["/pricing"] },
  { href: "/developers", text: "Developers", match: ["/developers"] },
  { href: "/company", text: "List your company", match: ["/company"] },
];

const isAt = (path: string, prefix: string) => path === prefix || path.startsWith(`${prefix}/`);

/** The main nav. Reads the address to mark the current item; a story may pass `pathname` instead. */
export function NavLinks({ pathname }: { pathname?: string }) {
  const fromRouter = usePathname();
  const path = pathname ?? fromRouter ?? "/";
  return (
    <nav aria-label="Main" className={styles.nav}>
      {NAV.map((item) => (
        <a key={item.href} href={item.href} className={styles.navLink} aria-current={item.match.some((m) => isAt(path, m)) ? "page" : undefined}>
          {item.text}
        </a>
      ))}
    </nav>
  );
}
