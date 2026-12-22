# Gig App (draft)

First working draft of the gig app, Lead mode only. A web app you add to your iPhone home screen.

- Source in `src/` (rules in `logic/`, saved data in `data/`, sync in `sync/`, shared UI in `ui/`, one folder per tab in `screens/`, the look in `styles/`). Vite builds it into one `index.html`; a GitHub Action tests and publishes it on every push to main.
- `npm test` runs the automatic checks.
- Data lives only on the phone (browser storage). Back it up from More › Save a backup.
- Starts with made-up sample data. More › Start fresh empties it.
- Never commit real data (gigs, money, contacts) to this repo.
