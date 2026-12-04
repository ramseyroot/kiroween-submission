"use server";

// The header's sign-out. It lives in src/app because the accounts feature does not export its Server Actions, so the
// layout calls the feature's public `logout` strip, as accounts/actions.ts does, and removes the session cookie.

import { cookies } from "next/headers.js";
import { redirect } from "next/navigation.js";
import { logout } from "../features/accounts/index.ts";
import { runStrip } from "../lib/strip.ts";
import { SESSION_COOKIE } from "../shared/session.ts";
import { getRuntime } from "./runtime.ts";

/** Ends the session and removes the cookie, then sends the user to the sign-in page. */
export async function signOutAction(): Promise<void> {
  const jar = await cookies();
  const token = jar.get(SESSION_COOKIE)?.value;
  if (token) {
    const runtime = await getRuntime();
    await runStrip(logout, runtime.ports, { token });
  }
  jar.delete(SESSION_COOKIE);
  redirect("/login");
}
