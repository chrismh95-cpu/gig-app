# Old build vs new build

Used during the split to prove a step changed nothing. Serve the build from before at
`http://localhost:4173/gig-app/` and the new one at `:4174/gig-app/` (e.g. `python3 -m http.server` in a folder
that holds a `gig-app/` copy of each `dist/`), then:

- `node tools/compare/same-numbers.cjs`: same sample data and clock in both; compares the saved data, every
  money / tier / terms / link / calendar result, each screen's HTML and screenshots.
- `node tools/compare/same-touch.cjs`: real touch events (CDP) at iPhone size: fast chained swipes on a bannered
  gig, out-and-back, a second finger, a touch mid-animation, the switch bar, dragging a sheet closed.

- `node tools/compare/same-sync.cjs`: signed-in sync with two phones per build; needs the local server (see the top of the file).

The only expected difference is the version number on More.
