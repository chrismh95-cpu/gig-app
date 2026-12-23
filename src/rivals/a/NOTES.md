# Rival A, "Tonight": the gig card is the app

Default version in this copy (`VMAIN.code = "a"`). Every area is its own `piece("a", …)`, so any of them can be lifted out alone. They share `1-shared.js` (the question on a card, one-tap answers with Undo, nudges, the month in words); `add` also needs `2-read.js`.

## What's in each area
- **home** ("Tonight up top"): the top of Home is your next gig, big enough to read across a stage: the day, the time, the place, load-in, your take-home, Directions. Under it, the month in one line and one line saying whether it beats last month. Then at most three things that need you: a card with its own answers, or one line with one button. What to show is worked out when the page is drawn, never while a finger is down. An answered card keeps its place until you leave the page.
- **gigs** ("Cards that ask"): the same flat list in date order. A played gig that isn't paid asks "Paid?" (Cash, Venmo, Check, Not yet). An inquiry asks "Is it a yes?". Up to four unpaid gigs from the last 45 days sit above what's coming up, so last night is right there. "Not yet" opens nudge / paid another way / invoice. A swipe left on a card opens a small menu; everything in it is also on the gig's page.
- **gig**: the same dark card on top. Drummer Mode is a short page: card, details, tips, take-home. Manager Mode is today's page with the card on top and the old top card right under it, so nothing is lost.
- **add** ("Say it"): one box, "Blue Heron this Saturday 7 to 10, $250". Free rules read it, tiles show what was understood, a tap fixes one. Only the day is needed. "All the details" opens today's form filled in.
- **setup** ("Three questions"): what do you do, your name (and the band's), where your gigs are now. The first and last move on with one tap. It ends at the calendar, the new gig box, or Home.
- **import** ("One screen"): every kind of imported gig on one screen, matched to a client, with one box for what each paid and the same two paid ticks as today (older than 60 days, and the newer ones). "Some were different" opens today's details for that kind. Step 1 (which events are gigs) is still today's.
- **money** ("Beat last month?"): this month against last, then who owes you with Nudge on each. The rest is today's page.
- **people** ("Been a while"): clients who've gone quiet on top, with Say hi. Without invoices a client's page drops its invoice rows.
- **needs** ("Only what you want"): today's page without what's turned off. With invoices off, money is one kind of row: who hasn't paid.
- **more** ("On or off"): Options opens with Drummer / Manager Mode and one list of switches. Everything turned off, skipped or dismissed comes back from there.
- **nav**: untouched. The five tabs already fit; the idea lives on the cards.
- Venue, musician and band pages, Expenses, invoices, month page, Follow-up, Flyers, Coach, Profile, Settings: today's. "Tonight" has nothing to add there.

## Decisions of Christopher's this changes on purpose
- **New gig needs only the day** (v0.38 needed a name, client, date, start, pay). What's left blank is marked skipped, so Needs you doesn't nag about it. "All the details" still has the needed fields.
- **Home's Next gig card doesn't swipe** to the ones around it (v0.48). The gig's own page still does.
- **Home's tiles, Money and Coming up list are gone** from Home (one line each instead).
- **The Gigs tab starts with played, unpaid gigs** (last 45 days, 4 at most), not only what's coming up (v0.35). Still one list in date order. "Coming up" marks the line.
- **Setup is three questions**, not one for bands, clients and venues each (v0.39). "Run setup again" gives the short one too. Several clients at once is still in People, +.
- **Setup's first answer picks Drummer or Manager Mode**; there's no separate question about it.
- **Drummer Mode really hides things** now: invoices, expenses, tiers, follow-up, gig numbers. Nothing is deleted; switching back shows it all.
- **The gig number is off the cards in the lists**; it's on the gig's page in Manager Mode.
- **Imported gigs:** a repeated name with no match becomes a client by that name unless you pick another.

## Data added (all optional, old backups load)
`gig.quick` (added or tidied the short way: don't ask for blanks), `gig.nudged` (date), `settings.off` keys tips, expenses, invoices, marketing, fill, ask_show, ask_link, ask_contact. `client.reached` is reused. Paid in cash = a normal payment with method "Cash", status "paid".

## Today's files changed
- `src/ui/swipe.js`: a third kind of swipe, "card" (Gigs list only). Three guarded spots: `swCan` (left only), `touchmove` (stops at 120px), `swEnd` (springs back, then opens `ra_cardMenu`). Lifting the gigs piece out without `src/rivals/a/gigs.js` means no `data-sw="card"` is drawn, so the lines do nothing.
- `tests/touch/keyboard.test.ts`: my new typing places in `PLACES`.

## Tips and tour steps that no longer match
- `src/data/guide.ts`: `g-home-next` (points at `.nclip`, and says to swipe) and `g-home-0` (wants the full form). `g-gigs-0` ("your next gig is always on top"), `g-money-0/1/3` (Who owes you looks different, now with Nudge; "+30 days" is on the Manager page only), `g-people-1`, `g-money-inv`, `v-gig-exp`, `v-client-mail`, `v-client-camp` in Drummer Mode (what they point at is hidden there), `g-opt-1` (the amounts moved to "Where gold starts", `#o_cuts`), `g-exp-0` in Drummer Mode.
- `src/ui/tour.js`: "the next one on top" on the Gigs tab, `.ghero` and `[data-r=client]` on a gig in Drummer Mode, "This is Home", the More step about Needs you (still there), and the startup's last question that offered the tour (gone).
- Older tests in `tests/touch/gestures.test.ts` that describe today's Home, setup, new gig form, importer details and gig page fail in this copy, as expected.

## Rough
- Nothing here has been on a real iPhone. The swipe menu and the switch from setup into the calendar deserve a try there first.
- Manager's gig page repeats itself: the card asks "Paid?", and today's five payment buttons are still under Getting paid.
- The box reads English dates and times only, one gig at a time. A venue named like a month ("May Hall") could be read wrong; the tiles show it before you save.
- "The ones older than 60 days are paid" is ticked to start with, as it is today.
- Drummer Mode still shows Referrals and follow-up details at the bottom of a client's page, and "Invoices as" on a band's page.
- Step 1 of the importer still has a lot on it.

## With two more hours
1. One "Getting paid" on Manager's gig page: the card's question, and the rest behind Not yet.
2. A simpler step 1 for the importer: one line per kind, Gig or Not a gig.
3. Say several gigs at once in the add box, one per line.
4. Rewrite the tips and the tour for this layout.
5. The next few gigs peeking in at the edge of Home's top.
