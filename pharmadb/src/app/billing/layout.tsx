// The developer area's Billing page: its own title, and kept out of search results (robots.ts blocks it too).
import type { ReactNode } from "react";

export const metadata = { title: "Billing | PharmaDB", robots: { index: false, follow: false }, alternates: { canonical: "/billing" } };

export default function Layout({ children }: { children: ReactNode }) {
  return children;
}
