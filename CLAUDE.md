# Gig App (code)

> **TOP PRIORITY: swipes, drags and scrolling must feel flawless on Christopher's iPhone.** If a gesture exists, it has to work every time: fast repeated swipes, month boundaries, mid-animation touches. Test with real touch events (CDP `Input.dispatchTouchEvent`), never redraw under a finger, and keep the page from ever getting wider than the screen.

The live gig app (no name picked yet: call it "Gig App"). Design decisions, questions and mockups live in the Builds repo, `gig-app/` folder (its CLAUDE.md is the source for what to build). Read that first.

- Live at https://chrismh95-cpu.github.io/gig-app/ (GitHub Pages).
- The app is split into parts under `src/` (Dec 22: plan in Builds `gig-app/SPLIT-PLAN.md`; map in "The split" at the bottom). `index.html` is only the shell; phones still download one built file. The version sections below name functions, not files: search `src/` for the name. Bump `VERSION` in `public/sw.js` and in `src/app/base.js` with every change so phones get the new copy (the build fails if the two disagree).
- Built with Vite: `npm run build` → `dist/`. `.github/workflows/publish.yml` builds and publishes on every push to main (GitHub Pages source = GitHub Actions). `npm run dev` for a local copy.
- Data lives on the phone (localStorage key `gig-app-data`) and, if signed in, in the online copy; keep its shape compatible so old backups still load.
- Never commit real gigs, money or contacts. Sample data only.
- **Proper Case everywhere a proper noun can be typed** (names, places, titles, roles, addresses): in the app, the importer, the batch sheets, and anything added later. `input(id, …)` gives every box Proper Case unless its id is in `PLAIN` (sentences, codes, links, word lists); a hand-written `<input>` needs `data-name autocapitalize="words"`. It shows as you type (`input` listener in `ui/feel.js`), on leaving the box, and in `val()`. Prefilled names go through `nameCase()` too.
- Professional / Fable review: when Christopher asks for one, or says the app is pretty much done, use the `pro-review` skill (`.claude/skills/pro-review/SKILL.md`). Report only. This repo is public, so findings go in the private Builds repo, never here.
- When Remote Control is active, send me a push notification whenever you finish a long-running task or need my input or a decision.
- **Publishing until V1.0 (Christopher, Dec 23): just publish.** When the tests pass, push to main without asking, server changes included. One version number per publish, never skip ahead for unpublished steps. Only a couple of close friends look at it, and losing their data is OK. This replaces the "ask before main" rule from the hardening work. It gets a fresh talk before V1.0.
- Before publishing, also run the touch tests with `WIDE=1` (a wider font, like GitHub's test machine): rows that only just fit here have blocked a publish twice. GitHub's machine has that font without the switch set, so a test's pass mark must never depend on `WIDE` (v0.58's first publish stopped on one that did).
- **Speed (Dec 23):** the publish runs the touch tests in groups side by side (`publish.yml`, job `touch`; 24 since v0.59), a few minutes instead of half an hour. While working, run only the tests a change touches; run the full set once, in parts side by side, before pushing. A push to main cancels a publish that's still running: let the last one finish. Batch back-to-back notes into fewer versions.
- **Locked previews:** `npm run freeze` keeps the current version for good at `/gig-app/preview/v<version>/` (copies `dist/` into `public/preview/`). `PREVIEW` (`src/data/storage.ts`, from the page address) gives it its own data on the phone and switches off accounts, calendar linking and the AI. Since v0.61 a frozen copy is for friends: no A · B · C bars, no Dev page (`npm run freeze -- --dev` keeps them). Never change a frozen copy someone may have; `tests/touch/preview.test.ts` checks each one.

## Online copy (v0.4+)
- `server/` is a Cloudflare Worker + D1 database (`gig-app-api`). Accounts (email + password), sync of the whole data doc with a version number, stored calendar links (fetched by the server), and a private `.ics` feed at `/feed/<token>.ics`.
- The app talks to `DEFAULT_API` (`src/sync/sync.js`). Only a copy running on localhost or 127.0.0.1 can point itself at a local `wrangler dev` with `?api=http://localhost:8787`.
- The app still works fully offline / signed out; signing in just adds sync.
- Never commit `.dev.vars`, D1 IDs are fine (not secret). Optional secret `SIGNUP_CODE` limits who can make accounts.
- Deploy: Cloudflare › Workers › Import repository, root directory `server`.
- (The AI sorter below changed in v0.29: two models, see that section.)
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

## v0.10: smoothness pass (Dec 21)
- Sheets stack: `pushSheet(html)` opens one on top, `openSheet(html)` fills/redraws the top one (keeps scroll if the title is the same), `closeTop()` goes back one, `closeSheet()` closes all. `sheetPush()/sheetPop(patch)` now just stack; sheetPop adds a missing `<option>` for a new group/client/venue and selects it. `go()` closes sheets.
- Feel: buttons matching `FAST` act on touchend (first tap counts mid-scroll / with the keyboard up). `.ov` has `touch-action:none` plus a touchmove guard, so nothing scrolls behind a sheet. `fitViewport()` sets `--vvh/--vvt` and `html.kb` while the keyboard is up; `#kbd` is the hide-keyboard button. `html{touch-action:manipulation}` = no double-tap zoom. Don't name a CSS class `in` (it's the input style).
- `.sbtn` (single main button) and `.sbar` (button row) float at the bottom of a sheet.
- `input()` adds `autocapitalize="words" data-name` for name-ish ids (`NAMEY`); `val()` Proper-Cases those. `moneyIn()` = $ box (read with `num(val(...))`). `unitT()/isPct()` = $/% switch.
- Helper tips: `tip(key, html)`, closed for good in localStorage `gig-app-tips`; `slowTip(ms, key, html, boxId)` shows one if a screen takes too long.
- Data added (all optional, old backups load): `D.dismissed{key:{at,reason}}`, `D.settings.dismissReasons`, `client.autoInvoice`, `gig.cx` (It's complicated: pay = gig pay, one "Everyone else" payout, take-home = your cut), `invoice.auto` / `invoice.manual` (shown as "Awaiting payment"). `autoInvoice(D)` runs in migrate() and save().
- Gigs view: `ui.gigSeg` defaults to "all" (timeline, newest on top, centered on `[data-next]` via `ui.center`), `ui.gigRev` flips the sort. Middle-card lift uses a CSS scroll-driven animation (`animation-timeline: view()`), no JS; browsers without it just don't lift.
- Split rules: `RF.kind` (any/over/under/between) from buttons; `rfClash()` blocks overlapping ranges.
- Tier look C: `--g-*`, `.p-*`, `.c-*`, `.ring.r-*` in the CSS.
- Backup: backup/v0.9-before-smoothness.

## v0.11: testing notes round 2 (Dec 21)
- Tiers on your cut: `gigTier()` uses strict `>` (bronze ≤ $200, silver ≤ $350, gold above); Diamond = any gig with a cut over `cut.diamondGig` ($1,000) or picked by hand. Old "3 golds" rule gone. migrate() sets the new cutoffs once (`cut.v = 2`).
- Tiers are formatting, not content: `medal(t)` badge before client names (`cname(c)`), gig cards get `.tb-<tier>` borders, the "Why" block is a `<details>` at the bottom of the client page under a "Your cut by month" chart.
- `capList(key, rows, empty)`: every list inside a page shows 3 rows (4 if exactly 4), then "Show all"; opened it scrolls in `.capbox`. Open state in `ui.open[key]`.
- Pencil (`pencil(fn, what)`) top right of client/venue/musician/band/gig heroes; Delete lives in each edit sheet.
- Gigs list is one self-scrolling tile `#tlbox` (`fitGigs()` sizes it, centers on `[data-next]`, remembers `ui.tlY`). Slot reel = `@keyframes slot` (rotateX + scale) on `view()`. `data-call` labels Up next / Last played. `.mline` month lines; `MCOL` month colors also on `.cal b`.
- Gig rows: who played (`whoPlayed`) · client (or venue). No relative days; countdown is on the Up next label.
- Contacts: `phones[]`, `emails[]`, `invEmails[]` (k.phone / k.email kept = first, for old code). `invEmailsFor(c)` = where invoices go; quick invoice has checkboxes; the share sheet path copies the emails to the clipboard.
- `nameCase()` capitalizes every word (small words mid-name stay small, never lowercases); applied on blur and in `val()` for `NAMEY` ids (now includes role, part, inst, title, address…).
- Instrument icons: `INST_ICONS` keyword map → `ICON.*`; `instList()`; tap chips `INSTRUMENTS` on the musician form.
- Unused things hidden from filters (clients, venues, bands with no gigs). Tab bar acts on touchstart (works mid-glide).
- Backup: backup/v0.10-before-v0.11.

## v0.12: testing notes round 3 (Dec 21)
- Bands have `short` (initials; `bandShort(b)`), used on gig rows (`whoPlayed`).
- Month palette `MPAL` = [color, text on it, text on the page]; Sep yellow, May golden, Jun orange, Jul red, Oct burnt orange. `.cal` shows the year (`<u>`). Slot reel no longer fades (no opacity in `@keyframes slot`).
- Gigs top bar: calendar (`calJump(ym)` month sheet, `calGo(date)` scrolls `#tlbox` to the closest `[data-d]`), templates, +. Templates chip removed.
- Our hide-keyboard button (#kbd) is gone; the phone's own one is enough.
- Client hero: Auto invoice switch (`setAutoInv`; off undoes auto-invoiced unpaid gigs). `autoInvoice()` now also covers imported (`needsInfo`) gigs. Hero shows "Played, 12 mo" (`stats().played`); Gig history header adds "N coming up".
- Gig page Getting paid: "Invoiced Yes/No" seg (`alreadyInvoiced` / `unInvoice`), 2×2 buttons incl. `markPaid` (records the balance, method Other, note "Marked paid").
- Tier look: badges gone; names tinted `.c-bronze/.c-silver/.c-gold/.c-diamond` (icy blue + ◆). Gold = black + double ring (old diamond); Diamond = black with icy ring (`--g-diamond`, `--ice`); Silver circle = solid gray.
- Clients sort "Gigs" (all-time count). Icons: single-cut guitar, P-bass, drum kit, stage mic.
- Backup: backup/v0.11-before-v0.12.

## v0.13: testing notes round 4 (Dec 21)
- Repeating gigs more than 90 days out are hidden: `vis(g)` / `VG()` (repeating = `seriesId`, or a calendar uid that appears on 2+ gigs, `recUids()`, cache `RECU` reset in render()). Used by lists, calendar jump, stats, Needs you, batcher, Money "booked ahead". Data untouched.
- Client page: hero stats `statBtn(key,…)` + `statHelp(keys)` (tap to explain; texts in `HELP`): 30 days / This year / Owed (from `stats()`: d30, ytd, owe). Fun stats (avg cut, per month, played 12 mo) at the bottom. Gigs: History | Upcoming (`ui.cseg[id]`), Select mode (`SEL`, `selList`, `selPaid/selInvoiced/selStatus`).
- Gig page: tips (`g.tips`, `tipsForm`, counted in `takeHome`), payments tap to edit (`payForm(id, i)`), "Paid in full", buttons: reminder/invoice + record, resend/text + mark paid.
- Call time `g.call` / `t.call` behind "+ Call time" (`callField`). Templates also keep a default status (`t.status`).
- Clients sort "Earned" (`stats().earned`, all-time cut); `clientLine()` = kind · contacts · venues · gigs, or the sorted number first.
- `seeGigs(k, id)` opens Gigs filtered (band page button).
- Backup: backup/v0.12-before-v0.13.

## v0.14: testing notes round 5 (Dec 21, overnight)
- Gig pages live in the Gigs tab: every gig link calls `openGig(gid, k?, id?)` (switches to Gigs, optional client/venue filter, `ui.focus` so Back centers the reel on that gig in `fitGigs`). Client/venue pages only preview (rows carry `ctx`); client "More ›" = `seeGigs('client', id)`.
- Batch Select moved to the Gigs tab (chip "Select"; `gigRow(g, {sel:true})`, fixed `selBar("selfix")`). Client-page select removed.
- Per-gig terms `g.terms` (`termsOf(g)`; TERMS adds 45 and 60). Templates have `terms` too.
- Edit propagation: `saveGig` diffs `PFIELDS` (never date/status; a casing-only name change doesn't count) and, if other gigs share the name (`normTitle`), asks via `propAsk()` → Only this / All N / `propPick()` (Upcoming only shortcut) → `propApply(ids)`.
- No long-press text selection (body user-select none; inputs still selectable).
- Tiers: steady bump removed; defaults silver > $225, gold > $500, diamond gig > $750 (migrate sets `cut.v = 3`).
- Needs you sheet has "Open the gig ›" / "Open <client> ›".
- Backup: backup/v0.13-before-v0.14.

## v0.15: testing notes round 6 (Dec 21) — "everything has a home"
- Sheets: `openSheet` lifts the leading `.shead` into a sticky `.shtop` (grab + title + Close stay frozen). Sheet top padding moved into `.shtop`.
- Gigs wheel 350px tall max (~3½ cards), `overscroll-behavior-y:auto` so the page keeps scrolling past it; `.pageend` footer under it.
- Gig page has no pencil: hero = status + Invoice # + tappable `drow` rows (When, Client, Venue, Playing, Pay+terms, Repeats, Notes). `gigEdit(id, part)` opens a one-piece editor; `saveGigPart` applies it and runs the same "change the others too?" (`PROP`/`propAsk`). Client/Venue rows call `openPeople(view, id)`; "Change" edits.
- Origin pill: `ui.origin = {key,label,fn}`, set by `openGig` (from a client/venue page) and `openPeople` (from a gig); `originPill()` sits in `backBtn` (and above the Gigs title); cleared by `tab()`.
- `dueText(g)`: "10 of 45 days left to pay" / "N days late" under Still to get.
- Band tip jar: `g.pool`, `g.poolN` (`jarN`, `jarShare`; share counted in `takeHome`), set in `tipsForm`.
- Client page has no pencil: name and notes tap to edit in the hero (`clientEdit(id, part)`), Venues section (from gigs + `c.venueIds`, `clientVenueAdd`), Marketing & follow-up (Kind, Found via `c.lead`, Diamond by hand), Delete at the bottom. Town dropped from forms (old `c.city` kept in data). `KINDS`, `LEADS`.
- Backup: backup/v0.14-before-v0.15.

## v0.16: venue, musician and band pages tap-to-edit (Dec 21)
- No pencils left. Venue, musician and band pages use `prow(label, value, onclick)` detail rows (same look as the gig page; `.dcard` drops the first row's border) and one-piece editors: `venueEdit/venueSavePart`, `musEdit/musSavePart`, `bandEdit/bandSavePart` (shared `partSheet`, global `has`). Delete buttons sit at the bottom of each page.
- Venue address is one line (town included); editing it clears old `v.city`. Band rename also renames "invoices go out as" if it matched the old name.
- `venueForm/musicianForm/bandForm` are now only used for New (the + button). `pencil()` is unused.
- Backup: backup/v0.15-before-v0.16.

## v0.17: gig numbers, one home per page, swipe-to-close (Dec 21)
- Gig numbers: `g.no`, permanent, also the invoice number (`invFor` uses `inv.number || g.no`). `numberGigs(d)` runs in migrate() and save(): old gigs numbered oldest first, new ones get `settings.nextNo`, duplicates (copied repeats) renumbered. More › "Next gig #" sets `nextNo` (old `nextInv` kept in data, unused). `gno(g)` = the monospace `#227` chip before titles (gig rows, Next gig, Needs you, Money, later pile, propPick); hero shows `Gig #227` top right; `gigLabel(g)` = "Gig #227" (back pill).
- Navigation: one home per page kind. Gigs → Gigs tab (`openGig`), clients/venues/musicians/bands → People (`openPeople(view,id,ret)`, `PEOPLE_SEG`). `markOrigin()` sets the ↩ pill on every cross-tab jump (from a page, or a tab root like "↩ Home"); `ret` = coming back via the pill (no new pill). `seeGigs` keeps the pill.
- Gig hero: Playing row opens the band (Change edits), like Client/Venue. Tappable rows get a CSS chevron (`.dl::after`, hidden when the row has `.dchg`); blanks are blue `.add` "+ Add …".
- Needs you sheet: "Go to gig #N ›" + "Go to <client> ›". Wording "Open" → "Go to".
- Sheets: drag the top bar (`.shtop`) down to close (`sd` touch handlers; >110px or a fling).
- Words: "cut" → "take-home" on screen (data keys like `settings.cut` unchanged).
- Tip jar boxes wrapped in `.f` (they had no sizing). Venue "Gigs here" has More › (seeGigs).
- Backup: backup/v0.16-before-v0.17.

## v0.18: shiny tier look (dev toggle), payment terms pass down with locks (Dec 21)
- Tier look "shine": `html.shine` CSS block gives bronze/silver/gold the diamond treatment (black center, metal gradient ring `--g-*`, `--mc` ring color, `--mg` glow) on rings, pills, `.tb-*` cards, `.metal-card`/`.tg`. Default on. Dev toggle in More › Tiers (`DEV`, localStorage `gig-app-dev`, not synced; `setTierLook`); a tiny script in `<html>` applies it before paint. "Ink weight" = no class.
- Payment terms hierarchy: you (`settings.terms`) → client (`c.terms`, client page row under Auto invoice) → gig (`g.terms` = locked). `inhTerms(g)`, `termsOf(g)`, `lockedTerms(g)`, `termsTxt(n)`. Gig pay editor: terms select disabled until "Lock to this gig" (`#g_tlock`) is on. Sent invoices keep printed terms; auto/manual ones follow (`dueDate`). migrate (`settings.lockV`) drops gig terms equal to your usual.
- Locks: `isLocked(g)` (terms only for now) → `lockI(g)` icon on gig rows and the gig hero; `ICON.lock`, `.lk`, `.lockrow`. Meant to grow to every field linked gigs pass down.
- Backup: backup/v0.17-before-v0.18.

## v0.19: tier look round 2, one reel height, Coming up reel, gig swipe, band splits follow (Dec 21)
- Shine look: take-home pills are solid black with no ring (all tiers); gig cards get a gradient metal border (`--gx`, padding-box/border-box trick) instead of black + outline; client names get a metal sheen in the letters (`--ct`, background-clip:text, dark stops for readability).
- Reel height is fixed by screen size (`REELH()`: 400px, 340 on small screens) on every `.tlbox`, never sized from what's above it (that caused the short window + blank space after a ↩ pill or filter chip).
- Home "Coming up" is a reel of the next 12 gigs (same `.tl-i` cards); "All gigs ›" goes to the Gigs tab.
- Venues: `venueTier(vid)` (12-month average take-home there, diamond = one gig over the diamond cutoff) colors the ring around the pin in the venue list and the client's Venues list.
- Gig page: `gigStrip(id)` (earlier ‹ date › later) and a horizontal swipe (`gsw` touch handlers, ignores the left 24px edge) step through `gigSeq()` (Gigs-list filters, date order) via `gigStep(±1)`, replacing the stack top (Back still goes to the list, centered on the gig you ended on). Slide animation `#app.sl-l/.sl-r`.
- Band splits: `syncSplits()` (in save(), on load, after pull) sets every band gig's payouts from the band's rules unless `g.splitLock`, `g.cx` or `g.later === "split"`. `poSave` locks only when the saved split differs from the band's; the payout sheet explains it. `isLocked` includes `splitLock`. Old sample payouts were reset to follow (`settings.splitV`).
- Backup: backup/v0.18-before-v0.19.

## v0.20: real card swipe, gig wheel, Gigs window fit (Dec 22)
- Gig hero is `gigHero(g)`; the page wraps it in `#hsw` with the previous/next heroes drawn off each side (`.hsw-p/.hsw-n`, inert). Touch handlers (`gsw`) lock to an axis after 8px; horizontally the card follows the finger (rubber-bands when there's no neighbor), the rest of the page dims (`--swf`), and past a third of the width (or a quick flick) it slides over and `gigStep(d, 1)` commits.
- `gigStrip` is now a wheel (`#gwheel`, `.wheel/.w-side/.w-mid`): Previous ‹ date · this gig's weekday/year + date in its month color · Next ›. Tap a side or swipe the wheel/card.
- Gigs window: the ↩ pill takes the "Gigs" title's place and active filters live in the Filter chip (`fname()`, `.fchip`), so nothing extra sits above the reel. `#tlbox` height = `clamp(300px, 100svh − its top − tab bar, 440px)` (svh is stable on iPhone). Home reel stays `REELH()`; Home ends with a "N gigs coming up · All gigs ›" footer. `history.scrollRestoration = "manual"`.
- Backup: backup/v0.19-before-v0.20.

## v0.21: one swipe engine, wheels everywhere (Dec 22)
- One set of touch handlers (`SW`, `swEnd`, `swCan`, `swW`) for: gig card + gig wheel (`data-sw="gig"`), switch wheels (`data-sw="seg"`), and tab roots (any spot not in a wheel, chip row, Needs-you swipe row or input: swipes between Home · Gigs · People · Money · More, `TABORDER`). Axis locks after 8px; redraws happen only after the finger lifts; `slideIn(el, from)` brings the new card/track in from where the old one was (fast chained swipes work). `touchcancel` springs back.
- Root cause of the stranded card / sideways page: iPhone Safari didn't clip the off-screen neighbor cards. Now they sit in `.hclip` (overflow hidden, full width), html/body `overflow-x:hidden`, `#app{touch-action:pan-y}`, html `touch-action:pan-x pan-y` + viewport `maximum-scale=1` (no pinch zoom).
- `wheel(id, kind, slots, sm)` / `segWheel(id, items, cur, pick)`: selected item in the middle window, neighbors either side (‹ ›). Gigs: Past · All · Upcoming (`w-gigs`); People: Clients · Venues · Musicians · Bands (`w-people`); Money: Solo · Everything · bands biggest first (`w-money`); gig page `gwheel` = `gigStrip` (moves with the card).
- Gigs chips row: active filters first (`✕ Clear` + one chip per filter, tap to remove), then sorts, Select, Filter; the row scrolls sideways (no truncation). `fname()` unused.
- Reel: scroll snapping removed (it fought iOS momentum); the sheet touch guard listens on `#sheet` only (ordinary scrolling no longer waits on JS).
- Backup: backup/v0.20-before-v0.21.

## v0.22: swipe engine hardened, switch bars, no tab swiping (Dec 22)
- Root cause of the stranded card / sideways page: on gigs with a banner (`needsInfo`, `later`) the banner insert replaced the clip wrapper's opening tag, so the neighbor cards weren't clipped. Fixed (banner goes before `.hclip`). Test with bannered gigs.
- Engine: one finger owns a swipe (`SW.id`, other touches ignored), redraw only after it lifts, zone = the clip wrapper (`.hclip[data-sw=gig]`, `.sclip[data-sw=seg]`, `#tlbox[data-sw=seg]`) so a touch during the slide-in still counts; `render()` clears `SW`. Tab swiping removed.
- Switches are `segBar(id, items, cur, pick)` (`.segbar`, `.sg-hl` pill, `segAnimate()` after each render; >4 options scroll): Gigs Past · All · Upcoming (`w-gigs`, swipe the reel cards), People (`w-people`, swipe the list), Money Solo · Everything · bands by short name (`w-money`, swipe the page). The pill moves against the finger. `wheel()` is only the gig page's date wheel now.
- Backup: backup/v0.21-before-v0.22.

## v0.23: linked gigs (replaces templates), tip estimates (Dec 22)
- `D.links: [{ id, name, match, d:{clientId, venueId, roomId, act, lineupId, start, end, loadIn, call, pay, terms?}, rules:[{id,name,months,set}], tipFloor, tipRules:[{id,name,months,amount}], notes }]`; gigs carry `linkId` and `locks {field:true}` (changed on that gig only). Helpers: `link`, `linkOf`, `linked`, `ruleOf`, `subKey/subName`, `linkVal`, `linkPush(l, fields, only)`, `makeLink(gs, name)`, `joinLink`.
- Pass-down is event-driven, not continuous: linking never rewrites gigs or creates locks. A change is pushed only when you pick "All N linked gigs" after editing one (`saveGigPart` → `LK` → `linkAsk/linkOnly/linkAll/linkCut`; the lock is set at save so dismissing = only this gig), or save the link sheet (`linkSheet/linkSave`) or a busy-season rule (`linkRule/linkRuleSave/linkRuleDel`, months only, refuses two rules setting the same thing in the same month). Terms: `inhTerms` = your usual → client → `l.d.terms` → `g.terms`.
- Gig hero: pencil by the title, `linkRow(g)` (Linked → Gigs filtered `seeGigs('link', id)`; "Edit all" → link sheet; unlinked → `linkPick`), "Change" reads "Linked" on linked gigs, per-row lock icons (`lki`), two notes rows (Linked notes `linkNotes` + This gig's notes).
- Gigs: `ui.gf.link` / `ui.gf.sub` (segment bar `w-sub`: All · Default · rules), a line with count + take-home + Edit all; Select bar has Link (`selLink`); Templates button gone. New gig: "Link to" (reuses `g_tpl`/`tplFill`).
- Templates → links: `linkInit()` (on load and after pull) converts `D.templates` once (kept in `D.templatesOld`); `findTemplate()` now returns a link-shaped template so calendar events with a link's name are added and linked on their own; batch import has "Link these gigs" (`b_link`). Home suggests "Link N “X” gigs?" for 3+ unlinked gigs with the same name and client (`linkGroup`, dismissable).
- Tips: `g.tips` set = verified (even 0); unset on a played gig = estimate `tipEst(g)` (link tip rule → link `tipFloor` → `settings.tipFloor`); `tipsOf(g)` feeds `takeHome`. "est." on the gig; Home "N tip estimates to check" → `tipVerify()`. Tax export asks (`exportAsk`): verified tips / all tips / none.
- Backup: backup/v0.22-before-v0.23.

## v0.29: two-model calendar sorter, ignore words gone (Dec 22; live. Not yet run against the real Claude API from a test: Christopher checks it on his phone)
- Why: cheaper API use. Haiku reads everything; Opus only sees what Haiku wasn't sure about; what's still unsure is asked.
- `server/src/sort.js` (no Anthropic code, so tests can fake the AI): `AI_TASKS` = the one place that says which model does which AI job (`sort`: claude-haiku-5-5, `second_look`: claude-opus-5-6; override per task with a Cloudflare variable `AI_MODEL_<TASK>`; the old `AI_MODEL` is no longer read). New AI features add a line there. `sortEvents(call, body)` runs the two steps; `server/src/index.js` › `aiCaller(env)` is the part that talks to Claude.
- The rule (`RULE` / `RULE_END`, top and bottom of both prompts): when in doubt, "not_sure". "not_gig" needs clear positive evidence in the event; a bare name or place is always "not_sure". Haiku is told to use "not_sure" freely; Opus gets more judgment but stays cautious. Never loosen this to save questions or money.
- Safe failures: an event the first pass skipped or answered strangely, a failed or unreadable second look = "not sure" (asked), never "not a gig". A failed first pass fails the whole sort (nothing marked, the try is given back).
- The app still gets `gig: yes / no / maybe` (+ `sure`, `why`, `group`, `by`), so the sort assistant is unchanged: only "maybe" becomes a question (Gig / Not a gig / Revisit later). Rows the AI skipped show "AI skipped it: <why>" in the list (Not gigs filter); check the box to make it a gig. Grouping and details (client, venue, pay) still come from the first pass. One sort = one of the monthly `AI_CALLS_PER_MONTH`, however many model calls it makes. Still one line per kind of event.
- "Ignore events with these words" and "Never show events with …" are removed (Christopher: archaic, the AI sorts well). `D.cal.skipWords` stays in old data, unused. "Ignore all-day events" and gig words stay.
- Tests: `tests/sorter.test.ts` (10, pretend AI). The gesture tests hang instead of failing if the app doesn't boot (found the hard way).
- Backup: backup/v0.28-before-two-model-sorter.

## v0.30: locks only where a gig breaks a rule, tap a reel card to open it up, ↩ from a link's gigs (Dec 22)
- **Locks are worked out, not just stored.** `fieldLock(g, k)` = linked gig, `g.locks[k]` set AND the value differs from `linkVal`; `termsLock(g)` = the gig has its own terms, they differ from what it would follow, and that comes from its link or client (`inhTerms(g).level` = "link" | "client" | "you"; "you" never locks). `isLocked(g)` = either of those or `splitLock`. This gig's notes never lock (not in `LFIELDS`). `tidyLocks()` (in `save()`, on load, after a pull, next to `syncSplits`) deletes `g.terms` equal to what the gig would follow and `g.locks` entries that match the link again or sit on an unlinked gig.
- The pay editor's "Lock to this gig" switch is gone: Payment due is a plain picker with a line saying what the gig follows; picking that same value just keeps following. `lockedTerms(g)` still means "has its own terms" (not "shows a lock").
- "This gig is linked" / "Change the others too?": leaving the sheet any way (Close, tap outside, drag down) = only this gig, with the toast "Saved: only this gig". How: a sheet layer can carry `dismiss` (`pushSheet(html).dismiss = fn`), run once by `closeTop()`; `closeSheet()` doesn't run it. Putting a linked detail back to the link's value skips the question ("Saved: matches its linked gigs again").
- `seeGigs(k, id)` from any page (a gig included) leaves the ↩ pill back to it; from a gig the reel opens on that gig (`ui.focus`).
- Reel cards (Gigs tab and Home's Coming up; not in Select mode): `gigRow(g, { reel: true })` → first tap `reelTap(btn, id)` opens the card in place (`.tl-i.open`, `.tl-x` grid-rows slide, filled by `gigMore(g)`: when, where, linked notes, this gig's notes), closing any other; a tap on the opened card or its extra rows goes to the gig. A card that doesn't fit is nudged up after it has grown (240ms later, finger already off); one that fits never moves. Not kept across a redraw.
- Tests: 83 rule tests (lock rules in `tests/invoices.test.ts`), 30 gesture tests (reel taps, the linked sheet's drag-to-dismiss toast, the ↩ pill).
- Backup: backup/v0.29-before-v0.30.

## v0.31: testing notes round 13 (Dec 22): importer flow, resume sorting, search, reels everywhere, tiers by best gig, per hour
- **Tiers:** `gigTier` uses `>=` (silver from $250, gold from $500). A client (and a venue) is as good as its best gig in the last 12 months (`stats().best`; it was the average); Diamond = one gig from `cut.diamondGig` ($1,000), or 3 gold gigs, or by hand. migrate sets the amounts once (`cut.v = 4`).
- **Gigs tab:** `tab("gigs")` always resets to every gig, by date, no filters, Up next centered (`gigsReset()`); `seeGigs` puts its one filter on after that.
- **Start fresh** (`startFresh`) also clears the calendar queue (`CALQ`), a half-done import/batch, selections and closed tips; sign-in and calendar link stay, so `checkCalendars()` brings the calendar's events back as "to sort". A closed app mid AI scan leaves nothing behind (answers are only kept when the scan finishes); the "N calendar events to sort" row is the calendar itself, not leftovers.
- **Batcher** (`batchFill` → `batchDetails`, one sheet per set; the "These look alike / uncheck exceptions" step is gone): client + venue first, for all of them; then who played and the money: Same for all · **Some different** (tick the odd ones: `.b_d`, each gets its own who-played `b_a_i` and pay `b_p_i`; the rest get the common values) · It's complicated. New client/venue name defaults to the gig title. "✕ Not a gig" on the card (`bNotGig`: removes them, `D.cal.seen[calKey] = "no"`). Each new set opens scrolled to the top. The row-level "Later" button went with the old step (Skip for now and the unchecked usual split still set things aside).
- `html.kb .sheet .sbar{position:static}`: the frozen button bar stops floating while the keyboard is up.
- **Resume sorting** (More › calendar, `calResume()`): refetches the calendar (free), shows every event from the past year including skipped and already-imported ones (`calCandidates(evs, true)`, `IMP.resume`, opens on the Not gigs filter); tick and import. The AI's answer per kind of event is kept in `D.cal.ai[kindKey(e)]` and `aiSort` only sends kinds it hasn't answered (none = no AI call, no usage). In a resumed sort the AI only touches events never sorted before.
- **Search** (`ui/search.js`: `searchSheet`, `searchAll`, `sMatch`, `near`): magnifying glass on Home, Gigs and People. Gigs, clients, venues, musicians, bands; ignores capitals/accents/punctuation, part of a word is enough, any word order, one wrong letter in a 4+ letter word still matches.
- **Reels everywhere gigs scroll:** `gigReel(gs, opts)` (Home Coming up, client Gigs, venue Gigs here; Money still to do). Shorter window for short lists. `reelTap(btn, id, k, kid)` keeps the client/venue filter when it goes to the gig.
- **Per hour:** `gigMinutes(g, driveMin)` / `hourly` / `hourlyOf(gs, drive)` in `logic/money.ts`: playing + load-in (the gig's own load-in or call time, else `settings.loadInMin`, default 60) + pack-out (`settings.packOutMin`, default 30) + the drive both ways when known. Gig page "Fun stats" (uses `driveFor(to, true)`: quiet, never redraws a gig page mid-swipe) and the client's Fun stats (12 months, `driveKnown(g)` = cached drive only). Both settings are in More.
- Words: "band", not "group", on screen (the wizard is still `groupWizard` in code). New person in the wizard picks instruments from the chips (`instChips(inId, boxId)`).
- Tests: 87 rule tests (tiers, per hour), 33 gesture tests (client reel, search, Gigs tab reset).
- Backup: backup/v0.30-before-v0.31.

## v0.32: testing notes round 14 (Dec 22): importer polish
- **Sort assistant:** `isUnsure(e)` now also needs `!e.told` (set by `impAnswer` and by ticking a box, `impTick`), so "AI not sure" empties as you answer. `impFilters()` draws the chips: "AI not sure" sits right after All in yellow (`.chip.ask`), only while something is waiting; when the last one is answered the filter falls back to All. Ticking a box redraws the chips and counts only, never the list.
- **Step 2 twice:** the "Step 1 of 2 done" card has its own `#imp_go2` button; the sticky bottom one (`#imp_go`, `.impgo`: taller, white halo) reads "Step 2: import N gigs, then the details ›". `impCount()` keeps both in step.
- **Details sheet (`batchDetails`):** the big-batch / taking-a-while tips (`#b_tipbox`) sit under the Same for all · Some different · It's complicated switch they point at. Pencil by the name (`bRename` / `bRenamed`): renames every gig in the set; a suggested new client or venue name follows unless you typed your own.
- **Straight to typing:** `focusEnd(id)` (cursor at the end, then scrolled into view once the keyboard has settled) and `showNew(boxId, on, inputId)` in `ui/parts.js`. Used by every "+ New client… / + New venue…" picker (batcher, gig form, templates, client's Add a venue), "+ Add a room", New band (`gw_name`) and New person. Always called straight from the pick or tap: an iPhone only raises the keyboard for a focus that comes directly from a touch (a `setTimeout` focus doesn't). **Not checked on a real iPhone:** whether a pick in the phone's own dropdown wheel counts as that touch.
- **New band, backing out:** `actPick` remembers each pick on the picker (`data-prev`); the wizard's sheet carries a `dismiss`, so Back, a tap outside and a drag down all put Who played back to the last pick (or the one it opened with, else Solo). It no longer sits on "+ New band…", so it can be picked again. `gwCancel()` = `closeTop()`.
- Tests: 87 rule tests, 37 gesture tests (new: the filter chips and both step 2 buttons, new client/venue focus, the rename pencil, New band dismissed by drag and by Back). Before running the gesture tests, check the build boots (a syntax error in a script part makes them hang).
- Backup: backup/v0.31-before-v0.32.

## v0.33: Needs you says what gigs need, in order (Dec 22)
- `src/logic/needs.ts`: `missingOf(g)` (for imported gigs: who played is always on the list, paid or not only once played), `NEED_LEVELS` = client · who played and the pay · paid or not · venue and start time, `needLevel(g)`, `needsSummary(gs)`, `needsText(gs)` → `{ t1, t2 }` (things on one level joined with "and", levels with "then"; a count is repeated only when it differs from the headline's), `showUpNeeds(g)`.
- Home: the old "N gigs missing details" row is now e.g. "14 gigs need a client" / "Then who played and the pay, then paid or not, then 3 need a venue" (still When you have time, still opens the batcher). Only gigs with `needsInfo` count: a gig you filled in and left blank on purpose is never nagged about ("Don't know is always OK").
- New Soon rows (`info:<gid>:<date>`, dismissable, Go to): a booked gig in the next 30 days with no start time or no venue, soonest first.
- Batcher sets are ordered by what they're missing (`lvl`: no client first), then biggest.
- Tests: 91 rule tests (`tests/needs.test.ts`), 37 gesture tests.
- Backup: backup/v0.32-before-v0.33.

## v0.34: testing notes round 15 (Dec 22): list windows, Needs you rows per need, stop asking, one-tap reel, resume questions
- **List windows:** `capList(key, rows)` no longer has Show all / Show less. More than 4 rows = a `.capbox[data-cap]` window about 3½ rows tall (262px) that scrolls on its own, carries on scrolling the page at either end (`overscroll-behavior-y:auto`, like the reel), fades at the bottom and ends with a `.capend` "That's all N" line. `render()` keeps each window's place (`ui.capY`). `ui.open` is unused. Used by Needs you (Home and Money), Who owes you, Recent payments and every list inside a page. **Not a wrap-around loop** (Claude's call: jumping the scroll position mid-glide breaks iPhone momentum).
- **Needs you, one row per need, in order** (`src/logic/needs.ts`, replaces v0.33's one summary row): `needsOf(g)` → a client (any gig) · who played (fresh from the calendar, `needsInfo`) · the pay (fresh, or played and booked with no pay) · paid or not (fresh and played) · a venue (fresh or played). `needRows(gs)` = `{k, what, n, fresh, ids}` per need, `needTitle`, `needLevel` (batcher set order). `showUpNeeds` (Soon rows) unchanged.
- **Stop asking:** `g.skip = {client|pay|venue: true}` (`skipNeed`, `NEED_SKIPS`); `tidySkips()` in `save()` forgets a skip once the thing is filled in. Ways in: swipe a need row left (`dismissForm` → `needStop(k)`, a confirm), "Stop asking about all N" in the fill-in sheet, "No client / not applicable" · "No venue / not applicable" in the importer's details and the fill-in sheet ("Don't know yet" = blank and keep asking), and "No client" / "No venue" picked by hand in the gig editors (`markBlank`). migrate (`settings.skipV`) marks blanks on already-filled gigs as skipped once. Way back: People › Clients ends with a "No client / not applicable" row → `seeGigs('client','__none')` (Gigs filter `__none`); give a gig a client and it's a normal gig again.
- **Filling in** (`needGo(k)` in `home.js`): if any of the row's gigs are fresh from the calendar → the batcher; otherwise `needSheet(k)` / `needSave()`: one answer per gig name (client or venue picker with new / not applicable, or a pay box with "Free gig / not applicable").
- **Money to-dos moved to Money:** `moneyNeeds(gs)` (`money.js`): invoices to send (Soon if the gig was in the last 45 days) and late payments (Soon if 30+ days late), shown on the Money tab under Needs you › Soon / When you have time, following the Solo · Everything · band switch. Imported gigs not yet filled in are left out. Home shows one Soon row only when payments are 30+ days late ("N payments are 30+ days late" → Money). `NEEDS` is filled by whichever of Home / Money drew last.
- **Reel cards: one tap goes to the gig again** (v0.30's tap-to-open-up is gone: `reelTap`, `gigMore`, `.tl-x` removed).
- **Importer:** rename has a Done button (`#b_ren`); It's complicated labels are "Your take-home" / "Gig pay" ("each" moved to the footnote); new client / venue / room boxes are only centered in view (`centerOn`, via `showNew`), never focused: no cursor, no keyboard (rule everywhere; `focusEnd` is only for the rename pencil). New band / New person don't grab the cursor either.
- **Open AI questions survive:** `impOpen(e)` = the AI couldn't call it, you haven't answered, and it was never sorted. `impDo` leaves those in `CALQ` instead of marking them "not a gig". `calCandidates` attaches the kept AI answer (`D.cal.ai`) to each event; `impQuestions(evs)` builds the question cards from kept answers, so Resume sorting (`calResume`) and Home's sort row (`calSort` → `calBulk`) open on the first gig-or-not question with no new scan, then step 2 as usual. `impNext` shows a waiting question before anything else; the resume card has its own Step 2 button. Home row: "N calendar events the AI wasn't sure about".
- Tests: 92 rule tests, 38 gesture tests (one-tap reel, list window scroll + kept place, need rows on Home vs Money, stop asking + No client row, open AI questions kept and re-asked, centered-not-focused new boxes, rename Done).
- Backup: backup/v0.33-before-v0.34.

## v0.35: Gigs tab is a plain upcoming list, no window (Dec 22, round 16)
- **The slot-machine window is gone from the Gigs tab** (`#tlbox`, the Past · All · Upcoming bar `w-gigs` and its swipe zone, the "Today" line, the tilt). `VIEWS.gigs` draws the cards (same `.tl-i` look, Up next / Last played labels, month lines) straight into the page in `#glist`: the page is the only thing that scrolls. `.glist .tl-i{animation:none}`.
- **Default = coming up, soonest on top.** Past gigs are an archive: `ui.gigPast` (off on every visit, `gigsReset`), turned on by the quiet "Show past gigs · N" button at the end of the list, "Include past gigs" in Sort & filter, a calendar jump to a past day, `seeGigs` (a client's / venue's / band's / link's gigs bring their history), or `openGig` on a past gig. Past gigs follow the upcoming ones under a "Past gigs · most recent first" line. `ui.gigSeg` is gone.
- **One control row:** "N coming up" (or the active filter chips, each ✕ to remove; "Past ✕", "Pay ✕" when on), then Select and **Sort & filter** (`filterForm`: Date · Pay · Tier at the top, `gSort(btn)` re-sorts the list behind without redrawing the sheet; tap the active one to flip). The sort chips row is gone.
- `fitGigs()` now only puts the page on the gig you came back from (`ui.focus`, `scrollIntoView`) or at the top; `ui.tlY` unused. `calGo` scrolls the page. `REELH()` is only for the reels that remain (Home's Coming up, client and venue pages: unchanged this round).
- Tried and dropped: a sticky title bar (html and body both hide sideways overflow, which stops `position:sticky` working; not worth touching that guard).
- Tests: 92 rule tests, 36 gesture tests (the two Past · All · Upcoming swipe tests went with the bar; new: Gigs opens on upcoming only, Show past gigs adds them below, only the page scrolls).
- Backup: backup/v0.34-before-v0.35.

## v0.36: More tabs (Admin, Profile, Settings), tiers on/off, ink-weight look dropped (Dec 22, round 17)
- **More tabs** = tabs without a spot on the tab bar: `MORETABS = ["admin", "profile", "settings"]` in `nav.js`. They are real tabs (`tab('admin')`, `VIEWS.admin/profile/settings` in `more.js`, names in `TABNAME`, so ↩ pills say "↩ Admin"); the More button stays lit in them and tapping it goes back to More. `moreTop(title)` draws "‹ More" + any ↩ pill + the title. `tab2(t)` = `tab(t)` that keeps the ↩ pill (cross-tab jumps: `markOrigin();tab2('admin')`).
- **More** itself: the three `.mtab` tiles (Admin shows a red count), Coming next, the version.
- **Admin** = the home of Home's "When you have time": `needsYou()` (the old Needs you builder, lifted out of `VIEWS.home`; pri 3 Do first, 2 Soon, 1 admin) filtered to pri 1, as a full list (no window). Home's When you have time header has "Go to Admin ›". The calendar row reads "Resume sorting" with a count (`.cnt`) only when open AI questions are queued, otherwise "N calendar events to sort"; "Reopen the whole calendar sort" (`calResume`) sits at the bottom when a calendar is linked.
- **Profile** = You and your invoices (name, invoice name, email, phone, Venmo, Zelle, checks, home address; `saveProfile`). The drive tile's "Add home" goes there.
- **Settings** = How you work, Online copy, Calendar, Your usuals (next gig #, usually due, slow-night tips, load-in, pack-out; `saveUsuals`), Tiers, Your data, Testing. `saveSettings` is gone (split in two so one page can't blank the other's fields). `account.js` redraws on `nav.tab === "settings"`.
- **Tiers:** the ink-weight look and its toggle are gone; `<html class="shine">` is fixed in `index.html` (the `html.shine` CSS stays as it is). **Show tiers** switch (`D.settings.tiersOff`, `tiersOn()` in `logic/tiers.ts`): off → `gigTier()` returns "none", `stats().tier` and `venueTier()` return null, so every ring, border, pill and name is neutral, and the Tier sorts (Clients, Gigs) and the client's "Why" block hide. Cutoffs stay saved.
- **Testing switch (this phone only, `DEV.tilt`, `html.notilt`):** Settings › Testing › Reel tilt on / off, to find out whether the tilt is why a reel is slow to start scrolling on the iPhone. Remove once answered.
- Tests: 92 rule tests, 39 gesture tests (More tabs open and keep More lit, Go to Admin + ↩ Home, tiers off and on).
- Backup: backup/v0.35-before-v0.36.

## v0.37: no windows anywhere, five statuses on top of the gig, Loose Ends, big plus (Dec 22, round 18)
- **No box inside a page scrolls on its own any more** (reels and list windows were too hard to scroll past on the phone). `.tlbox`, the slot tilt (`@keyframes slot`), `.capbox`, `REELH()`, `gigReel`, `ui.capY` and the Reel tilt testing switch (`DEV`, `html.notilt`) are gone. The gesture tests' `windows()` helper fails if any element in `#app` can scroll by itself.
- `gigCards(gs, { n, more: [label, onclick], history, ctx })` (`ui/parts.js`): a few `.tl-i` cards in `.gcards`, then a `.gomore` button. Home's Coming up = 5 cards + "Go to Gigs ›"; client Gigs (History | Upcoming switch kept) and venue Gigs here = 4 cards + "N more · Go to Gigs ›" (`seeGigs`). Language rule: say "Go to Gigs", so people learn gigs live in Gigs.
- `capList(key, rows, empty, { n, more })`: shows `n` rows (default 4; one extra if that's all there is), then either `more` (a "N more · Go to … ›" row from `moreRow(label, fn)`, for lists whose home is another tab) or "Show all N" / "Show less", which opens the list in the page (`ui.open[key]`, in use again).
- **Home Needs you:** top 3 of Do first / Soon / When you have time, each ending with "N more · Go to Loose Ends ›". **Loose Ends** = the old Admin tab (tab key still `admin`, `TABNAME.admin = "Loose Ends"`); it now lists all of `needsYou()` under the three headings, not just level 1. More's tile counts all of them.
- **Home:** a big black plus (`.plus.big`, `gigForm()`) next to search.
- **Statuses:** `STATUSES` = Inquiry · Booked · Invoiced · Paid · Cancelled (`gig-page.js`). On hold is gone: `migrate` turns `hold` into `inquiry` and anything missing or unknown into `booked` (one is always picked). `statusBar(g)` (`.stbar`) is the row at the top of the gig's card (inside `gigHero`, so it swipes with the card); picked colors: gray, green, blue, ink + check, red. Invoiced is neutral before the gig, yellow-ringed (`.due`, `invDue(g)`) from the day of the gig until invoiced, never for auto-invoice clients. `stNote(g)` above the row only says what the row can't (Late · Nd, Awaiting payment, Not paid yet).
- `setStatus(id, s)`: Paid = `markPaid` (records the balance); Invoiced = `alreadyInvoiced`; going back from Paid asks, then removes the payments; going back from Invoiced clears `invoice.sentAt/auto/manual`; an auto-invoice client's played gig snaps back to Invoiced with a toast. The Invoiced Yes / No switch and the old Status section at the bottom are gone.
- **Gig page order:** card (status on top) → Getting paid → Pay → Who's playing → Fun stats → Delete.
- Not changed: the server's calendar feed still has a `HOLD:` prefix for a status that no longer exists (harmless).
- Tests: 93 rule tests (status upgrade in `tests/data.test.ts`), 44 gesture tests (no windows on any page, Show all in the page, fixed cards + Go to Gigs on Home and a client, status row taps, a card swipe that starts on the status row, the big plus, Loose Ends).
- Backup: backup/v0.36-before-v0.37.

## v0.38: the app asks its own questions, needed fields, unpaid in one go, past gigs as a filter, Marketing (Dec 22, round 19)
- **Never `confirm()` / `alert()`.** `if (!await ask(title, body, { yes, no, danger, must })) return;` (`ui/sheets.js`): resolves true / false; a tap outside = no unless `must`; `no: ""` = one button (a message); two at once queue. It lives on `<body>` (`#ask`, `.askov`), above sheets. The function asking must be `async`. The gesture tests fail on any browser pop-up. Sync's "two copies" question goes through `syncHooks({ conflict })` (true = keep online; `asking` stops it being asked twice).
- **Needed fields** (`ui/need.js`): `rfield(label, box, reason)` = a small * and, when left empty (on leaving the box or on Save), red + the reason; `if (!checkReq()) return;` starts the save; `reqSay(id, why)` for a filled-in box that's wrong; `reqSweep()` after filling boxes by code. New gig and the gig page's one-piece editors: name, client, date, start, gig pay, and your take-home when a band plays. "No client / not applicable" and pay `0` are answers (they set `g.skip`); blank isn't. The importer is not changed ("Don't know is always OK" there).
- New gig, band: `#g_cut` (`gigCut()`, `cutFrom()`) fills in from the band's split; typed over = `g.cx` with one "Everyone else" payout. Payment due reads "The usual" (nothing cut off; a test measures it).
- **Gig card:** no chevrons (`.ghero`), "Change" / "Linked" / "Edit all" are a quiet pencil (`.dchg.ped`) on the rows that open another page (they keep their small ›); other rows edit on tap. Pay row: "$150 yours · $300 band pay", due under it.
- **Gigs tab:** `ui.gigWhen` = "up" | "past" | "all" replaces `ui.gigPast`. "Show past gigs" / "Show coming up" (`gigsWhen`) swap a filter and go back to the top. `ui.gigN` (15, `STEP`) + "Show more gigs"; coming back to a gig further down extends it. `gigMatch(g)` is the one filter test (list, `gigSeq`, unpaid). `seeGigs(k, id, when)`: a client's History opens "past", Upcoming opens "up". Sort chip (`ui.sortChip`, `#c_sort`): shows once you've sorted, tap = flip (`gFlip`), ✕ = usual order (`gSortOff`).
- **Go to unpaid:** `seeUnpaid(act)` = Gigs filtered by `ui.gf.owed`, Select on, every one ticked, no cap (nothing ticked out of sight), cards show what's owed. The bar's "Mark paid · $total" (`selBal`) follows the ticks; 2+ asks first. From Home's 30+ days late row, Money (under Who owes you), and the pop-up of any invoice / late row.
- **15 at a time elsewhere:** `capper(key)` (`cap.take(rows)`, `cap.more()`, state `ui.lim`, reset by `tab()`): People lists, Loose Ends. `capList` opens 15 at a time too. The calendar import list is not capped (its ticks must all be visible).
- **Home order:** Next gig, Needs you, Money, Coming up. **Marketing** (More tab, `marketing.js`): `marketingNeeds()` (the check-ins, moved out of `needsYou()`) and Where clients come from (`c.lead`, 12-month take-home). Home shows check-ins only when `needsYou()` is empty.
- **Importer:** "The dates" list under the name (`bDates`, `bOff`, `BG.off`; 5, then Show all): Cancel crosses one out (Undo until you save); saved as status Cancelled.
- Watch out: a button inside a `.chip` needs its own entry in `FAST` (`ui/feel.js`), or a finger tap clicks the chip instead (`.chip.two button`).
- Search: room above the box, short placeholder, the sheet keeps its height. `.f>.mi` no longer picks up the label's margin (money boxes sat 4px in).
- Tests: 94 rule tests, 55 gesture tests. To run the gesture tests faster, build once and run `-t` groups side by side.
- Backup: backup/v0.37-before-v0.38.

## v0.39: startup wizard, Picky, Coach, the importer knows your people (Dec 22, round 20)
- **A brand-new phone opens an empty app with the startup wizard up** (`loadSaved` → `blank()`, `D.setup = {}`; it was sample data). `setupDue()` = `D.setup` exists, not `done`, not `put` (closed with Later). Data from before v0.39 has no `D.setup`, so it never opens by itself there; Settings › How you work › Run setup again. An unreadable saved copy is kept under `gig-app-data-unreadable`. Start fresh and "Set up my own" (sample banner) open it too.
- **The engine** (`src/ui/wizard.js`: `wizOpen(def, at)`, `wizGo`, `wizNext`, `wizSay`): full screen `#wiz` (z 15: over the tab bar, under the pop-ups, so signing in opens on top), one question at a time, one big button that reads "Skip for now" while a skippable step is empty. Every Next saves; closing the app reopens on the same step (`D.setup.at`). `#app` and `#tabs` are `inert` meanwhile. Answers: `wzCards` (one / many), `wzChips`; names: `qBox` + `qRead` ("a, b" adds both; a name left in the box counts on Next). Picky's bubble keeps its height so the choices never move under a finger. `stayPut` (feel.js) is the shared "nothing scrolls behind" guard.
- **Startup** (`src/screens/setup/setup.js`, `SETUP`): how you play (`settings.plays`) · Drummer / Manager Mode (`settings.level`) · where your gigs live (`D.setup.cal`) · you · bands (not when solo) · clients · venues (not in Drummer Mode) · recap → Gigs tab. No AI. Client + "You also play at their place" makes the venue; `c.venueIds` ties places to clients.
- **Modes are a plan, not live:** `src/logic/modes.ts` (`FEATURES`, `inMode(k)`); only the wizard reads it so far. Everything shows in both modes until Christopher decides the split.
- **No gigs at all:** Home and Gigs show `firstGig()` (Add your first gig / Bring in my calendar; which comes first depends on `D.setup.cal`). `calStart()` = one pop-up: account → link → sort, only the step that's left is open; it comes back after signing in. `accountGo` asks before replacing clients, bands or venues, not just gigs.
- **Picky** (`src/ui/picky.js`): the helper, a tortoiseshell guitar pick (`picky(mood, size)`, `pickySays(html, mood)`; moods hi, think, yay, smirk). On every `tip()` too. `settings.pickyOff` = no tips. All lines are written ahead: never an AI call.
- **Importer matching** (`src/logic/match.ts`): `matchIn(text, list)` (same name, name inside the title, short version, one letter off; two that fit = none), `guessGig(e)` → client, venue, band (a venue brings its one booker, `bookersOf`). Used by `addCalGig`, `batchDetails` ("Matched to yours: …"), `looksLikeGig`, the linked-gig check. The AI also gets "who books where" (`pairs`) and returns the `band` per group; a title that is just a known client or venue now counts as a gig (the only exception to "a bare name is always not_sure"). **Not tried against the real API.**
- **Coach** (More › Coach, `D.coach`): words in `src/data/coach.ts` (draft copy; item ids are saved, never rename them; `take` = Christopher's story per module), rules in `src/logic/coach.ts` (`nextUp`, `seasoned`, `AUTO` items that tick from real gigs), screens in `src/screens/coach/`. Page order: work on this next → the set list (3 steps in order, then Encore in any order) → by topic → tools (`tools.js`: ask for a gig, how many songs, least to take, packing list). Pages: `coachstep`, `coachtopic`, `coachmod`. Its questions run on the wizard engine. `settings.coachOff` hides it.
- Tests: 110 rule tests (`tests/match.test.ts` new), 67 gesture tests (`tests/touch/setup.test.ts` new). `Phone.open(device, true)` = a brand-new phone; otherwise it loads the sample data. Run the two gesture files side by side.
- Backup: backup/v0.38-before-v0.39.

## v0.40 – v0.41: account and import hardening, before sharing with friends (Dec 22)
- **Loaded data is tidied first** (`cleanData` in `src/data/clean.ts`, first thing in `migrate`): ids are plain letters, digits, - and _; dates, times and counts hold only what those can have. Real data comes through unchanged. **Rule: text from calendars, typed names or backups never goes inside an inline handler.** Use an id, a list index or a data attribute with a listener (see `impList`).
- **Server accounts live in `server/src/accounts.js`** (`openAccounts` = signed out, `myAccount` = signed in). Database changes are only ever `CREATE TABLE IF NOT EXISTS` (new: `session_seen`, `reset_codes`), so old data works and going back a version works.
- Settings › Online copy: Change password (signs out other devices), Sign out everywhere, Delete my account (then keep or erase the phone's copy). A wrong current password is a 403, never a 401 (`api()` signs you out on a 401).
- Sign-ins end after 90 days without use (`SESSION_DAYS`); ones from before count from Dec 22 2026 (`SEEN_SINCE`).
- **Reset codes:** the account whose email is in the Cloudflare secret `OWNER_EMAIL` sees "Reset code for a friend". The code works once, for an hour, and signs the friend's other devices out. No `OWNER_EMAIL` = the feature is off, and nobody can sign up with that email.
- Limits are 10 tries per 15 minutes (`tooMany`): per email for signing in, per person for "your current password", per place (`fromWhere`) for invite and reset codes.
- Notes about who sees what sit at sign-up, the AI button, the home address and calendar linking (`CAL_NOTE`). Keep them true when a feature changes what's sent.
- **Sample data** is clearly made up and marked `demo: true`. `leaveSample(d)` = an empty app plus whatever you added yourself (`null` for an older, unmarked sample: ask). Used when signing up or in, Start fresh, Set up my own, and when a calendar event becomes a gig. The sample can't be loaded while signed in. No real names in anything the app shows (a test checks).
- AI sorts: a failed one is given back only when Claude turned the request down with an error; an answer that couldn't be used, or a dropped line, counts.
- Tests: 139 rule tests (the real server code on an in-memory database: `tests/server.ts`, with `tests/fake-ai.ts` for the AI library), 83 gesture tests (`imported.test.ts`, `account.test.ts` new).
- Backup: backup/v0.39-before-v0.40.

## v0.42: phone notes on v0.39 (Dec 23, round 21)
- **No gigs = the "Nothing here yet" card stays** (Home and Gigs), whatever else is waiting; with calendar events queued it leads to sorting them (`firstGig`), and Needs you sits under it.
- **How you play = four levels, each including the ones above** (`PLAYS`, `playTier()`: hired, solo, leader, manager). It hides nothing: it picks Picky's tips (`src/data/guide.ts`, drawn by `guideTip()` under the page title, one at a time, ✕ = for good). No level picked = no tips. What the app shows is still Drummer / Manager Mode's job.
- **Startup:** bands are cards (`SB`, `SBO` = the open one, `suBandKeep` writes them); venues are added per client in a pop-up (`suVenuePop`), skipped when there are no clients. A venue is still its own thing, attached through `c.venueIds`: two clients can share one. Buttons say what they add (`qBox(…, btn)`).
- **Typing:** in pop-ups and wizards the focused box moves to the middle of the space above the keyboard (`centerTyping`, feel.js), only once the keyboard has settled. **Not checked on a real iPhone.**
- **+30 days to pay** on a gig (`payExtend`, `g.extra`, `payDays(g)`): on top of whatever the gig follows, sent or not; printed on invoices; never a lock, never passed on.
- **Importer:** AI not sure is first and open by default (`impFirst`); it lists one line per kind (`IMP.kinds`), the arrow opens the dates; `impOpen` is the one test for "still waiting on you" (chip, list and cards agree). "Redo the gig-or-not cards" (`impRedo`) goes through every kind the AI couldn't call again, answered or not.
- "+ New client / venue / band…" sits right under the first choice in every picker. Later / finished in the sorter → `sortLeave()`: Home at Needs you (Loose Ends and gig pages stay put).
- Picky is a matte green .88 pick. The sample's banner button goes to the startup.
- Restoring a backup replaces everything (never merges); the warnings say so.
- Tests: 140 rule tests, 92 gesture tests.
- Backup: backup/v0.39-before-v0.40 (v0.40 to v0.42 ship together).

## v0.43: the keyboard, everywhere (Dec 23)
- **While you type, nothing floats.** Two marks on `<html>`, set in `ui/feel.js` (`fitViewport`): `.typing` (in a box that brings up a keyboard; set on focus, before the keyboard moves) and `.kb` (keyboard measured as up). The "keyboard" block at the end of `sheets.css` is the one place that says what each frozen bar does. **A new frozen bar must be added there**; `tests/touch/keyboard.test.ts` fails on any stray.
- Pop-up title and Save bars go back to their own spot in the pop-up (no jump). Tab bar, Select bar and a wizard's top and bottom rows hide.
- **Why it broke:** opened from the home screen, an iPhone shrinks `innerHeight` along with `visualViewport.height`; in a Safari tab only the second shrinks. Measure against the tallest height seen at that width (`TALL`), never against `innerHeight`.
- `centerTyping` centers the active box in pop-ups, wizards and plain pages (Settings, Profile). A finger that starts scrolling cancels it.
- `layersInert()`: only the top layer is usable, so the keyboard's up / down arrows can't reach a page behind a pop-up. Call it whenever a layer opens or closes. Pages are never locked with `overflow:hidden`.
- Not done on purpose: moving pop-ups to the browser's own `<dialog>` (it changes stacking and what gets focused on open; no gain for a phone app today).
- New text boxes on a new page or pop-up: add the place to `PLACES` in `keyboard.test.ts`. `Phone.keyboard(up, "tab" | "home")` pretends both ways; test both.
- Fixed: dismissing a Needs you row right after Start fresh or loading the sample (`dismissReasons` was only added on reopening).

## v0.44: end of pop-ups, Coach at your own pace, Picky's outfit, the false "two copies" question (Dec 23, round 22)
- **The end of a pop-up sits right on the keyboard**: with the keyboard up, `.sheet` and `#app` have no extra room at the bottom any more, so Save scrolls up as the last thing and stops there. A box near the end sits lower than the middle. Wizards (`.wz-body`) keep the extra room: they have no button while you type.
- **Picky** (`ui/picky.js`): standard Tortex shape (rounder tip), no ".88". `picky(mood, size, coach)` / `pickySays(html, mood, id, coach)`: `coach = true` adds the cap, whistle and clipboard (`#pkcap`, `#pkgear`), used everywhere in Coach, on its tile in More, and by a wizard with `coach: true`. New moods: wink, proud, wow, stern.
- **Coach pace:** checklists have Later (top right, back to Coach) and Skip for now (bottom, `coachSkip`: `D.coach.skip[moduleId]`, suggested after everything else until something in it is ticked). A finished one offers Next or "That's enough for today". "You're here" is a black pill (`.sl .here`).
- **"Two different copies" only asks when it has to** (`sync/sync.js`): `schedulePush(true)` = the app did it (calendar matching, drive times), and `SYNC.mine` says whether you changed anything yourself; app-only changes give way to the online copy. `SYNC.sent` = fingerprints of saves that never got an answer (app closed mid-save), so your own save coming back isn't taken for another phone's. An edit made while a save is on its way now stays unsaved until it's really sent. **New background changes must call `schedulePush(true)`; anything a person did, `schedulePush()`.**
- Backup: backup/v0.43-before-v0.44.

## v0.45: the new look (Dec 23, his picks 1C, 2D, 3C + 3D, 4A, 5B)
- All of it is in `src/styles/look.css`, loaded last so it wins over the plain versions. Take the import out of `index.css` and the old look is nearly back (the Next gig markup is new).
- **Dark top on every page:** `night(html)` → `<header class="nh">`, always the first thing in `#app` (tab roots, `moreTop`, `backBtn`). A new page must start with one of those (a test checks). `html` itself is navy (`--night`), so the clock strip and the bounce past either end match; `theme-color` and the manifest say the same navy. The status bar style stays `default` on purpose: changing it needs the app re-added to the home screen. **How the clock strip looks on a real iPhone isn't checked.**
- **A color per tab:** `--t-home/gigs/people/money/more`; `render()` puts `data-tab` on `<html>`, `.sec` headings wear `--tc`; `sec(l, r, "money")` borrows another tab's color (Home does). Colors are for headings, icons and decorative tiles, never a status.
- **Shine:** `--g-ink` (black buttons, take-home pills), `--g-white` (white buttons), `--gl` (an overlay on any color). The tab bar is solid (no blur) and the page fades out behind it (`body::after`, hidden while typing).
- **Next gig** (`.ngig`): the month's color (`MPAL`) across the top with the date and countdown (`.mq`), no heading or date box, tighter tiles.
- Backup: backup/v0.44-before-v0.45.

## v0.46: one Needs you page, Picky's tips sit by what they explain (Dec 23, round 24)
- **Needs you page** = the old Loose Ends tab (tab key still `admin`; `needsGo()` opens it with the ↩ pill). Four areas (`AREAS`): Gigs, People, Money, Loose ends (calendar events to sort, link suggestions, complicated gigs). `allNeeds()` = `needsYou()` (minus the 30+ days late summary, `press`) + `moneyNeeds()` + `marketingNeeds()`; every row has an `area`. Its count is the one number on Home ("See all N ›"), on More's badge and in the area tiles (`.ntiles`, tap = scroll to it). Inside an area: Do first, Soon, When you have time.
- Home still previews only gigs and admin, plus money when it's pressing and check-ins when nothing else is left. The Money and Marketing tabs keep their own lists (same rows, same dismissals).
- **Tips** (`GUIDE` in `data/guide.ts`, `guideTip()`): `at` = the thing it explains (the tip goes right under it; not on the page = it waits), `go` / `l` = what a tap opens, `seg` = only on that part of People. **Every new tip needs an `at`**, and a `go` whenever there's something to open; a test taps each one. `ui.show` = Picky just sent you here, so that page's tip shows even if you'd closed it.
- Row icons (`docOf(area)`) wear their area's color.
- Backup: backup/v0.45-before-v0.46.

## v0.47: Money has two sides, Income and Expenses (Dec 23, round 25)
- `ui.moneySide` ("in" | "exp", switch `#w-side` at the very top; `tab("money")` opens on Income). Income: Everything · Solo · bands; the 12-month bars are buttons → `VIEWS.month` ("2026-12"; follows the band switch).
- **Rules in `src/logic/expenses.ts`, screens in `src/screens/money/expenses.js`.** `D.expenses`, `D.gear`, `D.settings.travel` (drive / carpool / ride / mix, asked in Profile and on a gig's expenses), `D.settings.car` {year, make, model, mpg, gas}, `g.trip` {drove?, miles?, fare?} = only what differs on that gig.
- `tripOf(g)` works out miles (map distance both ways, or typed), gas (needs mpg) and the IRS value; `costRows(from, to)` = every cost (typed, gear bought in that time, gas and fares of played gigs). Take-home and tiers don't change with expenses.
- **IRS rate:** `MILE_RATES`, by date (72.5¢ from Jan 1 2026, 76¢ from Jul 1 2026). Add a line when it changes, usually late December.
- Map lookups now keep miles too (`D.drive[k].mi`); older ones are asked once more. `milesFill()` does a year's worth slowly (the free map service allows one a second).
- Pages, all in Money: `month`, `gigexp` (from the gig page's Expenses row), `expcat`, `gear` (by type or by bag), `car`. Open them from other tabs with `openMoney(view, id)`; a new one needs a name in `MONEYP`.
- **Miles per gallon lookup:** `GET /api/mpg` (`server/src/mpg.js`, signed in only) reads fueleconomy.gov. **Never run against the real site from here** (blocked in this environment); tested with a pretend one.
- Names: script parts and logic exports share one namespace; a clash only shows when the page runs (the build passes). Check a new top-level name isn't taken.
- Backup: backup/v0.46-before-v0.47.

## v0.48: softer edges, swipe the Next gig card (Dec 23, round 26)
- **The white haze over the dark top** (his iPhone, v0.45): newer iPhones blend the strip behind the clock from the **body's own background color**, so `html` and `body` are both navy now and the light page is painted on top (`body::before`, z -3, inside body's own stacking context). Never give `body` a light background again. **Not checked on a real iPhone yet.**
- **The page is a rounded sheet on the dark:** `.nh::before` = the dark, `.nh::after` = the sheet's shoulders and a blue wash fading down, `body::before` = the page with a faint blue shade at both edges (the "frame"). Wizards match (`.wz-body`). On screens wider than 520px the sides stay navy.
- **Next gig card swipes** (`nextDeck`, `homeCard`, `homeStep` in `home.js`): same engine as the gig page (`data-sw="gig"`, plus `data-home` and `data-gap="9"`, so the neighbors' edges peek in). `ui.homeGig` = the one showing, reset by `tab("home")`. Past cards show Expenses instead of Directions and never look up a drive.
- `renderSoon()` (swipe.js): use it instead of `render()` for anything that arrives on its own; it waits until no finger is down.
- Backup: backup/v0.47-before-v0.48.

## v0.49: contacts, who gets which emails, invoice settings (Dec 23, round 25, part 2)
- The **Accounts payable** tag is now **Invoicing** everywhere (musicians read the old one as a bill to pay); `migrate` renames it in saved data and backups.
- **Needs you › People:** "N clients need a contact" (`contactNeeds()`: a gig in the last year or coming up, and no phone or email on anyone). `contactSheet()` lists them, Add returns to the list (`CNEXT`), Skip sets `client.noContact`.
- **Who gets which emails** (`mailSheet(cid)`, client page): per email, Invoices (`k.invEmails`) and Everything else (`k.otherEmails`); All emails ticks both. `mailFor(c)` feeds the page's Email button; `invEmailsFor(c)` the invoices. Nobody ticked = Invoicing / Primary, as before.
- **Invoices page** (`openMoney("invoices")`) with a cog → `VIEWS.invset`. `D.settings.inv` holds only what differs from the profile; read everything on an invoice through `invSet(k)` / `invMe()`, never `D.settings` directly. "Usually due" and "Next gig #" there are the same numbers as in Settings.
- Backup: backup/v0.48-before-v0.49.

## v0.50: Marketing, Options, dark mode, Picky's cards, metal picks (Dec 23, round 27)
- **Tier look on gigs (his pick C):** a gig shows its tier in one place, a small metal guitar pick before the take-home (`pill()`, `--pk` in `tiers-shine.css`). No metal borders, black pills or tinted client names on gig cards, Next gig or the gig page. Clients and venues keep their rings and names.
- **Campaigns** (`src/logic/campaigns.ts`, `D.campaigns`, screens in `more/marketing.js`): reminder schedules, nothing is ever sent. Kinds: quiet for / every / once a year / never, with months off. A client is in one campaign of their own or follows the default ("Steady clients", `D.settings.camp`): `campOf(cid)` decides, `campDue()` says when. "I reached out" sets `client.reached` and restarts the clock.
- **Lead sources:** `client.lead` (a source) or `client.leadId` (the client who sent them); your own sources in `settings.leads`. Read with `leadName(c)` / `leadKey(c)`. A client's page has **Referrals** (`sentHTML`): the gigs of the clients they sent; "Go to Gigs" uses the `ui.gf.ref` filter.
- **Website card** (bottom of Marketing) is built but hidden until `WEB_EMAIL` in `marketing.js` has an address: this repo is public, so he picks which one.
- **More tabs:** Profile = you, how you get paid, Your usuals. **Options** = how the app looks and acts (light / dark, Picky, Drummer / Manager Mode, tiers, Coach). Settings = online copy, calendar, your data.
- **Dark mode** (`html.dark`, this phone only, `gig-app-theme`; `themeSet`): `src/styles/dark.css`. Neutral colors in the other styles are written as roles with the light value as fallback (`var(--surf,#fff)`, `--fill`, `--track`, `--soft`, `--edge`, `--ink2`, `--faint`). **Any new color on a card must use a role.** Paper (invoice, set list, print) stays white. A test reads every page in dark for words too close to their background.
- **Deep links (rule):** anything that points at a setting lands on that exact box: `goSpot(tab, sel)`, `goMoneySpot(view, id, sel)`, `spot(sel)` (scrolls to it, lights it up).
- **Picky** (`data/guide.ts`, `guideTip` in `nav.js`): one card at a time under what it explains, with its button / Skip for now (until the app reopens) / Dismiss (for good). Five a page at most (tested). None left = the small pick in the page's top row (`pickBtn` → `pickyHelp`, all tips for that page). `settings.pickyBtn` = just the pick, `pickyOff` = gone. Startup asks. `guideGig('split')` etc. open the exact pop-up on a real gig.
- **Gas price:** "Fill in today's US average" on the car page (`GET /api/gas`, `gasPrice` in `server/src/mpg.js`). There's no free official price by ZIP. **Not tried against the real site** (it was down for maintenance on Dec 23); tested with a pretend one.
- Touch tests: `Phone.open` puts Picky on "just the pick" so his cards don't shift other tests; a Picky test sets `D.settings.pickyBtn = false`.
- Backup: backup/v0.49-before-v0.50.

## v0.51: phone notes on v0.50 (Dec 23, round 28)
- **More's order:** Coach, then Flyers | Follow-up inside one blue frame marked Marketing (`.mgrp`), Needs you | Profile, then Options and Settings as short rows (`.mtab.slim`). Follow-up is the old Marketing page (tab key still `marketing`).
- **Flyers** (`more/flyers.js`, `D.flyers`): a picture for one gig or for your next dates, drawn on a canvas from what's in the app (`flyDraw`, 4 looks, 6 color pairs). No AI, nothing uploaded, only words are saved, and it keeps itself as you type. `flyWant()` = gigs in the next 30 days anyone can walk into, with no flyer (`flyPublic` leaves out weddings, parties, private and corporate clients).
- **Pick lists:** every `<select>` opens the app's own list (`ui/pick.js`, `pickOpen`), at the bottom of the screen, on top of everything. Why: the phone's own menu hangs where the box was, and the keyboard closing or a pop-up resizing moved the box. Keep writing plain `<select class="in">`; Find box above 15 choices.
- **The snake:** `spot(sel)` runs a line around the card, then the exact box, which stays lit and fades (`snake`, `spotEnd`). It's an overlay, so nothing moves. Any pointer to a box should use it.
- **Percent boxes:** `pctIn(id, v)` (the % sits behind the number, with room), `symSet` flips a box between $ and %. Never a bare number box with a symbol typed next to it.
- **Split rules** (`ruleForm`, `RF`): 1 sound guy or other (paid first, can be only a name: `{who:"", name}`), 2 special rate for a bandmate, 3 the rest (evenly or percent). A flat rate from `feeMax()` ($100; Options, The fine print) up is that person's whole pay, so the rest turns to percent with 0 for them; below it's a fee on top of their share. Typing one percent evens out the ones not typed (`evenOut` in `logic/money.ts`).
- **Saved marks:** after a save that stays on the page, call `saveStamp(k)` and show `savedMark(k)`; a tap gives the exact time (`D.saved`).
- **Picky:** a tip's `does` = what puts it away for good when done by hand (names of functions, watched by `tipWatch`; they must be `function` declarations, not `const`).
- **Picky upkeep (rule):** whenever a page, a button or a pop-up changes, read its part in `src/ui/walks.js` again in the same commit: do the words still say what's there, does `at` still point at that exact thing? `walks.test.ts` checks that they work, not that they're true.
- **The year chart:** first tap on a bar shows that month under the chart (`monthPeek`), a second tap or its button opens the month's page.
- Light or dark starts on Match phone.
- **Hidden or shelved things** are listed in Builds `gig-app/hidden-and-shelved.md`; add a line there whenever something is hidden. Jobs for later are in the Builds `encore` skill.
- Backup: backup/v0.50-before-v0.51.

## v0.52: Picky's tours (Dec 23, round 28)
- `src/ui/tour.js`. `tourStart("full" | "quick" | "page")`. The page stays live; his panel (`#tour`) floats over it and a ring (`.tring`) runs around the thing he means. `tourTick()` runs after every `render()` and whenever a layer opens or closes.
- **A step** says where it happens (`here`, `start`), what it points at (`at`) and what counts as doing it (`done`; none = a Next button). Anywhere else = "Oops, you accidentally tapped …" and Take me back. "Do it for me" skips ahead. Steps depend on there being a gig coming up; with none, it ends on the empty Gigs tab.
- **Full** = the person taps. **Quick** = Picky taps. **Page** = that page's tips (`pageTips`, by level), from the pick at the top of any page.
- **Words with a picture** (`WORDS`, written `[[taskbar]]` or `[[card|cards]]`, drawn by `dict()`): press and hold shows the thing small, above the finger (`dwShow`). The taskbar one is a copy of the real one.
- **When the layout changes** (a tab renamed, moved, a new one on More), walk through `tourFull` and `tourQuick` too.
- The startup's last question offers the tour (`SUT`); also in Options, Picky.
- Backup: backup/v0.51-before-v0.52.

## v0.53: several clients at once, AI for notes and photos, one switchboard (Dec 23, round 28)
- **One box per client** (`src/screens/people/quick-add.js`, `QB`): in the startup and People › + › Add a few at once. Commas between facts; the keyboard's Next goes to the next box. `readClient` / `fileClient` (`src/logic/read.ts`) are free rules: phone, email, street address, business words. The line under a box says how it was read; Change = `qbFix`. Running it again on a changed box swaps out only what that box added (`contact.raw`, `venue.raw`, `c.rawV`, `c.rawN`).
- **What was typed stays**: `client.raw` (text), `client.read` (pieces settled by you or the AI). `placeFix` uses it when gigs are imported: a typed "contact" with 3+ ticked gigs of that name becomes a venue, and the toast says so. Never a first-and-last name (unless events happen there), never a contact added by hand.
- **AI reads** (`POST /api/ai/read`, `server/src/read.js`): clients or gigs out of unclear lines, photos (shrunk on the phone), PDFs and text files. Small model only. It never saves anything: clients come back as boxes to check, gigs go through the importer (`readGigs`, `src: "read"`, no `calKey`, so a calendar linked later adopts them). Contact cards (.vcf) are read without AI. **Not tried against the real API.**
- **The switchboard** (`server/src/features.js`): every paid feature is listed there. Cloudflare variables: `AI_PLAN` = free / basic / full (not set = full), `AI_OFF` = single ones ("read_files,sort"), `AI_CAP_READ_TEXT` / `AI_CAP_READ_FILES` = uses a month (0 = none). `/api/me` says what's on (`SYNC.ai`, `SYNC.reads`) and the app leaves the rest out (`readsOn`). **A new AI feature needs: a line in `AI_TASKS`, a name in `PLANS`, a cap, `runAI` around the call, and a row in Builds `gig-app/AI-COSTS.md`.**
- Backup: backup/v0.52-before-v0.53.

## v0.54: small fixes to v0.50 to v0.53 (Dec 23)
- **Clients you already had:** `qbSave` keeps a copy of them from before a box added anything (`r.was`), so changing or emptying the box starts from there again. Their name is never touched (`fileClient(…, keep)`). A contact saved by hand loses `raw`: nothing automatic moves it after that.
- `closeSheet()` also forgets an open pick list (`PK`). Anything else that remembers "a layer is open" must be cleared there too: going back skips `dismiss`.
- Editing a saved percent rule: `typed(rest)` = the percents that were chosen, which stay put; the evened-out ones move.
- A dates flyer draws `flyDates(f)`: only what's still coming up.
- The startup's client step has the photo button too (`#qb_rd`, filled in again by `qbSigned()` after signing in). `qbHold()` keeps the boxes while someone makes an account.
- Picky's tips tied to a Save (`does`) only go away when it really saved.
- Backup: backup/v0.53-before-v0.54.

## v0.55: what you type counts (Dec 23, round 29)
- **Rule, everywhere:** leaving a box, a pop-up or a page any way but Cancel keeps what's in it. All of it is in `src/ui/keep.js`; its top comment says how to mark a new one:
  1. **A box with its own Add button:** `data-add="fn"`, and fn in `ADDS`. Leaving the box = tapping Add (`qBox` does it for you).
  2. **A pop-up with a Save button (`.sbtn`):** automatic. A tap outside, a drag down or the back swipe (`leaveTop`) presses Save if something changed (`keepSnap`, taken at the first touch). What Save refuses keeps it open. Its top button turns into Cancel. `data-nokeep` = never pressed by leaving (sends, deletes, passwords, changing other gigs). `data-keep="…"` + `KEEPS` = something else: an invoice keeps a draft, tips verify only the ones you changed, the importer's set and clients read off a photo ask first.
  3. **A page with a Save button:** `data-save="page" data-scope="id prefix"`; the save function takes `quiet` and ends in `kept(k, quiet)`. Each box is saved as you leave it, without redrawing (`keepData()` = `save()` minus the redraw).
- Boxes are kept just after the tap that left them, or right before a button's own job: nothing moves under a finger, and a tick isn't lost to a redraw.
- `closeTop()` = close without saving; use `leaveTop()` for anything that means "I'm done here". `tab()` and `go()` leave the active box first.
- Messages (`.toast`) let taps through: they sat right where you tap to close a pop-up.
- Tests: `tests/touch/keep.test.ts` (its own group in `publish.yml`). A new Save pop-up goes in its list.
- Backup: backup/v0.54-before-v0.55. Preview for friends: `/preview/v0.55/`.

## v0.56: Picky's walkthroughs rebuilt, Mark paid on Who owes you (Dec 24, round 30)
- **One engine** (`src/ui/tour.js`; read its top comment) and **one file with everything he says** (`src/ui/walks.js`: `WALKS` per tab / page, `tourFull`, `tourQuick`, `tourBye`). `data/guide.ts`, `GUIDE`, `guideGig()` and the other `guide…` helpers are gone.
- **A step** knows its place (`p`: tab, page, switches, pop-up), the exact thing (`at`), his words, and what counts as done (`done` or `tap: 1`). Next is gray until it's done; tapping it early shows where to tap, with Do it for me. Back starts the step before over in its own place. `peek()` = open a pop-up, look, close; `hop()` = go to a page and come back.
- **Rules:** a step points at the exact thing its words are about. Something to tap = tapping it is the task. He never changes real data: practice ends with Cancel, and the status step taps the one that's already on. Tab names go in `{Gigs}` (`.tn`); a test fails on a bare one. A new page or tab needs a `WALKS` entry (tested). A new section gets an id: `sec(l, r, c, id)`, pointed at with `#id+.card`.
- **The line** (`ringOn`, `.tring`): one element that's only ever moved, checked every frame. Once around and it stays; `.loud` (the snake keeps running) after 12 quiet seconds, an early Next, or coming back from somewhere else. The old one started over on every `resize`, which phones send while scrolling (the browser's bar).
- **Cards on the tabs:** a part with `card` gets one, one at a time; `must` = a basic, no Dismiss, it goes once you've done it (`DOES`: functions that count). The pick at the top of any page = the whole page's walkthrough, or one part of it, or Tour the whole app.
- He works inside pop-ups (`#tour.in`, above the sheet; `html.touring` gives room to scroll). Any other pop-up, question or pick list: he hides until it's closed.
- `tourHot`: what he points at takes the first tap even while the page is gliding.
- **Who owes you** (`oweRow`, `oweSet`, `PAIDNOW` in `money.js`; swipe in `swipe.js`, `OW`): Mark paid on every row, or swipe left and the button grows over it. Marked rows stay put in green with Undo until you leave. Swiped rows are written down once no finger is on the list (`owFlush`). The heading goes to the unpaid gigs. Late / to-invoice pop-ups have Mark paid too.
- While he moves the page (`T.glide`), only his card and his target take a tap: a tap once landed on a neighbour and changed a client.
- Tests: `tests/touch/walks.test.ts` does every step of every page with a finger on two phone sizes (four groups in `publish.yml`). `SAID=<folder>` writes out everything he says next to what he points at: read it after changing his words.
- Backup: backup/v0.55-before-v0.56.

## v0.57: the app updates itself, a scroll test for every page, pictures that match (Dec 24, round 31)
- **"Scroll up a little and it jumps to the top"** was v0.55's Picky: every `resize` (a phone's browser sends one each time its bar slides in or out) made him scroll back to his target. Gone since v0.56; Christopher was still running the old copy. **Rule: nothing may scroll the page because the window changed size.** `tests/touch/scroll.test.ts` drags every page with the bar moving, with his cards, on a walkthrough and with the snake running, and fails if the page goes anywhere the finger didn't take it.
- **New versions** (`start.js`: `updReady`, `updGo`, `updBack`): it looks for one each time you come back to the app and starts itself over on the same page and spot, but only when nothing's open, typed, selected or under a finger (`updBusy`). Otherwise a "New version ready. Update" button waits at the top (`#upd`). Never in a locked preview.
- **Pictures behind words** (`WORDS`, `dwAbout`): drawn from what he's saying. The first `{Tab}` in the sentence is the one that's lit, `[[page]]` has the name of that gig or client, `[[back button]]` is the real one.
- Backup: backup/v0.56-before-v0.57.

## v0.58: the Frankenstein is the app (Dec 23, round 32)
- **What a phone gets** = pieces from `src/rivals/` laid over the pages from before: the Frankenstein (`f`, `fk_*`, built on Your call's skeleton `rb_*`) for every area, except **Home, which is Your call's** (`rb_home`: his pick for now; the top card is an open decision, Builds `gig-app/ROUND-32-PLAN.md`). `src/rivals/main.js` decides: the first code listed for an area in `VLINEUP` is what ships. How pieces work: `src/rivals/README.md`; plumbing: `src/app/variants.js` (`vBoot` runs once as the app opens).
- **The pages from before v0.58 are still in the file**, and so are versions A and C. Nothing in the real app reaches them. A function a piece replaces by name (`gigForm`, `gigRow`, `gigHero`, `batchFill`, `needsYou`, `setupOpen`…) is called by old and new code alike: keep its arguments. Deleting the unused pages is a later job.
- **Only in a locked preview** (all hang off `PREVIEW`): the A · B · C bars (`vBarsOn`), the Dev page (`DV_ON`), Try it as (`SLOT`), the made-up calendar (`mc_*`). The three looks (`src/rivals/_looks/`) have no way in yet outside the Dev page.
- **Picky sat v0.58 out** (his words pointed at the old pages). He's back since v0.59: see below.
- **Drummer Mode is real now** (`rb_modes`, `FEATURES`): bands, expenses, flyers, linked gigs and fun stats are left out, tiers start off. A pick saved before v0.58 was made under "for now both show everything", so `migrate` turns it into Manager Mode once (`settings.modeV`): that phone keeps what it was showing. Picked from v0.58 on (More › What I track, or the new startup) it sticks. Nothing is deleted either way.
- **The importer's details pop-up on the new pages** (`rb_batchDetails`) takes away the questions about things a person doesn't track; each one it hides is marked `data-off`, and `batchSave` leaves what that question would have set alone (each gig keeps its own place, client, band, pay). A new hidden question needs the same mark.
- **The tidy-up** (`fk_pileOf`) starts a line from the newest gig of that name you already filled in (client, who played, pay), as the details step always has. It doesn't link gigs: a weekly gig's next date comes back to the tidy-up, already filled in. `setPaid` never adds an "Imported" payment to a gig that's already paid in full (Got paid on Home, then the tidy-up).
- **An update waits for an Undo too** (`updBusy`: `RB_U`, `RA.settled`). Anything new that only lives until the page is left belongs in `updBusy`.
- **The name on the Home Screen** is "Gig App" in `index.html` and the manifest; `npm run freeze` writes "Gig Preview" into the copy it makes, so a preview's icon is never taken for the real app.
- **Tests.** `tests/touch/main.test.ts` = the app exactly as it ships (`Phone.picks = null`): what's on, what must never show, Home's parts landing on the Frankenstein's pages, the Next gig swipe, an update arriving, light and dark. `rival-f` / `rival-b` = each version's own pages. `KB_WORLD=main` = the keyboard tests as it ships. The older files still run on the pages from before (`Phone.picks = { all: "0" }`): they guard the engines every page shares (swipes, pop-ups, keyboard, keeping what you typed) and Picky until v0.59. `publish.yml` runs all of it in 23 groups.
- **Never run from here against the real thing:** an account, sync, a linked calendar, the AI sorter or AI reading through the new pages. In a preview they're off, and the tests fake the server. Christopher tries the calendar import on his phone.
- Backup: backup/v0.57-before-v0.58. The app as it was: `/preview/v0.57/`.

## v0.59: Picky on the pages that ship (Dec 24, round 32)
- **He only talks in the app exactly as it ships** (`vShipped()`, `variants.js`). In a locked preview's A · B · C picks, on the pages from before v0.58 and for the testers, `vBoot` turns him into nothing (`html.v-notips`). `tipWatch()` runs after `vBoot()` (`start.js`): pieces replace some of the functions it wraps.
- **All his words were rewritten for the new pages** (`src/ui/walks.js`): every `WALKS` entry, `tourFull`, `tourQuick`. New page: `track` (What I track). Part keys (`k`) are the saved ones from v0.56 where the part still exists; new ones: `h-just`, `h-owes`, `h-up`, `h-quiet`, `h-money`, `h-hide`, `c-quiet`, `c-lists`, `mo-track`, `tr-*`, the gig page's `p-*`.
- **He never points at what's switched off.** What I track (`rb_on(key)`, Drummer Mode = `rb_simple()`) decides which parts and steps exist and what the words say, at the moment a walk is built. Ways to do it: build a part only when its thing is on the page (`$("#app …") && {…}`), `wk_only(steps)` / `wk_onPage(at)` for a page's own steps, words as a function (`say: () => …`). The tours go only where the taskbar goes (`tourHas(tab)`, `tourLists()`, `tourMoney()`). The walk tests fail on a word about invoices, expenses, flyers, tiers or splits while that thing is off.
- **Shared builders**, top of `walks.js`: `gotPaid(p, at)` (Got paid → "How did they pay?" → Close: practice, nothing written), `sayIt(p, at)` (the + and "Say it"), `homeNext()`, `contactSteps`, `pplOne`, `cInMore` (opens a client's More about them first), the gig page's `wk_g*` (`wk_gHero` = the card that's showing, never its neighbours), `statusStep`, `ghero`, `editPay`.
- **What he may ask someone to tap:** only things that change nothing or that end in Cancel / Close. Got paid opens a pop-up, so it's a task; Nudge and Say hi write things down at once (`rb_nudge`, `rb_hi`), so he only describes them.
- **Done by hand** (`DOES`): one function can tick off several cards (`rb_paidBy: ["m-owes", "h-just"]`). **The next card never takes its place on the spot** (`TIPHELD`, `tipDid` in `nav.js`): it could land above what a finger is on (the Next gig card mid-swipe; found by `main.test.ts`, and it was the same in v0.56 and v0.57). The pick shows instead, and the next card is there once you come back to the page (`tab()`, or any other page in between). Not now and Dismiss are taps on the card itself, so those still bring the next one straight away.
- **Hooks his steps rely on. Keep them when a page changes:** `.ow` rows with `.ow-go` (Got paid) and `.ow-x` (the swipe's strip), `.rb-how`, Home's `.rb-s[data-s]` sections with `.rb-dots`, `#owes`, `#needs`, `#m_year`, `#m_inv`, `#m_tiles`, `#m_pays`, `#m_tax`, the gig page's `.drow[data-r]`, `.stbar`, `details[data-k]` (their `ontoggle` → `fk_tog` → `tourTick()`), `#c_more`, `.rb-door`, `.rb-pre`, `#tr_*`, `.rb-first1` (the empty app's card).
- **A card under a heading** (`under: "#owes"`) sits between the heading and its list, so `#owes+.card` finds nothing while it's up. `tourStart` takes his cards off the page before it builds the steps. In a test, write `#owes~.card`.
- **Who owes you** (Home and Money, `fk_oweRow` / `rb_oweRow`): the swipe from v0.56 is back on the new rows. Pull a row left, the strip (`OWX`, `.ow-x`) grows over it, past 30% it says so, let go and "How did they pay?" opens: the same thing the Got paid button does (`rb_paid`). The late / to-invoice pop-up says "Got paid · $X" as shipped.
- **The startup** (`fk_setupOpen`) ends with "Want me to show you around?" (`fk_tourAsk`, `FK_T`): the whole tour, the quick look, or neither. Not asked when he's switched off.
- **Options** has his card again, with "You play" (it steers which cards show); **What I track** has his switch (`tr_picky`).
- **Home's small line above the title** (`.nh .kicker`) is 28px tall with or without the pick, so nothing moves when he comes and goes; the pick sits 5px up, clear of the big plus.
- **Switches on Options wrap** (`.seg.wrapok`): in the Road Case look with a wide font, "Show me around · Just the button · Off" ran off the screen. `looks.test.ts` with `WIDE=1` caught it.
- Words with a picture behind them: the listeners are passive now (`DWF`).
- **Tests.** `walks.test.ts`: every step of every page with a finger on two phone sizes, as shipped, in Manager Mode, Drummer Mode and with single things switched off (nine groups); both tours in six kinds of app. `TRY='["tab(\"home\")"]'` = just those pages (group "try"); `SAID=<folder>` writes out what he says next to what he points at: read it after changing his words. `picky.test.ts`: his cards, Show me on every tab, doing it by hand, press and hold. `scroll.test.ts` runs as shipped. `main.test.ts`: he's on every page, his switch, the startup's offer. `old-money.test.ts`: Mark paid on the pages from before. `Phone.shipped()` opens the app as shipped from a file that runs on other pages.
- Backup: backup/v0.58-before-v0.59.

## v0.60: the Save buttons, looks as an option, Picky's tour fixes (Dec 24, round 32)
- **Why Save buttons covered the line above:** `position:sticky; bottom:N` counts from inside the pop-up's own bottom padding, so any N lifts the button N px over its neighbor, even with nothing to scroll (34px on iPhones with a home bar). `.sbtn`, `.sbar` and `.impgo` are `bottom:0`. **Never give a sticky bar in a pop-up a bottom offset.** `tests/touch/crowd.test.ts` opens every pop-up and page (`tests/touch/places.ts`, shared with the keyboard tests) on three phones, home bar included. A new pop-up goes in `places.ts`.
- **Looks** (Standard, Jukebox, Front Office, Road Case) are for everyone: `lookPick()` (`variants.js`) in Options (`#o_looks`) and small on the startup's last screen. A pick reopens the app on the same page or startup step. "How it talks" is under it. A look's `voice` may not rename anything Picky names or a button he quotes.
- **Home's numbers are Money's:** Who owes you is the full total (last night's gig counts, but its row isn't repeated), This month is `rb_monthCard()` from `fk_monthNums`.
- `topTitle("Money")` = the tab's title, or the ↩ pill in its place. Every tab that can be jumped to uses it.
- `rb_moved()` rebuilds the taskbar when `D` is a new object (sync, a backup).
- **Run setup again** with another answer resets the switches (`fk_setBack`: an Undo once nothing's on top).
- **Picky's engine:** he waits until a pop-up has stopped sliding before measuring it, and never asks anything to scroll past its ends (that was the creeping pop-up on "Jump to a date" and Sort & filter). The line passes behind a card's label (`ringTag`). Tapping the pick during a walkthrough never ends it (`tourPick`). A tap on the very thing he's describing is never "Hold on" (`s.went`). `practice: 1` on a step's `pop` = leaving it any way saves nothing. `peek` and `hop` as before.
- **The taskbar** (and his card, and the Select bar) sit on `left`/`right`, not `translateX(-50%)`, on a layer of their own; `body` is `overflow-x:clip`, so it isn't a second scroller; the snake pauses while the page moves. For the shaky taskbar on his iPhone. **Can't be seen from here: he checks it.**
- Never name a class that can meet `in` without setting its width: `.tour-p.in` picked up the text box's `width:100%`.
- Backup: backup/v0.59-before-v0.60.

## v0.61: first taps while the page glides, light by default (Dec 24, round 32)
- **The taskbar** (`tabHit`, `ui/feel.js`) listens to `pointerdown` and `touchstart`, whichever the phone sends first; one touch never counts twice and the late click doesn't draw the page again. `nav.tabs` is `touch-action:none`: a touch there never starts or holds a scroll. The old listener was still in place in v0.60 (not lost in the merge). **The glide itself can't be reproduced here: he checks it on his iPhone.**
- **`FAST`** now has the pick (`.pkbtn`), the switch bars and New gig's tiles. **Rule: a new small button that should take the first tap mid-glide goes in `FAST`.** Whole rows, cards and the gig page's status row stay out on purpose: a tap that only meant to stop the page shouldn't open something or change a gig.
- **Room around small text buttons** (end of `parts.css`): `.back`, `.lnk`, `.svd`, small pencils and ✕ buttons, and the status row listen a few pixels above and below their edge through `::after` (never sideways: it counts as words running out of the button). Nothing visible moves.
- **The "app never came back after reopening" test failures** (seen since v0.60) were the tests: two files shared one temporary locked copy and the first to finish deleted it. Each run has its own now (`locked.ts`).
- **Light is what a phone starts with** (`themePick()` and the script in `index.html`, keep the two the same); Match phone and Dark are picks.
- Picky says "Tap it" about underlined words. Holding still keeps the picture up.
- `.claude/settings.json`: the same plugins as Builds, plus Impeccable (`pbakaus/impeccable`). It looks at each style or HTML edit and once at the end of a turn; its notes are suggestions, his picks win. `/impeccable hooks off` stops that.
- Backup: backup/v0.60-before-v0.61.

## The split (started Dec 22, v0.24; no features or design changes during it)
- Backup: backup/v0.23-before-split.
- Step 1 (v0.24): Vite build + auto-publish. `index.html` is unchanged inside (inline `<style>` and classic `<script>` pass through; `cssMinify:false`; `vite-ignore` on the manifest and touch-icon links so they keep their names). Pages source = GitHub Actions since Dec 22 (the repo root is no longer what's served). `sw.js`, the manifest and icons live in `public/` (copied next to index.html as they are).
- Step 2 (v0.25): styles live in `src/styles/` (`index.css` imports tokens, tiers-shine, base, layout, swipe, parts, sheets, gigs, needs-you, print, in the original order: the order is the cascade, don't reshuffle). `vite-plugin-singlefile` puts them back inside `dist/index.html`, so phones still get one file and `sw.js` is unchanged. Checked by comparing every CSS rule and screenshots against the build before.
- Step 3 (v0.26): the rules with no screen live in `src/logic/*.ts` (TypeScript, moved word for word): `dates`, `state` (D, `setData`, lookups, `vis`/`VG`), `money` (take-home, tips, owed, band splits), `tiers`, `invoices` (gig numbers, terms, due dates, auto-invoice), `links`, `calendar` (.ics, `reconcile`); shapes in `types.ts` (loose for now). `status()`, `invFor()`, `whyText()`, `calPrune()` and everything that draws stayed in `index.html`.
  - How the old script still sees them: `vite.config.js` › `logicAsGlobals` bundles `src/logic/index.ts` into one classic `<script>` in `<head>` (`GigLogic`), then declares every export as a global `const`. `D` is a global getter/setter onto the logic's own copy (`D = x` in the main script calls `setData`), so there is one D. Declaring a moved name again in `index.html` is a SyntaxError (on purpose). Don't export names the browser already owns on `window` (`status`, `name`, `top`…).
  - Tests: `npm test` (vitest, `tests/*.test.ts`, 50 tests, clock frozen at Dec 22 2026 in `tests/fixture.ts`), `npm run check` (tsc). The Publish workflow runs both before building; a failure blocks the release.
  - `tools/compare/`: scripts that run the build from before and the new one side by side (same numbers, same screens, same real-touch swipes). Run them after every step.
- Step 4 (v0.27): `src/data/*.ts` (`storage`: KEY + `store()`; `migrate`: `migrate`, `newVenue`, `newTpl`; `sample`: `sample`, `blank`; `load`: `loadSaved()`, what the app opens with) and `src/sync/sync.js` (API address, `ls`, SYNC, `api`, `schedulePush`, `push`, `pull`, `signOutLocal`). The sync code never touches the screens: the main script hands it `syncHooks({ render, afterPush, signedOut })`. `SYNC` is a global getter/setter like `D`. Account sheets, the calendar link, the AI sorter and backup/CSV are still in `index.html` (they draw).
  - `src/globals.js` is what `vite.config.js` › `partsAsGlobals` bundles (`GigParts`): logic + data + sync.
  - 70 tests now (adds `tests/data.test.ts`: old backups load, opening with nothing / broken / old-name data; `tests/sync.test.ts`: push, pull and both answers to the conflict question, with a fake server).
  - `tools/compare/same-sync.cjs`: two phones per build against a local `wrangler dev` (sign up, sign in, edits both ways, both conflict answers, reload, sign out). The calendar link and AI sorter were not exercised.
- Step 5 (v0.28): the main script is cut into parts. `index.html` is an empty shell.
  - `src/app/`: `base.js` (VERSION, `$`, `esc`), `data.js` (`D = loadSaved()`, `save()`), `start.js` (boot, runs last), `order.json` (the load order).
  - `src/ui/`: `icons`, `parts` (rows, pills, date boxes, form fields, tips, toast), `nav` (tabs, stack, ↩ pill, `render`, `VIEWS`), `feel` (first-tap, keyboard), `sheets`, `swipe` (the engine, date wheel, switch bars).
  - `src/screens/`: `home/home`, `gigs/` (`list`, `gig-page`, `gig-form`, `payouts`, `links`, `templates`, `invoices`, `drive`), `people/` (`people`, `clients`, `venues`, `musicians`, `bands`), `money/money`, `more/` (`more`, `account`, `calendar`, `import`, `batch`, `ai`).
  - These are **script parts, not modules**: no import/export, they share globals, and the HTML they draw calls functions by name (`onclick="save()"`). `vite.config.js` › `mainScript` glues them in `order.json` order into the one classic script the page always had (a part missing from the list fails the build). Every top-level statement moved as it was; order only matters for code that runs at load: touch listeners must stay feel → sheets → swipe, `start.js` last, and a `const` must be loaded before load-time code uses it.
  - A part can graduate to a real, testable module later the way logic/data/sync did (move it under `src/globals.js`); anything called from an `onclick` must stay a global. `impShown` is defined twice in `screens/more/import.js` (the second wins), as it was.
- Step 6 (Dec 22, no app change, still v0.28): gesture tests. `npm run build && npm run test:touch` (`tests/touch/gestures.test.ts`, 22 tests; `tests/touch/phone.ts` = a pretend iPhone: serves `dist/` at `/gig-app/`, Chromium at iPhone 14 / SE / Pro Max size, frozen clock, sample data, real touch events through CDP `Input.dispatchTouchEvent`). Covers the gig card (single, four fast in a row, left-right-left, a touch mid slide-in, out and back, the card following the finger with no redraw, a second finger, touchcancel, vertical scroll, the last gig, a bannered gig), switch bars on Gigs / People / Money, sheets (drag to close, spring back, flick, stacked, nothing scrolls behind), the tab bar on touchstart, and that no screen can be panned sideways (`sideways()`: `canPan` catches unclipped off-screen cards, which `scrollWidth` alone does not). The Publish workflow runs them after the build; a failure blocks the release (one retry on GitHub only).
  - Playwright is pinned to the version this cloud environment ships (1.63.0); bump both together.
  - When a gesture changes on purpose, change its test in the same commit. New gestures get a test before they ship.
- **The split is finished.** Still true: screens are script parts, not modules (see step 5). `tools/compare/` stays for any future no-change refactor.
