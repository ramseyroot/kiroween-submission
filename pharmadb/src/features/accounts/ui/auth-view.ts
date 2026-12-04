// The Log in and Sign up pages' texts per mode, so they can be tested without a browser. Nothing here imports React.

export type AuthMode = "login" | "signup";

/** The password rule, the same as the Auth port's (10 to 200 characters). */
export const PASSWORD_MIN = 10;
export const PASSWORD_MAX = 200;
export const PASSWORD_RULE = `At least ${PASSWORD_MIN} characters.`;

export type AuthText = {
  title: string;
  intro: string;
  button: string;
  busy: string;
  other: { lead: string; href: string; label: string };
  autocomplete: "current-password" | "new-password";
};

const TEXT: Record<AuthMode, AuthText> = {
  login: {
    title: "Log in",
    intro: "Log in to manage your API keys, see your usage and change your plan.",
    button: "Log in",
    busy: "Logging in…",
    other: { lead: "New here?", href: "/signup", label: "Create an account" },
    autocomplete: "current-password",
  },
  signup: {
    title: "Create an account",
    intro: "A free account gives you an API key for the PharmaDB APIs.",
    button: "Create account",
    busy: "Creating account…",
    other: { lead: "Already have an account?", href: "/login", label: "Log in" },
    autocomplete: "new-password",
  },
};

export function authText(mode: AuthMode): AuthText {
  return TEXT[mode];
}

/** What an account gives, for the side panel. */
export const ACCOUNT_POINTS: readonly { title: string; text: string }[] = [
  { title: "API keys", text: "One key works for every PharmaDB API. Create, rotate and revoke keys yourself." },
  { title: "Usage dashboard", text: "Requests per month and per endpoint, against your plan's limit." },
  { title: "Plans", text: "Start on Free. Move to Pro when you need higher limits." },
];

/** An example key prefix for the side panel. Not a real key. */
export const EXAMPLE_KEY = "sk_a1b2c3d4_…";

export const NO_ACCOUNT_NEEDED = { lead: "Checking a product?", href: "/check", label: "No account needed" };

/** Where the user lands after logging in or signing up. */
export const AFTER_SIGN_IN = "/keys";

/** The Show / Hide button's label for the password field. */
export function revealLabel(shown: boolean): string {
  return shown ? "Hide" : "Show";
}
