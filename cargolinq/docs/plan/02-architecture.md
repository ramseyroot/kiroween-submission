---
created: 2026-12-03
updated: 2026-12-04
status: draft
---

# Architecture: CargoLinQ

Status `draft`. Follows `01-brief.md`. Becomes approved when you commit it.

## 1. Parts

| Part | Job | Runs on | When |
|---|---|---|---|
| App (website and API) | Search, company list, keys, plans, billing | Cloudflare Worker | Contest |
| AI filter step | Turns the shipper's words into search filters | Inside the app, through the new `Llm` port | Contest, if time allows |
| Directory scraper | Reads public Ghana directories into no-account listings | GitHub Actions | After the contest |

## 2. Adapters per profile

| Port | `local` | `dev` | `prod` |
|---|---|---|---|
| Database | Existing local adapter | Cloudflare D1 (dev) | Cloudflare D1 (prod) |
| Llm (new) | Canned filters | Canned filters (the profile rules refuse a host shared with prod) | Claude (Anthropic API) |
| Source reader (new) | Saved pages | Live | Live |
| Payments | Fake | Provider test mode | Live |
| Logger | Pretty | JSON | JSON |

`Llm` and `Source reader` are new ports. Each gets a fake adapter first, so everything runs offline. `Source reader` is built after the contest.

## 3. Data each part owns

| Part | Writes | Reads |
|---|---|---|
| App | Companies, vehicles, listings, users, keys, usage | All of them |
| Directory scraper | No-account listings only | Source pages |
| AI filter step | Nothing | The shipper's text |

- Each no-account listing stores its source link and the date it was fetched.
- Seed data for the contest demo is marked `source: seed`.

## 4. AI rules

- The `Llm` port returns filters only (cargo type, vehicle size, route, price type). It never returns companies.
- The filters are checked against the same schema as manual search. A bad answer is rejected, and plain search still works.
- Model: a small, cheap Claude model. Calls are capped per user per day.
- The API key is a secret per profile. It is never in code or logs.
- Only the shipper's search text is sent to the model. No personal data.

## 5. Hosting

- Cloudflare: one Worker app and one D1 database, with a separate dev copy.
- The scraper runs on GitHub Actions and writes through the app's API with a secret key.

## 6. External services and test options

| Service | Test option |
|---|---|
| Anthropic API | `local` and `dev` use canned filters. A live check runs from `pnpm llm:smoke` with a key kept in the shell, and a spend cap on that key |
| Payments provider | Test mode |
| Directory sites | Saved pages for tests. Rules checked per site before any live scrape |

## 7. Offline local setup

- `APP_ENV=local` runs with no network: local database, canned filters, fake payments.
- A seed command loads a few verified and no-account companies, so Kwame's search works in a demo.
