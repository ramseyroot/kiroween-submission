import type { ReactNode } from "react";
import "@fontsource/barlow/400.css";
import "@fontsource/barlow/600.css";
import "@fontsource/barlow/700.css";
import "@fontsource/barlow-condensed/700.css";
import "../shared/ui/theme.css";
import { signOutAction } from "./sign-out.ts";
import { SiteFooter } from "../shared/ui/SiteFooter/SiteFooter.tsx";
import { SiteHeader } from "../shared/ui/SiteHeader/SiteHeader.tsx";
import { currentPrincipal } from "./session.ts";

export const metadata = { title: "CargoLinQ" };

/** The shell on every page. Who is looking comes from the Auth port (`currentPrincipal`), not from a strip. */
export default async function RootLayout({ children }: { children: ReactNode }) {
  const principal = await currentPrincipal();
  return (
    <html lang="en">
      <body>
        <SiteHeader signedIn={principal.kind !== "anonymous"} logout={signOutAction} />
        {children}
        <SiteFooter year={new Date().getUTCFullYear()} />
      </body>
    </html>
  );
}
