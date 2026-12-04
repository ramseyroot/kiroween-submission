---
created: 2026-12-04
updated: 2026-12-04
---

# Design: Company form keeps what was sent

## D1. Change

Only `src/features/companies/ui/CompanyEditor.tsx` changes. It wraps the action from `useActionState`:

1. On submit it reads the form with `rawProfileOf(formData)` and keeps it in state, with a counter.
2. It then calls the action as before.
3. It renders `CompanyForm` with the kept values (or the page-load values before the first submit) and `key` set to the counter, so the form is mounted again with the sent values as its defaults. React's reset after the action then has nothing to clear.

`form.ts` imports only types, so the client can import it. `CompanyForm`, the stories, the action and the strip stay as they are. `CompanyForm` already shows every end state, so no story is added.

## D2. Check

No test renders React components in this repository. The check is a Playwright run on the built app (`local` profile): sign in, fill the form, save, and read the fields after the success message; then send a bad phone number and read the fields after the error. Then `pnpm check`.
