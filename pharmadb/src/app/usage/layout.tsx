// The developer area's Usage page: its own title, and kept out of search results (robots.ts blocks it too).
import type { ReactNode } from "react";

export const metadata = { title: "Usage | PharmaDB", robots: { index: false, follow: false }, alternates: { canonical: "/usage" } };

export default function Layout({ children }: { children: ReactNode }) {
  return children;
}
