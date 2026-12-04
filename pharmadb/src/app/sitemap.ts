import { siteUrl } from "./site.ts";

/** The public pages. The developer area, the API and the auth pages stay out (see robots.ts). */
const PAGES: readonly { path: string; changeFrequency: "daily" | "weekly" | "monthly"; priority: number }[] = [
  { path: "", changeFrequency: "weekly", priority: 1 },
  { path: "/check", changeFrequency: "daily", priority: 0.9 },
  { path: "/ng", changeFrequency: "daily", priority: 0.8 },
  { path: "/gh", changeFrequency: "daily", priority: 0.8 },
  { path: "/services", changeFrequency: "monthly", priority: 0.7 },
  { path: "/pricing", changeFrequency: "monthly", priority: 0.6 },
  { path: "/docs", changeFrequency: "monthly", priority: 0.6 },
];

export default function sitemap() {
  const base = siteUrl();
  return PAGES.map((p) => ({ url: `${base}${p.path}`, changeFrequency: p.changeFrequency, priority: p.priority }));
}
