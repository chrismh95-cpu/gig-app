# Gig App (code)

The live gig app (no name picked yet: call it "Gig App"). Design decisions, questions and mockups live in the Builds repo, `gig-app/` folder (its CLAUDE.md is the source for what to build). Read that first.

- Live at https://chrismh95-cpu.github.io/gig-app/ (GitHub Pages, main branch, root).
- One file app: `index.html`. Bump `VERSION` in `sw.js` and in `index.html` with every change so phones get the new copy.
- Data lives on the phone (localStorage key `gig-app-data`) and, if signed in, in the online copy; keep its shape compatible so old backups still load.
- Never commit real gigs, money or contacts. Sample data only.

## Online copy (v0.4+)
- `server/` is a Cloudflare Worker + D1 database (`gig-app-api`). Accounts (email + password), sync of the whole data doc with a version number, stored calendar links (fetched by the server), and a private `.ics` feed at `/feed/<token>.ics`.
- The app talks to `DEFAULT_API` in index.html; `?api=http://localhost:8787` points it at a local `wrangler dev`.
- The app still works fully offline / signed out; signing in just adds sync.
- Never commit `.dev.vars`, D1 IDs are fine (not secret). Optional secret `SIGNUP_CODE` limits who can make accounts.
- Deploy: Cloudflare › Workers › Import repository, root directory `server`.
- Calendar rules (v0.5): never import our own feed (UID `@gig-app`, server refuses the feed link); gigs with a `calKey` are left out of the feed unless `D.cal.feedAll`; `reconcile()` links calendar events to hand-entered gigs and moves gigs whose event moved. Imported gigs without a matching template get `needsInfo` and go through the batcher (`batchFill`). Templates live in `D.templates`.
- Backup before v0.5: branch `backup/v0.4-before-batcher`.
- v0.6: AI sorter at `POST /api/ai/sort` (Claude API via `@anthropic-ai/sdk`, key in Cloudflare secret `ANTHROPIC_API_KEY`, model `AI_MODEL` default claude-opus-5-5, `AI_CALLS_PER_MONTH` default 20, counted in D1 `ai_usage`). The app sends one line per kind of event, not per date. Batcher is two steps (pick alike gigs, then details). Calendar deletions: upcoming/last-30-day gigs whose event vanished get marked Cancelled (never-filled ones are removed); the app never edits or deletes calendar events. Invoices have a From name (solo name in More, each band's "invoices go out as").
- Backup before v0.6: branch `backup/v0.5-before-ai`.
- v0.7: "+ New group…" in every who-played picker opens a group wizard (name, members, add a person inline) and returns to the sheet you were on with your typing kept (`sheetPush`/`sheetPop`, each sheet sets `REOPEN`).
- v0.8: sort assistant (`impSheet`/`impNext`): AI sure-gigs checked, unsure kinds asked one at a time (maybe, then probably-not, then probably-yes; biggest first) with Gig / Not a gig / Revisit later; list filters. Busy overlay + server lock (`attempts` key `ai:<user>`) stop double AI calls. Who played is asked per group in the batcher, not on import. Group pay split rules in `band.rules` (`ruleFor`, `splitBy`, `rulePayouts`); gig words in `D.cal.gigWords`. Backup before v0.8: `backup/v0.7-before-assistant`.

## v0.9: priorities and the later pile
- Needs you is grouped Do first / Soon / When you have time (plain words, not metals: metals mean value tier).
  - Do first: lock in upcoming inquiries and holds (soonest first).
  - Soon: invoices for gigs in the last 45 days, payments 30+ days late, check-ins.
  - When you have time: older unsent invoices, recent late payments, calendar sorting, missing details, the later pile.
  - Sort: priority, then urgency, then ease. Low level shows 3 rows, then "+ N more".
- Later pile: `g.later` = "split" (unchecked "Paid out the usual split" in batch details) or "details" ("Later" button on a batch row). Excluded from batches. laterSheet() lists them; gig detail banner has Done (clearLater).
- Backup: backup/v0.8-before-priorities.
