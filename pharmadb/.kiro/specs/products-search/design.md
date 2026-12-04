---
created: 2026-12-03
updated: 2026-12-03
amended: 2026-12-03 dropped normalize and trigrams steps; country required in search
---

# Design: Products Search (R1)

Implements `requirements.md`. Domain: `docs/plan/03-domain.md`. Nothing here is proposed beyond what the requirements list, except the items in the last section.

## 1. Facts from the code that shape the design

- A feature is a folder in `src/features/<name>/` with `feature.json` (route stubs), `feature.ts` (`defineFeature`: collections, seed, api parts), `index.ts`, `domain.ts`, `steps/`, `strips/`, `testing.ts`. `profile` and `usage` are the small examples.
- Endpoints are `{ name, auth, input(request, principal), strip }` objects. A route stub passes them to `handleApi` (`src/app/api.ts`), which does key checks, rate limits, quota and metering. So R4.1 needs no new code except `auth: "key"`.
- The database port stores flat scalars, supports `findBy` on `unique` or `indexed` fields, and `batch` (atomic). IDs come from the caller. There is no text search and no composite unique key.
- `pnpm feature enable products --yes` writes the route stubs and edits `src/app/features.ts`.

## 2. Layout

```
src/features/products/
  feature.json  feature.ts  index.ts  domain.ts  testing.ts  demo-data.ts  endpoints.ts
  steps/pure/   parseProduct  parseLookup  parseSearch  rank
  steps/db/     upsert  reindex  getById  expandAliases  findCandidates
  strips/       products.save  products.lookup  products.search   (+ tests)
tests/products.e2e.test.ts
```

## 3. Collections

| Collection | Fields (flat) | Indexes |
|---|---|---|
| `products` | As in `03-domain.md` section 1. `id` = `<country lower>-<regKey>`. `regKey` = regNo lower-cased, only letters and digits. `tlsVerified` boolean. `raw` and `hash` text | `country`, `category`, `regKey` indexed |
| `product_tokens` | `productId`, `token`. `id` = `<productId>:<token>` | `productId`, `token` indexed |
| `aliases` | `term`, `sameAs`. `id` = term | `term` indexed |

Uniqueness of country + regNo comes from `id` (the port rejects a duplicate id). `save` uses get-then-create-or-update, so a second save updates (R1.4).

## 4. Steps (all new)

| Step | Class | In -> Out | Reads / writes |
|---|---|---|---|
| `pure.products.parseProduct` | pure | raw object -> checked product, with `searchText`, `regKey`, `id`. Rejects a missing `source`, `sourceUrl`, `fetchedAt` | |
| `pure.products.parseLookup` | pure | country, regNo -> `{ country, id }`. Unknown country -> `validation` naming `NG`, `GH` | |
| `pure.products.parseSearch` | pure | q, country?, category? -> checked query. Empty or over 100 -> `validation` | |
| `db.products.upsert` | db | checked product -> saved product | r/w `products` |
| `db.products.reindex` | db | saved product -> same, after replacing its tokens in one `batch` | r `product_tokens`, w `product_tokens` |
| `db.products.getById` | db | `{ country, id }` -> product or null | r `products` |
| `db.products.expandAliases` | db | clean words -> words plus aliases | r `aliases` |
| `db.products.findCandidates` | db | trigrams + filters -> candidate products | r `product_tokens`, `products` |
| `pure.products.rank` | pure | query + candidates -> top 20 with `score`, `matchedOn` | |

Text cleaning (`cleanText`) and 3-letter pieces (`trigramsOf`) are plain functions in `domain.ts`. `parseProduct` and `parseSearch` call them, so stored and searched text always match. (Amended 2026-12-03: a generic step cannot carry a product or a query through a strip.)

## 5. Strips

| Strip | Steps | Budget |
|---|---|---|
| `products.save` | parseProduct (sets `searchText` and `tokens`), upsert, reindex | r `products`, `product_tokens`; w the same |
| `products.lookup` | parseLookup, getById | r `products` |
| `products.search` | parseSearch, expandAliases, findCandidates, rank | r `products`, `product_tokens`, `aliases` |

Deviation from `04-features.md`: `index-product` is not a separate strip. Indexing is the last step of `products.save`, so a saved product can never be unindexed. `parseProduct` computes the search text and tokens; `reindex` writes them.

Routing: user errors (`validation`) -> `toast`; `network` -> `retry:2`; rest `abort`.

## 6. Search algorithm

1. `cleanText(q)`. The country is required, so only that country is searched. If the query in reg key form matches a product, it is returned first. A hit scores 1000 and returns first.
2. Words: split. Replace each word with itself plus its aliases (`expandAliases`).
3. Candidates: trigrams of each word (words under 3 letters use the prefix path: `findBy` on `searchText` is not possible, so short queries scan `products` filtered by `country` and keep names starting with the word, capped at 200).
4. For each trigram, `findBy("token", t)` (limit 200). Count shared trigrams per product. Keep products sharing at least half of the query's trigrams, top 100 by count. Load them.
5. Score each: best of edit distance of each query word against each word of name, synonym, ingredients. Allowed distance: 2 for words of 6 letters or more, 1 for shorter. Score = 100 - 20 x distance (exact word = 100), summed over query words, divided by word count. Alias hits score 90. Drop words with no match under the allowed distance. Sort by score, then name. `matchedOn` is the field of the best match.
6. Return up to 20.

All work happens in steps with plain data, so memory and SQLite give the same answer (R3.10). The tests run both.

Limit: a trigram shared by more than 200 products is cut at 200. This is fine for 30 demo products and a first live scrape. Real data of tens of thousands needs an ordering rule (rarest trigrams first). Noted, not built.

## 7. Endpoints

| Endpoint | Route stub | Auth | Input |
|---|---|---|---|
| `products.lookup` | `src/app/api/v1/products/[country]/[regNo]/route.ts` | `key` | Path parts read from `new URL(request.url).pathname` |
| `products.search` | `src/app/api/v1/search/route.ts` | `key` | Query string: `q`, `country` (required), `category` |

Output of lookup: `{ result: "found" | "not_found", product?, message? }`. `message` is the fixed wording from `03-domain.md` rule 6, kept in `domain.ts` in one place. A `not_found` is a success with status 200.

## 8. Demo data

`demo-data.ts` lists 30 products (15 NG, 15 GH, `source=demo`, `sourceUrl` = the register's home page). Includes a brand with a synonym, an ingredient with an alias, one `expired` and one `withdrawn` product. `aliases` get about 12 pairs. `seed` calls the `products.save` strip, so tokens are built the same way as real data. Safe to run twice (R1.4).

## 9. Errors and tests

No error is returned as a value. Strip tests run on `memory` and `sqlite` (`DATABASE_KINDS`). Tests: text helpers, ranking cases (`paracetmol`, `acetaminophen`, `a4 1234`), save twice, missing `source`, bad country, empty `q`, filters, no match. One e2e test with an API key through `handleApi`. Network is not used.

## Open

1. Short query rule (under 3 letters, scan capped at 200). Proposed.
2. `index-product` merged into `products.save`. Proposed.
