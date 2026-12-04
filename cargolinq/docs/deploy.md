---
created: 2026-12-04
updated: 2026-12-04
---

# Deploy CargoLinQ to Cloudflare Workers

CargoLinQ runs as a Worker with a D1 database, on the `workers` profile. Spec: `.kiro/specs/cloudflare-deploy/`. The setup is copied from the products API (`nafdac-fda-api`, spec `cloudflare-deploy`).

## Live

- Address: [cargolinq.kampuscrave.workers.dev](https://cargolinq.kampuscrave.workers.dev).
- Worker `cargolinq`. D1 database `cargolinq-db`. Same Cloudflare account as the products API.
- 2026-12-04: version `2b398b0e-417a-44d7-bd96-d3e4b92dbdbe`.
- `APP_SEED=1`: the first request adds the 12 seed companies and the demo account. The seeds are idempotent.
- Demo sign-in: `demo@example.com` / `demo-password-123`.

## What is fake on this profile

- **Payments** use the fake provider. No money moves.
- **The AI box** uses the canned model: it knows three phrases ("tyres to Kumasi", "medicine to Tamale", "frozen food in Accra"). Any other text gives the full list with "AI is off, use the filters". No model is called and no key is used.
- **The companies** are seed data, marked `source: seed`. The four "No account" companies have example source links.

## Steps

Run these in `/home/ramsey-root/dev_env/cargolinq`. Step 1 needs you, because it uses your Cloudflare account.

1. **Log in** (opens a browser): `npx cf auth login`. Check with `npx cf auth whoami`.
2. **Deploy**: `pnpm deploy:vinext`. It builds and uploads the Worker. The `DB` binding is declared in `cloudflare.config.ts`.
3. **Check**:
   - `/companies` shows the list, verified first.
   - `/companies/seed-c09` says "Not on CargoLinQ yet" and shows the source.
   - `curl "<url>/api/v1/search?cargo=tyres"` gives cards.
   - `curl -X POST "<url>/api/v1/search/ai"` gives 401 without a sign-in.

Checked on 2026-12-04 after the deploy: all four pass. The AI box after a sign-in was not checked on the live site; it is covered by the tests.

## Cautions

- **The demo password is public.** Anyone can sign in as the demo account and add a company. Change or remove the demo account after judging.
- **Free plan limits.** About 100,000 row writes a day. The search reads the three company tables on each request, which is fine for the seed data.
- **Production** needs its own Worker, its own D1 database, the real model (`ANTHROPIC_API_KEY`, `LLM_MODEL`) and a real payment provider.
- **Undo**: delete the Worker `cargolinq` and the D1 database `cargolinq-db` in the Cloudflare dashboard.
