// What Picky points out. Two kinds, all written ahead (no AI):
// 1) The tour: `tab` set, no `more`. A few essentials per tab, 5 at most, the most important first. One card at a time, right
//    under the thing it explains: Open it, Skip for now (back next time the app opens) or Dismiss (gone for good).
// 2) `more: 1`: extra tips behind the pick at the top of every screen, along with that page's tour ones. `view` = a page inside a tab.
// from / to = who gets it on the tour (PLAYS in logic/modes.ts: 0 hired gun, 1 solo, 2 band leader, 3 manager). The pick shows them all.
// at = what it explains (not on the page = the tip waits). seg = only on that part of People or that side of Money.
// does = what counts as having done it on your own (functions, by name): the tip then goes away by itself, as it does from its button.
// Upkeep: when a page changes, read its tips here in the same pass. Wrong words, a moved `at`, a new thing worth pointing out.
// go = opens the exact thing it talks about, l = the button's words. A tip that says "tap this" opens this, not the page it's on.
type Guide = { k: string; tab?: string; view?: string; from?: number; to?: number; more?: 1; at?: string; seg?: string; l?: string; go?: string; does?: string; t: string };
export const GUIDE: Guide[] = [
  { k: "g-home-0", does: "gigForm", tab: "home", to: 0, at: "[data-guide]", l: "Add a gig", go: "gigForm()", t: "Got the call? Tap the big + and put the gig in before you forget: the date, who's paying and how much. That's the whole job." },
  { k: "g-home-1", does: "needsGo", tab: "home", from: 1, at: "#needs", l: "Open Needs you", go: "needsGo(1)", t: "<b>Needs you</b> is your to-do list. Start at the top and stop when you've had enough. The top is what matters." },
  { k: "g-home-next", tab: "home", at: ".nclip", l: "Open your next gig", go: "guideGig('next')", t: "Your next gig is always right here. Swipe the card sideways for the ones before and after it." },
  { k: "g-home-find", does: "searchSheet", tab: "home", from: 1, at: "[data-guide]", l: "Open Search", go: "searchSheet()", t: "Can't remember which bar it was? <b>Search</b> finds gigs and people. Part of a name is enough, and I forgive spelling." },

  { k: "g-gigs-0", tab: "gigs", at: ".gchips", l: "Open your next gig", go: "guideGig('next')", t: "Your next gig is always on top. Everything on its page changes with a tap: the time, the place, the pay." },
  { k: "g-gigs-st", does: "setStatus", tab: "gigs", at: ".gchips", l: "Open its status", go: "guideGig('status')", t: "Inquiry, booked, invoiced, paid. Tap where a gig is at, and the reminders and the money keep up on their own." },
  { k: "g-gigs-2", does: "payoutForm", tab: "gigs", from: 2, at: ".gchips", l: "Open in your next gig", go: "guideGig('split')", t: "Everyone's share fills in from the band's page. Paid someone differently one night? Change it on that gig. The rest stay put." },
  { k: "g-gigs-1", does: "selLink", tab: "gigs", from: 1, at: ".gchips", l: "Start selecting", go: "selStart('gigs')", t: "Playing the same gig over and over? <b>Link</b> them, and one change fixes them all. Tap Select, pick them, then Link." },
  { k: "g-gigs-3", does: "filterForm", tab: "gigs", more: 1, l: "Open Sort &amp; filter", go: "filterForm()", t: "<b>Sort &amp; filter</b> narrows this to one client, venue, band or pay range. Then <b>Select</b> changes the whole batch at once." },
  { k: "g-gigs-cal", does: "calJump", tab: "gigs", more: 1, l: "Open the calendar", go: "calJump()", t: "\"Are you free on the 14th?\" The little calendar up top shows which days are taken." },

  { k: "g-people-1", does: "mailSave", tab: "people", seg: "clients", at: "#pw .chips", l: "Pick who gets invoices", go: "guideClient('mail')", t: "Tick which email a client's invoices go to. After that, sending one takes two taps." },
  { k: "g-people-2", does: "saveBackup", tab: "people", from: 2, at: "#w-people", l: "Add a backup", go: "guideBand('backup')", t: "Name a backup for every part in your band. When your drummer cancels, you already know who's next." },
  { k: "g-people-3", tab: "people", from: 1, seg: "clients", at: "#pw .chips", l: "Sort by Earned", go: "ui.clientSort='earned';render()", t: "Sort clients by <b>Earned</b> to see who's worth your time, or by <b>Active</b> to see who's going quiet." },
  { k: "g-people-v", tab: "people", more: 1, l: "Open a venue", go: "guideVenue()", t: "Write down where to load in and who has the stage key on the venue's page. Future you says thanks." },

  { k: "g-money-0", does: "seeUnpaid", tab: "money", to: 0, at: "#owes", l: "Go to unpaid gigs", go: "seeUnpaid()", t: "<b>Who owes you</b> is the part to watch. Open one and you can text them a friendly reminder." },
  { k: "g-money-1", does: "seeUnpaid", tab: "money", from: 1, at: "#owes", l: "Go to unpaid gigs", go: "seeUnpaid()", t: "<b>Go to unpaid gigs</b> opens them already ticked. Untick what you're still waiting on and mark the rest paid." },
  { k: "g-money-3", does: "payExtend", tab: "money", from: 2, at: "#owes", l: "Open it on an unpaid gig", go: "guideGig('owed')", t: "Client asking for more time? Tap <b>+30 days to pay</b> on the gig. It only changes that gig." },
  { k: "g-exp-0", does: "carSave", tab: "money", seg: "exp", at: "#x_where", l: "Set up my car", go: "go('car')", t: "Tell me what you drive once and I'll fill in the gas and miles for every gig that has an address. The miles alone can knock a lot off your taxes." },
  { k: "g-money-2", tab: "money", more: 1, seg: "in", at: "#w-money", l: "Show me", go: "spot('#w-money')", t: "The second bar splits everything below by band, or just your solo gigs. Tap one." },
  { k: "g-money-inv", does: "invSetSave", tab: "money", more: 1, seg: "in", l: "Open invoice settings", go: "openMoney('invset','')", t: "Have an LLC? Your invoices can carry a different name than you do." },

  { k: "g-money-bars", tab: "money", more: 1, seg: "in", at: "#m_year", l: "Show me", go: "spot('.bars')", t: "Tap a bar to see that month. Tap it again to go through the whole month, gig by gig." },

  { k: "g-ends-1", tab: "admin", at: ".ntiles", t: "Everything waiting on you, in four piles: <b>Gigs</b>, <b>People</b>, <b>Money</b> and <b>Loose ends</b>. Swipe a row left and it stops asking." },
  { k: "g-ends-2", tab: "admin", more: 1, t: "Rows go away by themselves once the thing is done. The number up in More is the same count." },

  { k: "g-mk-best", tab: "marketing", at: "#mk_best", l: "Show me", go: "spot('#mk_best')", t: "These are the ones who paid you the big bucks this past year. Don't let them slip through the cracks. A campaign makes sure I nag you." },
  { k: "g-mk-camp", does: "campSave", tab: "marketing", at: "#mk_camps", l: "Make a campaign", go: "campForm()", t: "A campaign is my nagging schedule. <b>Steady clients</b> is the default and covers everybody. Put a client in a campaign of their own and that one wins. So the patio can sleep all winter while I chase the hotel." },
  { k: "g-mk-3", does: "leadSave", tab: "marketing", at: "#leads", l: "Add a lead source", go: "leadSheet()", t: "Where does the work come from? A website, a fair, a client who talks you up. Tick who came from where and this shows what's paying off." },

  { k: "g-fly-1", tab: "flyers", at: "#fl_need", t: "Pick a gig and the flyer's half done: the name, the place and the time are already on it. Change the words, pick a look, send it out." },
  { k: "g-fly-2", tab: "flyers", more: 1, l: "Make one with all your dates", go: "flyNew('dates')", t: "One flyer can carry all your next dates. Good for the first of the month." },

  { k: "g-prof-1", does: "saveProfile", tab: "profile", at: "#p_usual", l: "Show me", go: "spot('#p_usual')", t: "Fill in <b>Your usuals</b> once and I'll use them everywhere. A client, a gig or an invoice can still have its own." },
  { k: "g-prof-2", tab: "profile", more: 1, l: "Go to your address", go: "spot('#s_home')", t: "Your home address gives you drive times, miles and gas. It isn't on your invoices." },
  { k: "g-set-1", does: "addCal", tab: "settings", at: "#s_cal", l: "Show me", go: "spot('#s_cal')", t: "Link the calendar you already use and I'll help you sort the gigs from the dentist." },
  { k: "g-set-2", does: "exportBackup", tab: "settings", more: 1, l: "Save a backup", go: "exportBackup()", t: "A backup is one file with everything in it. Good before you try anything drastic." },
  { k: "g-opt-1", tab: "options", more: 1, l: "Show me", go: "spot('#o_tiers')", t: "Bronze, silver and gold go by your take-home. If $250 is a great night where you are, move the lines." },
  { k: "g-more-1", tab: "more", more: 1, l: "Open Options", go: "markOrigin();tab2('options')", t: "<b>Flyers</b> gets people to the gig. <b>Follow-up</b> gets you the next one. <b>Profile</b> is you. <b>Options</b> is how the app looks. <b>Settings</b> is your account and your data." },
  { k: "g-coach-1", tab: "coach", more: 1, t: "One thing at a time. Tick what you've done and come back for the next one after a gig." },

  { k: "v-gig-split", view: "gig", more: 1, l: "Open the pay split", go: "payoutForm(nav.stack.at(-1).id)", t: "Paid someone differently tonight? Change it here and it stays on this gig." },
  { k: "v-gig-exp", view: "gig", more: 1, l: "Open its expenses", go: "openMoney('gigexp',nav.stack.at(-1).id)", t: "Parking, gas, that sad gas station sandwich. It all counts against the night." },
  { k: "v-gig-swipe", view: "gig", more: 1, t: "Swipe the card sideways to go through your gigs without going back to the list." },
  { k: "v-client-mail", view: "client", more: 1, at: "#c_mail", l: "Pick the emails", go: "mailSheet(nav.stack.at(-1).id)", t: "Invoices can go to the bookkeeper while everything else goes to your friend at the bar." },
  { k: "v-client-camp", view: "client", more: 1, l: "Pick a campaign", go: "campPick(nav.stack.at(-1).id)", t: "Seasonal, or just high maintenance? Put them on their own reminder schedule." },
  { k: "v-client-ref", view: "client", more: 1, l: "Add who they sent", go: "leadSheet(null,'c:'+nav.stack.at(-1).id)", t: "Did they send someone your way? Write it down. Those are the clients you buy a drink." },
  { k: "v-venue-addr", view: "venue", more: 1, l: "Open the address", go: "venueEdit(nav.stack.at(-1).id,'address')", t: "With an address here, every gig at this place gets directions, a drive time and miles." },
  { k: "v-band-rule", view: "band", more: 1, l: "Add a backup", go: "backupForm(nav.stack.at(-1).id)", t: "List backups in the order you'd call them. You'll be glad you did it on a calm day." },
  { k: "v-exp-trip", view: "gigexp", more: 1, t: "Miles come from the map. Took the long way for tacos? Type your own number." },
  { k: "v-car-tax", view: "car", more: 1, l: "Go to the mileage box", go: "spot('#v_mpg')", t: "Even with no gas price, the miles are what count at tax time. Get those right first." },
  { k: "v-inv-cog", view: "invoices", more: 1, l: "Open the cog", go: "go('invset')", t: "The cog up top changes the name, email and note on every invoice at once." },

  { k: "z-tap", tab: "*", more: 1, t: "Almost everything changes with a tap. If you can read it, try tapping it." },
  { k: "z-back", tab: "*", more: 1, t: "The ↩ button up top takes you back to where you were, even from another tab." },
];
