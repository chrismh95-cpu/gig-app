// What Picky points out on each page, by how you play (PLAYS in logic/modes.ts: 0 hired gun, 1 solo, 2 band leader, 3 manager).
// from = the first level that sees it, to = the last (none = everyone past it). One at a time, the most advanced first; the ✕
// closes one for good and the next shows on the next visit. Written ahead: no AI. Nobody who hasn't picked a level sees any.
// at = what it explains: Picky sits right under it (no such thing on the page = that tip waits). No at = the top of the page.
// seg = only on that part of People or that side of Money. go = what tapping the tip opens, l = the words for it.
type Guide = { k: string; tab: string; from: number; to?: number; at?: string; seg?: string; l?: string; go?: string; t: string };
export const GUIDE: Guide[] = [
  { k: "g-home-0", tab: "home", from: 0, to: 0, l: "Add a gig", go: "gigForm()", t: "Got the call? Tap the big + and put the gig in before you forget: the date, who's paying and how much. That's the whole job." },
  { k: "g-home-1", tab: "home", from: 1, to: 2, at: "#needs", l: "Open Needs you", go: "needsGo(1)", t: "<b>Needs you</b> is your to-do list. Start at the top and stop when you've had enough. The top is what matters." },
  { k: "g-home-3", tab: "home", from: 3, at: "#needs", l: "Open Needs you", go: "needsGo(1)", t: "Ten minutes a week keeps this running: open <b>Needs you</b> and clear it out, gigs first, loose ends last." },
  { k: "g-gigs-0", tab: "gigs", from: 0, to: 0, at: ".gchips", l: "Open your next gig", go: "guideGig('next')", t: "Your next gig is always on top. Tap it for the time, the place and what you're getting paid." },
  { k: "g-gigs-1", tab: "gigs", from: 1, at: ".gchips", l: "Start selecting", go: "selStart('gigs')", t: "Playing the same gig over and over? <b>Link</b> them, and one change fixes them all. Tap Select, pick them, then Link." },
  { k: "g-gigs-2", tab: "gigs", from: 2, at: ".gchips", l: "Open your next gig", go: "guideGig('next')", t: "Everyone's share fills in from the band's page. Paid someone differently one night? Change it on that gig. The rest stay put." },
  { k: "g-gigs-3", tab: "gigs", from: 3, at: ".gchips", l: "Open Sort &amp; filter", go: "filterForm()", t: "<b>Sort &amp; filter</b> narrows this to one client, venue, band or pay range. Then <b>Select</b> changes the whole batch at once." },
  { k: "g-people-1", tab: "people", from: 1, seg: "clients", at: "#pw .chips", l: "Open a client", go: "guideClient()", t: "On a client's page, add a contact and mark which email invoices go to. Sending one is quick after that." },
  { k: "g-people-2", tab: "people", from: 2, at: "#w-people", l: "Open Bands", go: "ui.people='bands';render()", t: "Under <b>Bands</b>, name a backup for every part. When your drummer cancels, you already know who's next." },
  { k: "g-people-3", tab: "people", from: 3, seg: "clients", at: "#pw .chips", l: "Sort by Earned", go: "ui.clientSort='earned';render()", t: "Sort clients by <b>Earned</b> to see who's worth your time, or by <b>Active</b> to see who's going quiet." },
  { k: "g-money-0", tab: "money", from: 0, to: 0, at: "#owes", l: "Go to unpaid gigs", go: "seeUnpaid()", t: "<b>Who owes you</b> is the part to watch. Open one and you can text them a friendly reminder." },
  { k: "g-money-1", tab: "money", from: 1, at: "#owes", l: "Go to unpaid gigs", go: "seeUnpaid()", t: "<b>Go to unpaid gigs</b> opens them already ticked. Untick what you're still waiting on and mark the rest paid." },
  { k: "g-money-2", tab: "money", from: 2, at: "#w-money", t: "The second bar splits everything below by band, or just your solo gigs. Tap one." },
  { k: "g-money-3", tab: "money", from: 3, at: "#owes", l: "Open an unpaid gig", go: "guideGig('owed')", t: "Client asking for more time? Open the gig and tap <b>+30 days to pay</b>. It only changes that gig." },
  { k: "g-exp-0", tab: "money", from: 0, seg: "exp", at: "#x_where", l: "Set up my car", go: "go('car')", t: "Tell me what you drive once and I'll fill in the gas and miles for every gig that has an address. The miles alone can knock a lot off your taxes." },
  { k: "g-ends-1", tab: "admin", from: 1, t: "Everything waiting on you, in four piles. <b>Gigs</b> to lock in or finish filling in. <b>People</b> who've gone quiet. <b>Money</b> to invoice or chase. <b>Loose ends</b> for the rest, like calendar events to sort. Swipe a row left and it stops asking." },
  { k: "g-mk-3", tab: "marketing", from: 1, at: "#leads", l: "Open a client", go: "guideClient('lead')", t: "Set <b>Found via</b> on each client's page and this shows you what's really bringing in work." },
];
