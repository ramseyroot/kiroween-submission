// The public address of the site. Today it is the Workers address. When pharmadb.africa is bought, set SITE_URL to it.
export const DEFAULT_SITE_URL = "https://nafdac-fda-api.kampuscrave.workers.dev";

export function siteUrl(): string {
  const raw = typeof process === "undefined" ? undefined : process.env.SITE_URL;
  const value = raw !== undefined && /^https:\/\/[^\s/]+$/.test(raw.trim()) ? raw.trim() : DEFAULT_SITE_URL;
  return value;
}
