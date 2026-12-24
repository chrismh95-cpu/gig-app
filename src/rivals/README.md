# Several versions of a page in one app (the effortless run)

Read this before building a rival, the Frankenstein or a lettered choice. The plumbing is `src/app/variants.js`.

**Since v0.58 this is the app.** What a phone gets is the Frankenstein (`f`) for every area, with Your call's Home (`b`): the
first code listed for an area in `VLINEUP` (`main.js`). The pages from before v0.58 (`"0"`) and versions A and C are still
in the file but nothing in the real app reaches them; the bars, the Dev page, Try it as and the made-up calendar only exist
in a locked preview. See "v0.58" in the repo's `CLAUDE.md`.

## The idea
- An **area** is a part of the app: `setup`, `nav`, `home`, `gigs`, `gig`, `add`, `import`, `needs`, `people`, `money`, `more` (the list is `VAREAS`).
- A **piece** is one version's take on one area. `"0"` means today's app: no piece, nothing replaced.
- Which piece each area runs is settled once, as the app opens (`vBoot`). Changing a pick saves it and reopens the app on the same page (`vPickSet` → `reopen`). Nothing is ever swapped while a page is up.
- In a locked preview, a page whose area has more than one version shows a small **A · B bar** under the dark top. Blind testers never see it (`JUDGE`).
- `VHOOKS.push(here => { … })` runs after every page is drawn (`here` = the tab or page name), whichever version drew it.

## The rules for a builder
1. **Today's version stays where it is.** Don't edit a function or page that exists. Copy what you need into your own folder under a new name and change the copy.
2. **Your folder:** `src/rivals/<code>/` (`a`, `b`, `c`, `f`). Every `.js` in it loads on its own, in name order, after all of today's files and before the app starts. Styles go in the one file `src/rivals/<code>/<code>.css`.
3. **Prefix everything you add at the top level:** `ra_`, `rb_`, `rc_` or `fk_` for functions and consts, `ra-` … for CSS classes. All files share one set of names: a second function with the same name silently replaces the first, and a second `const` stops the app from opening.
4. **Run `npm run names` after every change**, then build and check the app opens. The build can pass while the app is dead.
5. **Register each area separately**, so one area can be lifted out later:
   ```js
   piece("a", "home", {
     label: "Tonight first",                       // two or three words
     note: "Opens on tonight's gig; everything else sits under it.",
     views: { home: ra_home },                      // pages it draws instead of today's (keys of VIEWS)
     fns: { gigForm: ra_gigForm },                  // top-level FUNCTIONS it replaces by name, everywhere (a const can't be replaced)
     boot() { /* runs once as the app opens: change TABS, TABNAME, MORETABS here */ },
     at: ["month"],                                 // extra pages its bar shows on
     needs: ["nav"],                                // other areas of yours it can't work without
   });
   ```
   A piece should work on top of today's app with the other areas on `"0"` wherever you can manage it. Where it can't, say so in `needs`.
6. **Replace a shared function only when your piece *is* that function** (your own `gigForm` for the `add` area). Inside your own pages call your own prefixed helpers. Two running pieces replacing the same name is an error in the console.
7. **CSS:** every rule starts with `html.v-<area>-<code>` (set on `<html>` for the areas that are running) or uses your own prefixed class names. Colors on cards use the roles in `dark.css` (`var(--surf,#fff)`, `--fill`, `--track`, `--soft`, `--edge`, `--ink2`, `--faint`). Check dark mode.
8. **Shared switches, so pieces from different versions agree:**
   - `trackOff(k)` / `trackSet(k, off)`: "I don't want to track this" (`D.settings.off`). Nothing is deleted; switching back shows everything again.
   - `shows(k)`: false when the person switched it off or Drummer Mode leaves it out (`inMode`, `FEATURES` in `src/logic/modes.ts`; `D.settings.level` is `"simple"` for Drummer Mode).
   - Preview-only things hang off `PREVIEW`, never off the version number.
9. **Data only gains optional fields.** An old backup must load and a save must keep fields you don't know. List every field you add in your notes.
10. Anything new kept on the phone outside the data goes through `ownKey()` / `lsGet()` / `lsSet()`. Never `localStorage.clear()`.
11. The app's own rules still hold (gig-app `CLAUDE.md`): every page starts with one dark top (`night()`, `moreTop()` or `backBtn()`); no box inside a page scrolls on its own; nothing redraws under a finger (`renderSoon()`); never the browser's own pop-ups (`ask()`); a new frozen bar goes in the keyboard block of `sheets.css`; a small button inside a chip goes in `FAST`; text from the person never goes inside an inline handler.
12. Picky: only in the app exactly as it ships (`vShipped()`). Anywhere else (a preview's A · B · C picks, the pages from before v0.58, the testers) `vBoot` turns `guideTip`, `tourStart`, `pickBtn`, `pickyHelp`, `tipDid` and `slowTip` into nothing: his words (`src/ui/walks.js`) are written for the pages that ship. A piece that changes a page he walks through changes his words in the same commit.

## Which build runs what
- `src/rivals/main.js` sets `VMAIN.code`: the version every area runs by default in this build.
- `VLINEUP.home = ["b", "f", "0"]` sets what Home runs (the first one) and, in a preview, what its bar offers and in what order (A · B · C). Not listed: the main version first, then the others, today last.
- Picks are kept per preview (`preview-v…-gig-app-picks`). At the plain address the key is `gig-app-picks`: no screen sets it, so a phone runs the lineup's first choices. The tests use it (`Phone.picks`): `{"all":"0"}` = the pages from before v0.58.

## Shared helpers every version uses
- `handOff(kind, to, text, subject)`: the one way a message leaves the app (`"sms"`, `"mail"`, `"share"`, `"copy"`). It opens the phone's own app with the words filled in; the app never sends anything itself. `OUTBOX` lists what was handed off (the test phone reads it).
- `PERSONAS` (`src/data/people.ts`): the four made-up people. `SLOT` (`src/data/storage.ts`) is whose copy is open; `""` = your own data.
- What the test phone reads to see whether a job got done, so keep these meaning what they mean today: `D.gigs[].date/start/end/pay/status/payments[{amount,method,date}]/needsInfo/clientId/venueId/act`, `D.setup.done`, `D.settings.level`, `D.settings.coachOff`, `D.settings.tiersOff`, `D.settings.off`, `g.skip`, `client.reached`, `OUTBOX`.
