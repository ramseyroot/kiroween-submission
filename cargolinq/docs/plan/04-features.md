---
created: 2026-12-03
updated: 2026-12-04
status: draft
---

# Feature Map: CargoLinQ

Status `draft`. Follows `03-domain.md`. Becomes approved when you commit it.

Every strip has one trigger, one receiver, and three end states: success, user error, internal error.

## Release 1: before the contest

| Feature | Strip | Trigger | Reads | Writes |
|---|---|---|---|---|
| Directory | `companies.list` | Page open | Company, Vehicle, Service | - |
| Directory | `companies.get` | Click a company | Company | - |
| Search | `search.run` | Filter form sent | Company, Vehicle, Service | Search |
| AI search | `search.ai` | Text sent | The text, through `Llm` | Search, then runs `search.run` |
| Company profile | `companies.save` | Company edits its profile | Company | Company, Vehicle, Service |
| Seed | `seed.load` | Command | - | Seed rows (`source: seed`) |
| Accounts, API keys, plans, billing, usage | From the skeleton | - | - | Reuse |

- `search.ai` sends the AI's filters through the same check as manual search.
- If the AI fails, the shipper sees "AI is off, use the filters" and the normal list.
- New parts needed: the `Llm` port (canned adapter and Claude adapter) and the seed command.

**Demo path:** Kwame opens the list, types "40 boxes of tyres to Kumasi", and the AI fills the filters. He sees verified and "No account" companies in one list.

## Release 2: after the contest

| Feature | Strips |
|---|---|
| Claim | `companies.claim` |
| Verification | `verification.submit`, `verification.decide` |
| Jobs and tracking | `jobs.request`, `jobs.accept`, `jobs.setStatus` |
| Paid limits | Plan limits for job tools |

## Release 3: after the contest

| Feature | Strips |
|---|---|
| Scraping | `scrape.directory`, one strip per source |
| Staleness | `source.recheck`: marks a listing stale after two missed runs, never deletes it |

## Skeleton parts per release

- **Release 1:** accounts, API keys, plans, billing, usage (all exist), plus the `Llm` port and the seed command.
- **Release 2:** the same, plus file storage for papers.
- **Release 3:** the `Source reader` port.

## Next

Stage 5: one feature spec per feature in `.kiro/specs/`, in release order, following `docs/change-process.md`.
