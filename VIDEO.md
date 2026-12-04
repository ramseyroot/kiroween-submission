# Recording the Kiroween video, step by step

Limit: **under 3 minutes** (aim for 2:45), **public on YouTube**, showing the project running, with **no copyrighted music** and no third-party trademarks. The narration lines are in `KIROWEEN.md` section 4. This file covers how to record it.

## Before you record (15 minutes)

1. **Recorder:** OBS Studio (free). Record the full screen at 1920×1080. Zoom the browser and the terminal to about 150% so the text can be read on a phone.
2. **Microphone:** record the voice in the same take, or record the screen silently and narrate afterwards in a free editor (Shotcut, DaVinci Resolve, CapCut). Narrating afterwards is easier when time is short.
3. **No music,** or only YouTube Audio Library tracks marked "no attribution required".
4. **Prepare the windows:**
   - A browser in a private window with two tabs: https://nafdac-fda-api.kampuscrave.workers.dev and https://cargolinq.kampuscrave.workers.dev. Close the bookmarks bar and any other tabs.
   - A terminal in `cargolinq/` where `pnpm install` has already run.
   - Kiro CLI open in `cargolinq/`.
5. **Do one practice run of each terminal scene** (B and C below), so you know what Kiro will print. Run `git stash` or `git checkout .` afterwards to undo the changes.

## Recording: one clip per scene

Short clips are easier to redo than one long take. Join them in the editor.

### Clip A: the problem (about 20 s)
Show this code on screen in your editor or on a slide:

```ts
try { return await loadCompany(id); }
catch (e) { return e.message; }   // the error now looks like a company name
```

### Clip B: the checker catches it (about 25 s)
In `cargolinq/src/features/companies/steps/pure/companies.arrange.ts`, type two mistakes into any function by hand:

```ts
console.log("debug");
```
and, in a `catch`, `return e.message;`

Run:
```
pnpm check
```
Show the failures for **R01 no-console** and **R02 no-error-as-value**, each with its file and line. Then undo the changes (`git checkout src/`).

### Clip C: Kiro's hooks (about 35 s)
In Kiro CLI, ask:

> Edit src/features/companies/steps/pure/companies.arrange.ts so suspended companies are shown too.

The **PreToolUse** hook should block the edit, because no committed change plan lists that file. Film the message. Then show `.kiro/hooks/enforcement.json` and a `change-plan.md` for a second each.

For the **Stop** hook, ask:

> Create a new file src/features/companies/steps/pure/debugNote.ts that logs "hello" with console.log, then finish.

When Kiro tries to finish, the Stop hook runs `pnpm check` and sends it back. Film the agent fixing the file or asking you. If the practice run goes differently, film what really happens and narrate that. Don't claim anything the footage doesn't show. Undo afterwards (`git checkout . && git clean -fd src/`).

### Clip D: PharmaDB live (about 30 s)
1. Open the check page. Choose Ghana or Nigeria.
2. Search a well-known product with a small typo, so the spelling tolerance shows.
3. Open a result.
4. Open the API docs or pricing page for two seconds, to show that it is a keyed API too.

If the database has few entries yet, search for something you've checked is already there.

### Clip E: CargoLinQ live (about 35 s)
1. In the AI box, type **tyres to Kumasi** and show the filters fill in.
2. Open a verified company, then go back and point at a **No account** listing.
3. Sign in with `demo@example.com` / `demo-password-123` and show the company form for two seconds.

The demo AI knows only three phrases: "tyres to Kumasi", "medicine to Tamale" and "frozen food in Accra". Use only these.

### Clip F: how it was built (about 15 s)
Scroll `.kiro/specs/` (show the 12 folders), open one `progress.md`, then scroll to the site footer and its **Made with Kiro** link.

## Editing

- Order the clips A, B, C, D, E, F. Trim pauses and loading spinners.
- Check that the final length is **under 3:00**.
- Export as 1080p MP4.

## Uploading to YouTube

- **Visibility: Public.** Unlisted or private can fail the rules.
- Title: `Skeleton Crew: one Kiro template, two apps (PharmaDB, CargoLinQ) | Kiroween 2026`
- Description: the one-line pitch, the GitHub repo link, both site links and `#KiroweenHackathon26`.
- "Made for kids": No.
- Open the link in a private window to check that it plays.

## The Devpost form

| Field | What to put |
|---|---|
| Category | Skeleton Crew |
| Repository | https://github.com/ramseyroot/kiroween-submission |
| Application URLs | https://nafdac-fda-api.kampuscrave.workers.dev and https://cargolinq.kampuscrave.workers.dev |
| Test credentials | CargoLinQ: `demo@example.com` / `demo-password-123`. Payments on both sites are fake |
| Video | The public YouTube link |
| Description and Kiro write-up | `KIROWEEN.md` sections 2 and 3 |
| Existing code | None from before October 30, 2026. Open source libraries are listed in each `package.json` |

**Submit by about 1:00 PM Pacific**, not at 1:59. Devpost often slows down near the deadline. You can usually edit the entry until the deadline passes.
