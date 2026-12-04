---
created: 2026-12-03
updated: 2026-12-03
status: draft
---

# App Brief: CargoLinQ (working name)

Status `draft`. Becomes approved when you commit it with every row confirmed.

The name is a working name. You asked for "something cargo", and CargoLinQ is your pick (the Q is yours). Change it before stage 2.

This app replaces the first MiniCargo idea (a ride-style cargo service). inDrive already offers that, so it is not viable.

## Decisions

| # | Topic | Decision | Source |
|---|---|---|---|
| 1 | Problem | A new shipper does not know which logistics company to trust. A web search can return the wrong vehicle size, and prices are not clearly commercial. | **You** |
| 2 | What it is | A directory of logistics companies. Shippers search it. Companies on the platform also manage jobs and tracking in it. | **You** |
| 3 | Sample user | Kwame, a new shipper. He looks for a company by what he moves (drugs, food, tyres, mixed), vehicle size and distance. | **You** |
| 4 | Users and roles | Shipper, logistics company, admin. | Default |
| 5 | Listings | Two kinds. **Verified**: signed up, papers checked by an admin. **No account**: scraped from the web, shows contact details only, tagged "No account". | **You** |
| 6 | AI search | The AI only turns the shipper's words into a normal query (cargo type, vehicle size, route, price type). Results show in the same list as manual search. There is no chat. No-account listings can appear in the results, tagged. | **You** |
| 7 | Money | Shippers: free. Companies: a monthly plan for job and tracking tools. | Default |
| 8 | Platforms | Website, phone first. API after. | Default |
| 9 | Tracking | The company sets the job status by hand: picked up, on the way, delivered. No GPS in the first version. | Default |
| 10 | Prices | A company posts price rules. No payments between shippers and companies in the first version. | Default |
| 11 | Verification | An admin checks papers by hand. | Default |
| 12 | Countries | Ghana first. English. Currency: GHS. | **You** |
| 13 | Location | `/home/ramsey-root/dev_env/cargolinq`, cloned from the skeleton. | Default |
| 14 | Out of scope | Payments between shippers and companies. Live GPS. Ride-hailing. Chat-style AI. | Default |

## Rules that follow

- A shipper cannot edit a no-account listing. A company can claim its own listing later.
- A no-account listing never shows a price or a "verified" mark. It shows the source link and the date it was fetched.
- The AI never invents a company. It only fills the search filters.

## Hard limits

- Deadline: Dec 4, 2026, 2:00 PM PT. This is the same date as the products API. Only a small slice of this app fits before it.

## Answers to the open questions

1. **No-account sources.** Public Ghana business directories and company sites. Stage 2 checks each site's `robots.txt` and terms before scraping. Not Google Maps (its terms forbid scraping).
2. **Paying to be verified.** No. Verification is free. Only the job and tracking tools are paid.
3. **Deadline.** The deadline is Dec 4, 2026, 2:00 PM PT. Build the parts that fit before it. Build the rest after the contest. Which parts fit is set in stage 4.
