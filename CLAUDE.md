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
