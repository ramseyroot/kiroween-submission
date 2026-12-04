---
created: 2026-12-03
updated: 2026-12-03
---

# Requirements Document: PharmaDB brand, no demo data, SEO (feature F5)

## Introduction

The app is called **PharmaDB**. The domain `pharmadb.africa` will be bought later. This spec renames the site, applies design C ("two registers"), adds the Kiro logo, removes all demo data and every sign of it, and adds the basics of search engine optimisation (SEO).

It does not cover: the real scrape (R2), the production Worker and database, security hardening, legal text, backups. Those stay open (see `docs/coverage/nafdac-fda-api.md`).

Decisions made by the user on 2026-12-03: design C, Cloudflare Workers Free plan, wipe the live demo data now.

**Done already (live):** the `products` and `product_tokens` tables of the live D1 database were emptied. The 12 aliases stay, because they are not demo data (common names such as acetaminophen = paracetamol). The site now answers "no entries" to every search until real data is loaded.

## Requirements

### 1. Name and design

1.1 Every page says PharmaDB: title, header wordmark, footer, metadata, README. No page says "Product Register Check".
1.2 The home page follows design C: two country tiles (Nigeria, Ghana), each in its own colours, with the search box under the chosen tile. A phone at 360 px has no sideways scroll.
1.3 The footer shows the Kiro logo (the purple icon from kiro.dev) beside the words "Made with Kiro", linking to https://kiro.dev.
1.4 Colours pass contrast 4.5:1 for text, in the light scheme and the dark scheme.

### 2. No demo data, no sign of it

2.1 No product in the code or the live database has `source: "demo"`. The value no longer exists.
2.2 The page shows no "Demo data" badge and no demo notice. The functions `demoNotice` and `DEMO_NOTICE` are removed.
2.3 The deployed Worker adds no product and no account at startup (profile `workers`, no `APP_SEED`). The local profile and the tests still seed test products and one local account.
2.4 The live database holds no demo account and no demo API key. The local account exists only in the local profile and in tests.
2.5 With an empty database the page shows the plain "No entries found in our copy of the register" note. It never says a product is fake or genuine.
2.6 The README, `docs/deploy.md` and the page contain no word "demo" that describes the live site.

### 3. SEO

3.1 Each page has a unique `<title>` and meta description. The home page title contains "PharmaDB" and "NAFDAC" and "Ghana FDA".
3.2 A canonical link and absolute URLs come from the setting `SITE_URL`. Its default is the Workers address. Changing it to `https://pharmadb.africa` is one setting.
3.3 `/robots.txt` allows crawling of `/` and blocks `/api/`, `/keys`, `/usage`, `/billing`, `/login`, `/signup`.
3.4 `/sitemap.xml` lists the home page and the two country pages. Country pages (`/ng`, `/gh`) exist so each register has its own address, title and description.
3.5 Open Graph and Twitter card tags, with one image.
3.6 One JSON-LD block of type `WebSite` with a `SearchAction`.
3.7 One `<h1>` per page, a `lang` attribute, and alt text on images.
3.8 Pages that need a login are blocked in `robots.txt` (3.3). A `noindex` tag on them needs edits in other features and is left for later.

### 4. Checks

4.1 `pnpm check` passes.
4.2 The live site is read in a browser at 360 px and 1200 px, in both colour schemes. Screenshots are kept in `.cloudflare/shots/`.
4.3 A Lighthouse run on the live home page is recorded in `progress.md` with its four scores. The target is 90 or more for Accessibility, Best Practices and SEO. The Performance score is only recorded.
