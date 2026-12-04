// The shell's decisions as plain data and functions: which links the header shows, which one is active, and
// what the footer lists. The header and footer only draw this. Nothing here imports React.

import { COUNTRIES } from "../countries.ts";

export type NavItem = { href: string; label: string };

/** The one wording of the source-errors note, used in the footer, on Check, under results, on Landing and API & services. */
export const SOURCE_ERRORS_NOTE =
  "PharmaDB copies records exactly as the regulator publishes them, errors included. Some errors are already on the NAFDAC or Ghana FDA website.";

export const NOT_MEDICAL_ADVICE = "Not medical advice";

export const GUEST_NAV: readonly NavItem[] = [
  { href: "/check", label: "Check" },
  { href: "/services", label: "API & services" },
  { href: "/pricing", label: "Pricing" },
  { href: "/docs", label: "Docs" },
];

export const SIGNED_IN_NAV: readonly NavItem[] = [
  { href: "/check", label: "Check" },
  { href: "/keys", label: "API keys" },
  { href: "/usage", label: "Usage" },
  { href: "/billing", label: "Billing" },
  { href: "/docs", label: "Docs" },
];

/** The developer pages in the account menu (header button and the side menu on Keys, Usage and Billing). */
export const ACCOUNT_ITEMS: readonly NavItem[] = [
  { href: "/keys", label: "API keys" },
  { href: "/usage", label: "Usage" },
  { href: "/billing", label: "Billing" },
  { href: "/docs", label: "Docs" },
];

export function navItems(signedIn: boolean): readonly NavItem[] {
  return signedIn ? SIGNED_IN_NAV : GUEST_NAV;
}

/** Pages that belong under a nav link without sharing its path: the country pages are Check pages. */
const ALIASES: Record<string, readonly string[]> = { "/check": ["/ng", "/gh"] };

/** True when `path` is the page of `href`, or below it. The query string is ignored. */
export function isActive(path: string, href: string): boolean {
  const p = (path.split(/[?#]/)[0] ?? "").replace(/\/+$/, "") || "/";
  if (p === href) return true;
  if (href !== "/" && p.startsWith(`${href}/`)) return true;
  return (ALIASES[href] ?? []).some((a) => p === a || p.startsWith(`${a}/`));
}

export type FooterGroup = { title: string; links: readonly (NavItem & { external?: boolean })[] };

export function footerGroups(): FooterGroup[] {
  return [
    {
      title: "Product",
      links: [
        { href: "/check", label: "Check a product" },
        { href: "/services", label: "API & services" },
        { href: "/pricing", label: "Pricing" },
      ],
    },
    {
      title: "Developers",
      links: [
        { href: "/docs", label: "Docs" },
        { href: "/keys", label: "API keys" },
        { href: "/usage", label: "Usage" },
        { href: "/billing", label: "Billing" },
      ],
    },
    {
      title: "Registers",
      links: COUNTRIES.flatMap((c) => [
        { href: c.page, label: `${c.name}: ${c.register}` },
        { href: c.site, label: c.siteLabel, external: true },
      ]),
    },
  ];
}

export const COPYRIGHT = `© 2026 PharmaDB · ${NOT_MEDICAL_ADVICE}`;
