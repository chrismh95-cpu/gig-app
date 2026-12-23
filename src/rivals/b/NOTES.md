# Rival B: "Your call"

You say what you track, and the whole app obeys. Nothing you turn off is ever deleted. One switchboard (`rb_on(k)`, 01-track.js) decides for every page.

## What each area does now, and why
- **nav:** the taskbar only has tabs you use. No pay and no expenses = no Money tab. Nothing kept about people = no People tab. It's rebuilt only as the app opens or as you leave What I track, never while you look at it.
- **more:** the first thing in More is **What I track**: Drummer Mode and Manager Mode on top, then a switch for each of 16 things. Whatever is off is listed first, so it comes back in one tap. "Hidden for now" (Not now) and "Not asking about" (gigs you said have no client, pay or venue; rows you said were dealt with) are there too. Options keeps how the app looks, with a door to this page. Profile, search, Sort & filter, the Select bar and the Pay pop-up leave out what's off too (hidden, never blanked by a Save). Coach, Flyers and Follow-up pages say "is off" with Turn back on, if you reach them while off.
- **home:** tonight's card now has the place and address on it. Then: last night's gig with Got paid, who owes you, coming up, Needs you, been a while, this month against last. A part with nothing in it isn't drawn. The order follows what you tap (from 3 taps, counted on this phone only) and is settled when Home opens.
- **gigs:** today's list. Rows leave out numbers, pay, bands and tiers you don't track.
- **gig:** today's page minus what you don't track, with dots on each part. Got paid (or the Paid status) asks "How did they pay?": Cash, Venmo, Check, Zelle, Other. Always an Undo.
- **add:** a name and a day are enough. The place and the client are typed (yours come up as you type; a new name is added). The full form is one tap away for repeats, linked gigs and the rest.
- **needs:** only asks about what you track. A calendar pile is one row. Its page has "What should each one say?" with Client, Pay, Who played, Venue to untick, and "They're fine as they are". In the details pop-up each question has its own dots, and turning one off carries on where you were, with your typing kept. The questions come first and the dates after.
- **people:** only the lists you keep; "Been a while" with Say hi on top of Clients. With one list, the page is simply called that.
- **money:** this month against last first, then who owes you with Nudge and Got paid, then the rest of today's page.
- **setup:** three questions: your name, what to keep track of (Just my gigs and my pay / Everything / Let me pick), where your gigs are now.
- **The dots, and pulling a row left:** a small menu with "Not now" (back in a week) and "I don't track …". Never instant, always an Undo that also says where the thing went.
- **import: left as today's.** Picking gig or not a gig doesn't depend on what you track; the step after it (the details) does, and that one is changed, under "needs".

## Christopher's decisions changed on purpose
- A hand-added gig needs a name and a day. Today: name, client, date, start, gig pay (and take-home with a band). Why: a text from a friend rarely has all five.
- Client and venue are typed on the new gig, not picked from a list.
- Drummer Mode really leaves things out now (it was only a plan). Off in it: invoices, paying the band, expenses, venue pages, bands, follow-ups, flyers, linked gigs, tiers, fun stats. A single switch still wins over the mode. Picking a mode sets every switch again (with Undo).
- Setup no longer asks how you play, bands, clients, venues or Picky. Nothing is lost: they're in Profile/Options, People and What I track.
- Paid asks how. Today it writes "Other".
- Home's order, and "Go to unpaid" is now "Mark a few paid at once".
- Needs you: the four tiles at its top are gone. Only one "Link these gigs?" suggestion shows at a time.
- Gig numbers (they're invoice numbers) are hidden when invoices are off. The ↩ pill still says "Gig #12".

## Saved data added (all optional; old backups load)
- `D.settings.off` {thing: true}: turned off. `D.settings.on` {thing: true}: turned on by hand although Drummer Mode leaves it out.
- `D.settings.notNow` {id: the day it's back}, `D.settings.notNowNames` {id: words for the list}.
- `gig.nudged`: the day you last nudged about it. Cleared when it's paid.
- `D.setup.rbt`, `D.setup.rbOff`: only while setup is open.
- On this phone only: `gig-app-rb-uses` (which part of Home you tap), through lsGet / lsSet.
- Already there and still used: `tiersOff`, `coachOff`, `pickyOff`, `level`, `client.reached`, `gig.skip`, `D.dismissed`.

## Shared files changed
- `src/app/variants.js`: `trackSet` and `shows` also know `D.settings.on`.
- `src/ui/swipe.js`: one more kind of swipe, "menu": a row that follows the finger left, always springs back, and past 56px says so (`swmenu`). Used on Needs you rows on Home and the Needs you page, never on Money or People, which already swipe.

## Picky's tips and tour steps that no longer match
- `src/data/guide.ts`: `g-home-0` (says who's paying and how much are needed), `g-gigs-st` and `g-money-0`/`g-money-1` (the button is "Mark a few paid at once", and Nudge is right on the row), `g-ends-1` (points at the four tiles, which are gone: it never shows; pulling a row now opens a menu), `g-more-1` (should name What I track), `g-gigs-1`/`g-gigs-2`, `g-people-1`/`g-people-2`, `g-exp-0`, `v-gig-split`, `v-gig-exp`, `v-client-*`, `v-venue-*`, `v-band-rule` (fine with everything on; should stay quiet when their thing is off).
- `src/ui/tour.js`: the People step (`#w-people`) and the Money step (`#w-side`) point at bars that aren't there in Drummer Mode. "The taskbar stays put wherever you go" needs a word about What I track. More's step should show What I track. The tour offer at the end of setup is gone (still in Options).

## Rough
- With pay off, `D.settings` switches hide it on every page listed above; the calendar feed, backups and the CSV still carry everything, on purpose.
- Flipping a switch doesn't animate the page behind it; pages simply differ next time you open them.
- On the gig page and the client, venue and band pages, parts are taken out of today's page after it's drawn, by their heading. If a heading is renamed, that part needs its new name here.
- Home's Picky button and the big + sit close together, as in today's app (only when Picky is set to "just the button").
- Not checked on a real iPhone: the row pull, and how the Undo bar sits over the taskbar.
- Many of today's gesture tests are about the old Home, New gig form and setup, so they fail against this version. Their swipes, pop-up and page-width tests pass.

## With two more hours
1. Picky's tips and the tours follow the switches.
2. "You haven't used Flyers in two months. Hide it?" once, in What I track, never as a pop-up.
3. Selecting several gigs and saying "these have no client" in one go.
4. The big form (repeats, linked gigs) and the venue and musician pages trimmed piece by piece, like the gig page.
