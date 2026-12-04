import { AuthEditor } from "./ui/AuthEditor.tsx";

// The pages in one file, because a route stub may import only this file (rule R42). Each stub re-exports one of them.
// The layout already has the page's <main>, so these render none.

export const loginMetadata = { title: "Log in | PharmaDB", robots: { index: false }, alternates: { canonical: "/login" } };
export const signupMetadata = { title: "Create an account | PharmaDB", description: "A free PharmaDB account gives you an API key for the PharmaDB APIs.", alternates: { canonical: "/signup" } };

export function LoginPage() {
  return <AuthEditor mode="login" />;
}

export function SignupPage() {
  return <AuthEditor mode="signup" />;
}

/** `POST /logout`: the shared header's log out form posts here, so no other code imports this feature. */
export { handleLogout } from "./logout.ts";
