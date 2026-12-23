// What Picky points out on each page, by how you play (PLAYS in logic/modes.ts: 0 hired gun, 1 solo, 2 band leader, 3 manager).
// from = the first level that sees it, to = the last (none = everyone past it). One at a time, the most advanced first; the ✕
// closes one for good and the next shows on the next visit. Written ahead: no AI. Nobody who hasn't picked a level sees any.
export const GUIDE: { k: string; tab: string; from: number; to?: number; t: string }[] = [
  { k: "g-home-0", tab: "home", from: 0, to: 0, t: "Got the call? Tap the big + and put the gig in before you forget: the date, who's paying and how much. That's the whole job." },
  { k: "g-home-1", tab: "home", from: 1, to: 2, t: "<b>Needs you</b> is your to-do list. Start at the top and stop when you've had enough. The top is what matters." },
  { k: "g-home-3", tab: "home", from: 3, t: "Ten minutes a week keeps this running: clear <b>Needs you</b>, then empty <b>Loose Ends</b> under More." },
  { k: "g-gigs-0", tab: "gigs", from: 0, to: 0, t: "Your next gig is always on top. Tap it for the time, the place and what you're getting paid." },
  { k: "g-gigs-1", tab: "gigs", from: 1, t: "Playing the same gig over and over? <b>Link</b> them, and one change fixes them all. Tap Select, pick them, then Link." },
  { k: "g-gigs-2", tab: "gigs", from: 2, t: "Everyone's share fills in from the band's page. Paid someone differently one night? Change it on that gig. The rest stay put." },
  { k: "g-gigs-3", tab: "gigs", from: 3, t: "<b>Sort &amp; filter</b> narrows this to one client, venue, band or pay range. Then <b>Select</b> changes the whole batch at once." },
  { k: "g-people-1", tab: "people", from: 1, t: "On a client's page, add a contact and mark which email invoices go to. Sending one is quick after that." },
  { k: "g-people-2", tab: "people", from: 2, t: "Under <b>Bands</b>, name a backup for every part. When your drummer cancels, you already know who's next." },
  { k: "g-people-3", tab: "people", from: 3, t: "Sort clients by <b>Earned</b> to see who's worth your time, or by <b>Active</b> to see who's going quiet." },
  { k: "g-money-0", tab: "money", from: 0, to: 0, t: "<b>Who owes you</b> is the part to watch. Open one and you can text them a friendly reminder." },
  { k: "g-money-1", tab: "money", from: 1, t: "<b>Go to unpaid gigs</b> opens them already ticked. Untick what you're still waiting on and mark the rest paid." },
  { k: "g-money-2", tab: "money", from: 2, t: "The bar up top splits all of this by band, or just your solo gigs." },
  { k: "g-money-3", tab: "money", from: 3, t: "Client asking for more time? Open the gig and tap <b>+30 days to pay</b>. It only changes that gig." },
  { k: "g-ends-1", tab: "admin", from: 1, t: "Swipe a row left to dismiss it or to stop being asked. Not everything needs an answer." },
  { k: "g-mk-3", tab: "marketing", from: 1, t: "Set <b>Found via</b> on each client's page and this shows you what's really bringing in work." },
];
