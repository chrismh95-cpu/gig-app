# Version C: one thing at a time

You never look at a list of problems. Anything that needs you comes up as one card with one question, three or four big answers and a way out. Answer it and the next one is there. Everything else in the app stays quiet.

## The queue (`1-queue.js`, shared by every area)
- A full-screen layer (`#wiz`, so nothing scrolls behind it and the keyboard rules already apply). No swipes: only buttons.
- A card is plain data: `{ k, area, pri, name, line, amt, q, sub, body, mid, opts, quiet }`. `rc_cards(scope)` builds them fresh from the gigs each time, so an answered thing can't come back by mistake.
- The top says how much is left ("12 of 40 sorted, about a minute left"). Back undoes the last answer completely. Later leaves from anywhere.
- A new card ignores taps for a quarter second, so a double tap can't answer two.

## What each area does
| Area | What's different | Why |
|---|---|---|
| Needs you | The same door as Home, then the same things by kind, then what you put off or set aside | A list of 14 rows is what people were avoiding |
| Calendar clean-up | Who played and paid or not are asked once for the whole pile; then client and pay once per gig name; one-offs all together at the end. "Some were different" ticks the odd ones | 35 gigs take about 12 taps |
| Setup | Four cards, each can be skipped: how you play, first name, where your gigs are now, your next gig (or bring in the calendar). "Just looking around" loads the made-up gigs | In the app with a real gig after four answers |
| Home | Next gig (where, when, pay), one door ("3 things need you, under a minute"), the month in a sentence, how many more gigs this month | It answers the four things you open the app for |
| Adding a gig | One card: where, day, times, pay. Only the place (or who asked) and the day are needed. "More to fill in" opens today's long form | What a text message tells you is all it asks |
| Money | This month against last month on top. Tap who owes you: text them, email them, it's paid, ask again in a week. Marking a gig paid asks how (cash first) | Nudging someone is two taps |
| People | Whoever has gone quiet sits on top of the clients. In Drummer Mode it's only clients | That's where you look for someone to call |
| More and Options | Options starts with "Turned off" and "Don't need it? Turn it off": parts of the app, questions, single gigs, clients left alone. All back in one tap. Follow-up opens each client as a card | One home for everything that's off |
| Getting around | Left as today's | Five tabs on the taskbar already work, and nothing here needs another place |
| Gigs list | Left as today's | It's already the plain list this version sends you to |
| Gig page | Left as today's. What's turned off, and in Drummer Mode the linking, the splits, who's playing and the fun stats, are taken off it after it's drawn | Tapping a row to change it is already one thing at a time |

## Drummer Mode
Picked by "In other people's bands" in setup, or in Options. It drops: Expenses, invoices, the band switch, tiers, follow-ups, flyers, venues / musicians / bands lists, splits. The queue only asks about when, where, pay and paid. Everything stays saved; Manager Mode shows all of it again (tested).

## His decisions changed on purpose
- Needs you is no longer rows in four areas, and there is no swipe to stop asking. "Doesn't matter" on the card replaces it.
- Home shows no top 3 needs and no "Coming up" list of five; one row goes to Gigs.
- Startup: no bands, clients, venues, no tour question, no Drummer / Manager question (how you play decides it). The queue asks later.
- Picky starts as just the pick at the top of the page, not his cards. Options turns him back on.
- New gig: name, client, pay and take-home are not needed fields. A blank pay is asked about later; 0 is a free gig.
- Next gig card: no gig number, no tier pick, no expenses; load-in is a line instead of a tile.
- "Mark as paid" asks how they paid; it used to save the method as Other.
- More: no Marketing frame, Coach is last.
- The importer's one-page details sheet is replaced. Gone with it: crossing out single dates of a set, renaming a set, linking the set, picking a room. All of them are still on the gig pages.

## Data added (all optional, old backups load)
- `D.wait` = `{ "pay:<gig id>": "2026-12-25" }`: asked again on that day.
- `gig.got` = `{ who, paid }`: already asked; `gig.odd` = `{ client, who, pay }`: asked on its own. Both go once the gig is sorted. `gig.nudged`: day of the last reminder. `gig.said`: which "Doesn't matter" came from you (older blanks aren't listed in Options).
- `gig.skip` also takes `paid`, `who`, `when`.
- `D.settings.off`: `expenses, invoices, flyers, followups, tips, askPaid, askPay, askClient, askWho`.
- `D.setup.at` is a number here (the question you're on).
- A never-remind campaign named "Leave Them Alone" is made the first time you pick "Stop reminding me".

## Picky's words that no longer match (`src/data/guide.ts`, `src/ui/tour.js`), not changed here
- `g-home-1` ("your to-do list, start at the top"), `g-home-0` ("who's paying"), `g-ends-1` (four piles, swipe a row left: never shows, its anchor `.ntiles` is gone), `g-ends-2`, `g-more-1` ("Options is how the app looks"), `g-money-1` (only true when two or more gigs are unpaid).
- Tours: the money step points at `#w-side` and the people step at `#w-people`. Neither exists in Drummer Mode; the money one is also gone with Expenses turned off.

## Rough
- Checked in the pretend phone only, never on a real iPhone. Worth a look there: date and time boxes on the new gig card, and the keyboard over the pay box.
- The calendar event cards (gig or not) are tested with pretend events, never with a linked calendar.
- Seconds left are a guess per card, not measured.
- A band gig added on the card uses the band's saved split; an unusual split is set on the gig page.
- Today's touch tests that check the old Home, startup, importer sheet, New gig form and Needs you list fail on this version, because those screens are replaced. `tests/touch/rival-c.test.ts` covers the new ones.

## With two more hours
1. The gig page as this version would do it: when, where, pay, paid on one card, the rest behind "More".
2. Paste a text message on the new gig card and have the free rules fill in the day, time and pay.
3. Put cancelling single dates and linking a set back into the clean-up, behind "It's complicated".
4. Learn how long a card really takes and show that.
