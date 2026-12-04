---
created: 2026-12-03
updated: 2026-12-04
---

# App Coverage: CargoLinQ

Item details are in `docs/app-parts-checklist.md`. Numbers match that file.

Statuses (exact text):

- `planned`: needed, and covered. Reference must be a path to an existing spec, strip, or doc (relative to the repo root).
- `unplanned`: needed, not yet covered. This is a visible gap.
- `not-needed`: deliberately skipped. Reference must give a reason.
- `deferred`: later. Reference must give the trigger (for example, "when we have paying users").

An empty status counts as a gap. Run `node scripts/check-coverage.mjs docs/coverage/cargolinq.md` to check.

Proposed statuses. They become final when you commit this file.

| # | Item | Status | Reference or reason |
|---|------|--------|---------------------|
| 1 | Config and secrets | planned | docs/plan/02-architecture.md |
| 2 | Logging | planned | src/ports/logger.ts |
| 3 | Error model | planned | src/lib/result.ts |
| 4 | Validation | planned | docs/plan/04-features.md |
| 5 | Database | planned | docs/plan/03-domain.md |
| 6 | Auth (human and API) | planned | .kiro/specs/platform-parts/design.md |
| 7 | Authorization | planned | .kiro/specs/platform-parts/design.md |
| 8 | Testing | planned | .kiro/specs/enforcement-setup/design.md |
| 9 | CI and DevOps basics | planned | docs/plan/02-architecture.md |
| 10 | Payments and billing | planned | .kiro/specs/platform-parts/design.md |
| 11 | Plans and entitlements | planned | .kiro/specs/platform-parts/design.md |
| 12 | Metering and usage tracking | planned | .kiro/specs/platform-parts/design.md |
| 13 | Rate limiting and quotas | planned | .kiro/specs/platform-parts/design.md |
| 14 | Abuse and fraud controls | deferred | when fake companies or spam listings appear |
| 15 | API design conventions | planned | docs/plan/04-features.md |
| 16 | API documentation | deferred | when the API is opened to developers, after release 2 |
| 17 | API keys portal | planned | .kiro/specs/platform-parts/design.md |
| 18 | SDKs and examples | not-needed | Website first; no developer audience yet |
| 19 | Outbound webhooks | deferred | when companies ask for job status callbacks, after release 2 |
| 20 | Structured logs and log search | planned | docs/plan/02-architecture.md |
| 21 | Metrics | deferred | after the contest, when the Worker is live |
| 22 | Tracing | not-needed | Logs carry stripId; no tracing service for the first release |
| 23 | Error tracking | deferred | after the contest, add Cloudflare logs first |
| 24 | Alerting and uptime checks | deferred | after the contest, UptimeRobot on the app |
| 25 | Audit log | deferred | with verification in release 2: who approved which company |
| 26 | Status page | not-needed | UptimeRobot is the uptime view |
| 27 | Deployment target | planned | docs/plan/02-architecture.md |
| 28 | Environments | planned | docs/plan/02-architecture.md |
| 29 | Background jobs and queues | deferred | with the scraper, release 3 |
| 30 | Caching | deferred | when search load needs it |
| 31 | File storage | deferred | with verification papers, release 2 |
| 32 | Backups and recovery | deferred | before real paying users; D1 export |
| 33 | Security hardening | deferred | before the public deploy: secrets, headers, spend cap on the Claude key |
| 34 | Transactional email | deferred | with verification results and job updates, release 2 |
| 35 | Website pieces | planned | docs/plan/04-features.md |
| 36 | Admin tools | deferred | with verification, release 2 |
| 37 | Analytics | not-needed | Not needed for the first release |
| 38 | Legal and compliance | deferred | before launch: terms, privacy text, source attribution for no-account listings |
| 39 | Feature flags | not-needed | Features switch off through feature.json |
| 40 | Internationalization | deferred | when a second language is needed |
| 41 | Shared API client (mobile) | not-needed | Website, phone first; no mobile app |
| 42 | Mobile auth | not-needed | No mobile app |
| 43 | Push notifications | not-needed | No mobile app |
| 44 | App store billing | not-needed | No mobile app |
| 45 | Offline and sync | not-needed | No mobile app |
| 46 | Crash reporting and release process | not-needed | No mobile app |
| 47 | Force-update mechanism | not-needed | No mobile app |
| 48 | Provider ports and contract tests | planned | docs/provider-ports.md |
| 49 | Step manifests, budgets, and catalog | planned | docs/function-strips-plan.md |
| 50 | Conformance checks and agent guardrails | planned | .kiro/specs/enforcement-setup/design.md |
| 51 | Ingestion pipeline | deferred | release 3, the directory scraper |
| 52 | Source terms and licensing | planned | docs/plan/01-brief.md |
| 53 | Provenance and freshness | planned | docs/plan/03-domain.md |
| 54 | Search and indexing | planned | docs/plan/04-features.md |
| 55 | AI features and output safeguards | planned | docs/plan/02-architecture.md |
| 56 | Geo and maps | deferred | when region matching is not enough; maps and distance after release 2 |
| 57 | Pricing engine | not-needed | Companies post price rules as text; no engine |
| 58 | Matching and dispatch | not-needed | The shipper chooses from the list; no dispatch |
| 59 | Realtime state | not-needed | Job status is set by hand; no live updates |
| 60 | Roles and verification | deferred | release 2: shipper, company and admin roles, paper checks |
| 61 | Payouts, splits, and disputes | not-needed | No payments between shippers and companies |
| 62 | Ratings and reviews | deferred | when there are completed jobs, after release 2 |
| 63 | SMS and messaging notifications | deferred | with job status updates, release 2 |
