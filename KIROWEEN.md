# Kiroween 2026: submission checklist, write-up and video script

Category: **Skeleton Crew**. Deadline: **December 4, 2026, 2:00 PM Pacific**. No late entries.

## 1. Rules checklist

| Rule | Where it is met | Status |
|---|---|---|
| Built with Kiro, enough use of it | `.kiro/` in every folder: specs, hooks, steering. Write-up section 3 below | Done |
| A lean template and two distinct apps from it | `skeleton-crew/`, `pharmadb/`, `cargolinq/` | Done |
| Two separate folders for the two apps | `pharmadb/` and `cargolinq/` | Done |
| Public GitHub repo with all source, assets and run instructions | This repo. Root `README.md`, "Run an app" | Done |
| Open source license that GitHub shows in the About section | `LICENSE` (AGPL-3.0). GitHub detects it | Done |
| `/.kiro` at the repo root, not ignored | `.kiro/` at the root. No `.gitignore` lists it | Done |
| New project, made after October 30, 2026. Disclose existing code | First commit of the template: 2026-11-23. Libraries are listed in each `package.json` | Done. Say it in the form |
| URL of each working app, with credentials | PharmaDB: https://nafdac-fda-api.kampuscrave.workers.dev. CargoLinQ: https://cargolinq.kampuscrave.workers.dev, sign in with `demo@example.com` / `demo-password-123` | **Open both sites in a private window before you submit** |
| Description of features | Write-up section 2 below | Paste into Devpost |
| Video under 3 minutes, public on YouTube, shows the apps running, no copyrighted music or third-party trademarks | https://youtu.be/WuLklX-eXhs (2:27, public). Script in section 4 below | Done |
| How Kiro was used | Write-up section 3 below | Paste into Devpost |
| Category named | Skeleton Crew | Pick it in the form |
| Apps stay online and free until January 29, 2027 | Cloudflare Workers free plan. Payments are fake | Keep both sites up |

Optional, if there is time after submitting: the **Social Blitz** post (it must start with `#KiroweenHackathon26`) and the **Bonus Blog** post (on a third-party platform, saying it was written for Kiroween 2026). The blog post can reuse section 3.

## 2. Devpost write-up

Edit this into your own voice before you paste it.

### Inspiration

I build paid APIs and websites with AI agents. The same problems kept coming back. I wrote requirements, and the agent followed them for a few functions and then skipped the rest. Errors came back as text and the next function used them as real data. Functions were shaped around one database, so changing providers meant rewriting them. Parallel agents edited code that another feature depended on. Development data mixed with production data.

Better instructions did not fix this, because an instruction is something the agent has to remember. I wanted rules that the project checks itself.

### What it does

**Skeleton Crew** is the template. A feature is one folder, and one command switches it off or back on. Databases, caches, storage, logging, error tracking, metrics and the AI model sit behind ports with swappable adapters, and every adapter passes the same contract tests. Every step returns a `Result`, so a failure is never mistaken for a value. It comes with the parts prototypes skip: accounts, API keys (shown once, stored as a hash), plans and billing, usage metering, rate limits that answer 429 with Retry-After, redacted logs, config that stops the app at startup when a setting is wrong, and development data kept apart from production.

On top of that is an enforcement layer built on Kiro. `pnpm check` runs 45 rules, the typecheck and every test in one command. Kiro hooks stop the agent from finishing until the checks pass, and they block edits to existing code that the approved change plan does not list.

Two different apps were built from this template:

- **PharmaDB** checks a food, drug, cosmetic or device against the NAFDAC (Nigeria) and Ghana FDA registers. Type a name, a brand, an ingredient or a registration number. Spelling mistakes and common names work. The two registers are never mixed. There is a public search page and a keyed API, with pricing, keys, usage and billing pages. Two scrapers run every hour on GitHub Actions and fill the database. Fake medicines are a real problem in West Africa, and the official registers are hard to search.
- **CargoLinQ** helps a shipper in Ghana find a logistics company by cargo, vehicle and region, or by typing a sentence such as "tyres to Kumasi" and letting the AI choose the filters. Companies that signed up and were verified are listed first. Companies listed from other sources are marked "No account". Companies sign up and keep their own page. Prices are in Ghana cedis. The AI goes through an `Llm` port: production uses an Anthropic model, and local and demo use fixed answers with no model.

Both apps run on Cloudflare Workers with a D1 database, and both show a "Made with Kiro" link on every page.

### Challenges

- Making the checks strict without slowing down development. The full check runs in about a second, and the Stop hook skips when nothing changed.
- Keeping parallel agents apart. Kiro decides which tasks run in parallel, so the process does not depend on it: change plans, one git worktree per parallel task, and a file list that each task must stay inside.
- Keeping the agent from editing the rules that judge it. Those files are protected, and only I can unlock them, from my own terminal.
- Running on the free Cloudflare plan. PharmaDB's scrapers are limited to about 40,000 writes a day each. The Ghana FDA site has an expired certificate, so its scraper skips the certificate check for that one host, and every Ghana record says so.

### Accomplishments

- Two different apps, a medicine register and a logistics directory, built from one template.
- The repository records how it was built: specs, one commit per task, and a dated progress log that keeps the mistakes and changes of plan.

### What I learned

- A check that lists what the agent missed works better than an instruction it has to remember.
- An agent should show each default before applying it. That is what plans are for.

### What's next

- PharmaDB: finish filling both registers, then add Zidolia, an app that uses the PharmaDB API.
- CargoLinQ: jobs and tracking for verified companies, and a live AI model on the demo.
- The template: hosted error tracking, health checks and an audit log.

## 3. How Kiro was used

The rules ask about each of these.

- **Kiro surfaces.** I built with the Kiro CLI and Kiro Crew. Kiro wrote the specs, the template, the enforcement layer, the hooks and both apps' features. I used Claude Code only for UI work. Each app folder has a `CLAUDE.md` that loads the same `.kiro/steering/` files, so Claude Code followed the same rules, and the same `pnpm check` judged its work.
- **Spec-driven development.** Every change began as a spec in `.kiro/specs/<name>/`: requirements, design, a change plan and tasks, each reviewed before the next. The template has 4 specs, PharmaDB 11 and CargoLinQ 12. Kiro proposed every default, and I confirmed or changed each one before it was used. The requirements grew out of the conversation: the enforcement spec went from 15 to 27 requirements as I raised parallel agents, worktrees and resuming unfinished work. Compared with vibe coding, a spec meant that when something did not match the plan, the agent stopped and asked. For example, TypeScript 7 no longer ships the compiler API that the checker needed, so Kiro blocked the task and gave me three options.
- **Agent hooks.** `.kiro/hooks/enforcement.json`:
  - A **Stop** hook runs `pnpm check` and sends the agent back with the list of failures. After three tries in a row it tells the agent to stop and ask me, so it never loops.
  - A **UserPromptSubmit** hook resets that count on each new message.
  - Two **PreToolUse** hooks, one for file writes and one for shell commands, block edits to protected files, to existing files that the committed change plan does not list, and to anything outside a worktree task's file list.
- **Steering.** `core-rules.md` always loads. A separate file for each kind of code (database steps, API steps, UI, ports, environments, strips) loads only when the agent works in that folder. Loading by folder mattered most, because the agent gets the right rules at the moment it needs them.
- **Sub-agents and worktrees.** Tasks that only create files ran in parallel, each sub-agent in its own git worktree. The hook blocked one sub-agent from writing outside its file list, and both branches were checked against their task's file list before they were merged in order.
- **Progress log.** Each spec has a `progress.md` that logs every task start, finish, block and change of plan, so any agent can pick up unfinished work.
- **Not used:** MCP, Kiro powers, custom agents and property-based tests.

## 4. Video script (under 3 minutes)

Record the real sites and the real terminal. Step-by-step recording, upload and Devpost form steps: [`VIDEO.md`](VIDEO.md). Use no copyrighted music and show no logos other than your own, Kiro's and the regulators' registers that the app searches.

| Time | On screen | Say |
|---|---|---|
| 0:00–0:20 | A function returning `e.message`, and the next one using it as a name | "When I build with AI agents, they follow my requirements for a few functions and then forget. Errors come back as text and look like data. Better instructions don't fix it, because the agent has to remember them." |
| 0:20–0:40 | `skeleton-crew/README.md`, then a feature folder | "Skeleton Crew is a template where the project checks its own rules. Features are folders you can switch off. Providers sit behind ports. And Kiro's hooks make sure the agent can't finish until the rules pass." |
| 0:40–1:05 | Run `pnpm check` with a planted mistake. The failures list the file, the line and the rule | "Forty-five rules, the typecheck and every test run in one command. It lists every failure, not just the first one." |
| 1:05–1:25 | Kiro tries to finish, the Stop hook sends it back, the agent fixes the problem | "When the agent tries to finish, a Kiro Stop hook runs the checks and sends it back." |
| 1:25–1:40 | The agent tries to edit a file the change plan doesn't list and gets blocked. Then show the change plan | "If it tries to edit code that the approved plan doesn't list, a PreToolUse hook blocks the edit." |
| 1:40–2:10 | PharmaDB live: search a brand with a typo, switch between Nigeria and Ghana, open the API docs | "App one: PharmaDB checks a medicine against the Nigerian and Ghanaian registers, from the website or the API." |
| 2:10–2:40 | CargoLinQ live: type "tyres to Kumasi", the filters fill in, open a verified company, show a "No account" listing | "App two: CargoLinQ. A shipper types what they need, and the AI picks the filters. Both apps came from the same template." |
| 2:40–2:55 | `.kiro/specs/`, a `progress.md`, the footer link "Made with Kiro" | "Everything was built spec-first with Kiro, and the repository keeps the record." |
