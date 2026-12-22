# Gig App (draft)

First working draft of the gig app, Lead mode only. A web app you add to your iPhone home screen.

- `index.html` (plus icons, `manifest.webmanifest` and `sw.js` for offline use), built with Vite and published by a GitHub Action on every push to main.
- Data lives only on the phone (browser storage). Back it up from More › Save a backup.
- Starts with made-up sample data. More › Start fresh empties it.
- Never commit real data (gigs, money, contacts) to this repo.
