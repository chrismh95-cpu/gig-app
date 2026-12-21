# Gig App (code)

The live gig app (no name picked yet: call it "Gig App"). Design decisions, questions and mockups live in the Builds repo, `gig-app/` folder (its CLAUDE.md is the source for what to build). Read that first.

- Live at https://chrismh95-cpu.github.io/gig-app/ (GitHub Pages, main branch, root).
- One file app: `index.html`. Bump `VERSION` in `sw.js` and in `index.html` with every change so phones get the new copy.
- Data lives only on the phone (localStorage key `gig-app-data`); keep its shape compatible so old backups still load.
- Never commit real gigs, money or contacts. Sample data only.
