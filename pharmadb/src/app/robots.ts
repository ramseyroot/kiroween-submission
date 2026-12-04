import { siteUrl } from "./site.ts";

export default function robots() {
  return {
    rules: [{ userAgent: "*", allow: "/", disallow: ["/api/", "/keys", "/usage", "/billing", "/login", "/signup", "/logout"] }],
    sitemap: `${siteUrl()}/sitemap.xml`,
  };
}
