import type { ReactNode } from "react";
import { cookies } from "next/headers.js";
import { siteUrl } from "./site.ts";
import { SESSION_COOKIE } from "../shared/session.ts";
import { THEME_CSS } from "../shared/ui/theme.ts";
import { Header } from "../shared/ui/Header/Header.tsx";
import { Footer } from "../shared/ui/Footer/Footer.tsx";

const TITLE = "PharmaDB: check a product in the NAFDAC and Ghana FDA registers";
const DESCRIPTION = "PharmaDB searches copies of the NAFDAC (Nigeria) and Ghana FDA registers. Spelling mistakes and common names are fine.";

export const metadata = {
  metadataBase: new URL(siteUrl()),
  title: TITLE,
  description: DESCRIPTION,
  alternates: { canonical: "/" },
  openGraph: { title: TITLE, description: DESCRIPTION, siteName: "PharmaDB", type: "website", locale: "en_NG" },
  twitter: { card: "summary_large_image", title: TITLE, description: DESCRIPTION },
};

export const viewport = { width: "device-width", initialScale: 1 };

/**
 * The shell of every page: the theme, the header and the footer. The header shows the signed-in links when the
 * session cookie is present. It does not look the session up, so a page costs no database read for the header;
 * a stale cookie only changes the links, and the developer pages still check the session themselves.
 */
export default async function RootLayout({ children }: { children: ReactNode }) {
  const signedIn = (await cookies()).get(SESSION_COOKIE) !== undefined;
  return (
    <html lang="en">
      <head>
        <link rel="preload" href="/fonts/ibm-plex-sans-400.woff2" as="font" type="font/woff2" crossOrigin="anonymous" />
        <link rel="preload" href="/fonts/ibm-plex-sans-600.woff2" as="font" type="font/woff2" crossOrigin="anonymous" />
      </head>
      <body>
        <style>{THEME_CSS}</style>
        <Header signedIn={signedIn} />
        <main id="main" className="site-main">
          {children}
        </main>
        <Footer />
      </body>
    </html>
  );
}
