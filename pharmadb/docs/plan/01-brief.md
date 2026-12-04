---
created: 2026-12-03
updated: 2026-12-03
status: draft
---

# App Brief: NAFDAC / Ghana FDA Product Check API

Status `draft`. Becomes approved when you commit it with every row confirmed.

## Decisions

| # | Topic | Decision | Source |
|---|---|---|---|
| 1 | Problem | People cannot quickly check if a food, drug or cosmetic is registered. Fake products are sold. | Default |
| 2 | Data | Records scraped from the NAFDAC (Nigeria) and Ghana FDA public registers. Scrape every 6 hours. A second job checks for the latest updates. Each record keeps source, URL and fetched time. | **You** |
| 3 | Users | Developers (API key). Consumers (web page to check a product). | Default |
| 4 | Money | Free tier, then paid per call. Uses api-keys, billing, usage. | Default |
| 5 | Platforms | API first. One check page second. | Default |
| 6 | Countries | Nigeria, Ghana. English. Currency: USD base, NGN and GHS converter. | **You** |
| 7 | Location | `/home/ramsey-root/dev_env/nafdac-fda-api`, cloned from the skeleton. | Default |
| 8 | Out of scope | Mobile app. Medical advice. | **You** |

## Hard limits

- Deadline: Dec 4, 2026, 2:00 PM PT.
- The scraper runs outside the app. Stage 2 says where.

## Answers to the open questions

1. **Scraping rules (checked 2026-12-03).**
   - NAFDAC Greenbook: `robots.txt` is `Disallow:` (empty), so crawling is allowed. No terms page found. The page loads rows by script, so the scraper must call its data request. We rate-limit and send a clear user agent.
   - Ghana FDA: no terms page found. `robots.txt` could not be read. The site's TLS certificate is **expired**. Superseded by decision 5 (checks off for this host only).
   - Both sources are public registers. We link back to the source on every record.
2. **Currency.** USD is the base. A converter shows NGN and GHS. Rates come from a free rates feed, cached daily. Billing charges USD only.
3. **Scheduler.** UptimeRobot pings a long, random, secret path every 5 minutes. That path runs the 6-hour scrape if it is due, and the update check. Each ping is cheap if nothing is due. The path lives in a secret, not in code or logs.

## Decisions after review

4. **Host: Cloudflare (you chose).** Workers can run a timer (cron trigger) every 6 hours, so UptimeRobot is optional, not required. Keep the secret path as a backup trigger.
5. **Ghana certificate (you chose).** Certificate checks are off for `verifypermit.fdaghana.gov.gh` only. Every other host keeps them on. Each Ghana record is marked `tls_verified: false`. The data is public and read-only.
   - **Conflict:** a Cloudflare Worker cannot skip certificate checks. The Ghana scraper must run elsewhere (proposed: a GitHub Actions job every 6 hours) and send records to the app's API with a secret key. NAFDAC can be scraped from the Worker.

## Still open

1. Is a GitHub Actions job for the Ghana scrape OK?
2. Does the Next.js app run on Workers for you (needs an adapter, checked in stage 2)?
