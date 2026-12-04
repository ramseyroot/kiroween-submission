// The developer area's API keys page: its own title, and kept out of search results (robots.ts blocks it too).
import type { ReactNode } from "react";

export const metadata = { title: "API keys | PharmaDB", robots: { index: false, follow: false }, alternates: { canonical: "/keys" } };

export default function Layout({ children }: { children: ReactNode }) {
  return children;
}
