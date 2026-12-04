// `POST /logout`: ends the session, removes the cookie and goes to the Log in page. A plain route, so the shared
// header can post to it with a form and needs no import from this feature. `logoutResponse` takes its ports, so
// tests run it without the app's runtime.

import { getRuntime } from "../../app/runtime.ts";
import type { Ports } from "../../lib/step.ts";
import { runStrip } from "../../lib/strip.ts";
import { SESSION_COOKIE } from "./domain.ts";
import { logout } from "./strips/accounts.logout.strip.ts";

/** The session token from the request's cookie header, or null. */
export function sessionTokenOf(request: Request): string | null {
  for (const part of (request.headers.get("cookie") ?? "").split(";")) {
    const [name, ...rest] = part.trim().split("=");
    if (name === SESSION_COOKIE) return rest.join("=") || null;
  }
  return null;
}

/** The Set-Cookie value that removes the session cookie, with the same attributes it was set with. */
export function clearedCookie(secure: boolean): string {
  return `${SESSION_COOKIE}=; Path=/; Max-Age=0; Expires=Thu, 01 Jan 1970 00:00:00 GMT; HttpOnly; SameSite=Lax${secure ? "; Secure" : ""}`;
}

/**
 * Ends the session named by the cookie (if any), then answers 303 to `/login` with the cookie removed. The cookie is
 * removed even when ending the session fails, so the browser is signed out either way; the strip reports the failure.
 */
export async function logoutResponse(request: Request, ports: Ports, secure: boolean): Promise<Response> {
  const token = sessionTokenOf(request);
  if (token !== null) await runStrip(logout, ports, { token });
  return new Response(null, {
    status: 303,
    headers: { location: new URL("/login", request.url).toString(), "set-cookie": clearedCookie(secure), "cache-control": "no-store" },
  });
}

/** The route handler for `POST /logout`. */
export async function handleLogout(request: Request): Promise<Response> {
  const runtime = await getRuntime();
  return logoutResponse(request, runtime.ports, runtime.profile.env !== "local");
}
