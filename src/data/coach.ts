// Everything Coach says: topics, modules, checklists. DRAFT WORDS: placeholder copy to get the layout right; Christopher's
// own advice replaces it. Nothing in here is code, so a module can be edited or added without touching the screens.
//
// A module: { id, cat (a topic below), sub? (Instruments / Live sound), lvl ("new" | "pro" | "vet"), t (title), goal (how you
// know you're done), min (minutes to read and start), sys? (the quiz's "I have a system for…" answer that covers it),
// kinds? (gig kinds it's about), take? (Christopher's story; shows a placeholder until written), items }.
// An item: { id, t (what to do), how? (one line of help), auto? (ticks itself from your gigs, see logic/coach.ts),
// tool? ("say:text" …, "songs", "pack", "rate": a small tool that opens right there) }. Ids are saved: never reuse or rename.
export const CLEVEL = { new: "New to the Scene", pro: "Bona Fide Player", vet: "Seasoned Vet" };
export const CTOPICS = [
  { id: "booking", t: "Booking", s: "Finding gigs and asking for them" },
  { id: "clients", t: "Client relationships", s: "Getting asked back" },
  { id: "perform", t: "Performing", s: "Crowd work, pacing, nerves" },
  { id: "arsenal", t: "Your arsenal", s: "Songs you know, set lists" },
  { id: "gear", t: "Equipment", s: "Instruments and live sound" },
  { id: "brand", t: "Branding & marketing", s: "Being found and remembered" },
  { id: "pro", t: "Professionalism", s: "Rates, paperwork, showing up right" },
  { id: "lead", t: "Leading a band", s: "People, parts and pay" },
];
// The path: three steps in order, then pick any direction.
export const CSTEPS = [
  { id: "s1", t: "Get gig ready", goal: "You can play 45 minutes without stopping, and you own or can borrow everything it takes.", mods: ["set", "bag", "pa1", "demo"] },
  { id: "s2", t: "Book your first gig", goal: "A date is on your calendar and both sides agree on the time and the pay.", mods: ["hit", "ask", "lock"] },
  { id: "s3", t: "Play your first gig", goal: "You played it, you got paid, and they know you want to come back.", mods: ["before", "night", "after"] },
];
export const CTRACKS = [
  { id: "t1", t: "Get more gigs", goal: "New dates come in every month without starting from zero.", mods: ["follow", "again", "peers", "upmarket"] },
  { id: "t2", t: "Make your gigs work for you", goal: "Every gig brings in the next one.", mods: ["stage", "onepage", "film"] },
  { id: "t3", t: "Practice your craft", goal: "The room is better when you're in it.", mods: ["room", "five", "deadair", "ring"] },
  { id: "t4", t: "Run it like a business", goal: "You know your number, your paperwork is boring, and nothing falls through.", mods: ["rate", "paper", "checkin", "spare"] },
  { id: "t5", t: "Lead a band", goal: "Good players say yes when you call.", mods: ["leadband", "bench"] },
];
export const CMODS: any[] = [
  { id: "set", cat: "arsenal", lvl: "new", t: "Build a set you can play tonight", goal: "Enough finished songs for 45 minutes, in an order that works.", min: 10, sys: "setlist", items: [
    { id: "set1", t: "Write down every song you could play start to finish today", how: "Not the ones you half know. Finished only." },
    { id: "set2", t: "Work out how many you need", how: "It depends on the length of the gig.", tool: "songs" },
    { id: "set3", t: "Put your best song first and your second best last", how: "People remember the start and the end." },
    { id: "set4", t: "Play the whole set standing up, no stopping", how: "Mistakes included. Time it with your phone." },
    { id: "set5", t: "Keep three extras ready", how: "One slow, one fast, one everybody knows." } ] },
  { id: "bag", cat: "gear", sub: "Instruments", lvl: "new", t: "Pack your gig bag", goal: "One bag, always packed, with a spare of everything that breaks.", min: 5, sys: "packing", items: [
    { id: "bag1", t: "Make your packing list", how: "Tick it on the way out, and again on the way home.", tool: "pack" },
    { id: "bag2", t: "Buy spares of what fails: strings, cables, batteries, picks" },
    { id: "bag3", t: "Get a tuner you can see in the dark" },
    { id: "bag4", t: "Put your name on everything", how: "Black cables all look alike at midnight." } ] },
  { id: "pa1", cat: "gear", sub: "Live sound", lvl: "new", t: "Plug in and sound decent", goal: "You can set up a small PA by yourself in 20 minutes.", min: 15, sys: "sound", items: [
    { id: "pa11", t: "Own, borrow or rent: two speakers, a small mixer, a mic", how: "Many restaurants and bars have nothing. Ask before you buy." },
    { id: "pa12", t: "Speakers in front of you, up at ear height, facing the crowd" },
    { id: "pa13", t: "Set the gain first, at your loudest", how: "Sing the big chorus. Turn up until it's strong and not distorting. Then use the faders." },
    { id: "pa14", t: "Mouth close to the mic", how: "Closer means less gain, and less gain means less squealing." },
    { id: "pa15", t: "Set it all up at home once, with a timer running" } ] },
  { id: "demo", cat: "brand", lvl: "new", t: "Prove it with one short video", goal: "A 60-second clip you can text to anyone.", min: 10, sys: "promo", items: [
    { id: "demo1", t: "Film one song on your phone, sideways, in decent light" },
    { id: "demo2", t: "Listen back: can you hear the vocal clearly?", how: "Sound matters more than picture." },
    { id: "demo3", t: "Trim it to the best 60 seconds, chorus included" },
    { id: "demo4", t: "Put it somewhere with a link", how: "Instagram or YouTube. No attachments." } ] },

  { id: "hit", cat: "booking", lvl: "new", t: "Make a hit list of ten places", goal: "Ten places that already have live music, and a name at each.", min: 10, sys: "outreach", items: [
    { id: "hit1", t: "List ten places near you with live music", how: "Bars, restaurants, breweries, wineries, coffee shops, open mics." },
    { id: "hit2", t: "Go to two of them on a music night", how: "Buy something. See who plays, how loud, how long." },
    { id: "hit3", t: "Find out who books the music at each one", how: "Ask the bartender, or check the website first: some have a form." },
    { id: "hit4", t: "Add your top three as clients", how: "People, then +. Now they have a home.", auto: "clients3" } ] },
  { id: "ask", cat: "booking", lvl: "new", t: "Ask for the gig", goal: "Five real asks sent this week.", min: 10, sys: "outreach", items: [
    { id: "ask1", t: "Write your message once", how: "Four sentences: who you are, what it sounds like, the video, a question.", tool: "say" },
    { id: "ask2", t: "Text or email three places" },
    { id: "ask3", t: "Walk into two more, in the afternoon", how: "Never during a rush. Ask if whoever books music is around." },
    { id: "ask4", t: "Tell everyone you know that you're taking gigs", how: "Your first one often comes from a friend's party." },
    { id: "ask5", t: "No answer? One friendly nudge after a week" } ] },
  { id: "lock", cat: "booking", lvl: "new", t: "Lock it in", goal: "The date, time and pay are in writing.", min: 5, items: [
    { id: "lock1", t: "Agree on the date, start and end, and the pay" },
    { id: "lock2", t: "Ask what they have and what you bring", how: "PA, power, where you set up, when you can load in." },
    { id: "lock3", t: "Send it all back in one text", how: "“Confirming Friday the 9th, 6 to 9, $200, I bring the sound.”" },
    { id: "lock4", t: "Put the gig in the app as Booked", auto: "booked" } ] },

  { id: "before", cat: "pro", lvl: "new", t: "The day before", goal: "Nothing left to figure out tomorrow.", min: 5, sys: "packing", items: [
    { id: "bef1", t: "Text your contact: “See you at 5 to set up”" },
    { id: "bef2", t: "Charge everything and tick off the packing list", tool: "pack" },
    { id: "bef3", t: "Write out the set list, big enough to read from standing" },
    { id: "bef4", t: "Plan to arrive 15 minutes before load-in", how: "Parking always takes longer than you think." } ] },
  { id: "night", cat: "perform", lvl: "new", t: "Showtime", goal: "You played the whole gig and the staff liked having you.", min: 5, items: [
    { id: "nig1", t: "Learn the names of the bartender and whoever's in charge" },
    { id: "nig2", t: "Soundcheck with a whole song, as loud as you'll really play" },
    { id: "nig3", t: "Start on time" },
    { id: "nig4", t: "Say your name three times", how: "Start, middle, end." },
    { id: "nig5", t: "Made a mistake? Keep going", how: "Nobody noticed. Really." } ] },
  { id: "after", cat: "clients", lvl: "new", t: "Before you drive home", goal: "Paid, thanked, and asked about the next one.", min: 5, sys: "getpaid", items: [
    { id: "aft1", t: "Thank the staff and the person who booked you" },
    { id: "aft2", t: "Get paid, or agree on when" },
    { id: "aft3", t: "Ask: “When would you like me back?”", how: "The easiest gig you'll ever book is the next one at the same place." },
    { id: "aft4", t: "Write down the pay and the tips in the app", auto: "played" },
    { id: "aft5", t: "One thing that worked, one thing to fix", how: "Put it in the gig's notes while you remember." } ] },

  { id: "follow", cat: "booking", lvl: "pro", t: "Follow up without being annoying", goal: "Nobody on your list goes quiet by accident.", min: 5, sys: "followup", items: [
    { id: "fol1", t: "Nudge once, a week later, on the same message" },
    { id: "fol2", t: "Bring something new each time: a date, a clip, a night that went well", tool: "say" },
    { id: "fol3", t: "Still nothing after two? Move on, try again next season" } ] },
  { id: "again", cat: "clients", lvl: "pro", t: "Turn one gig into a regular one", goal: "One client has you on repeat.", min: 5, items: [
    { id: "aga1", t: "Pick the place where the night went best" },
    { id: "aga2", t: "Offer a rhythm: “First Friday of every month?”" },
    { id: "aga3", t: "Book three dates at a time" },
    { id: "aga4", t: "Link those gigs so you edit them in one place", how: "Gigs, Select, Link." } ] },
  { id: "peers", cat: "booking", lvl: "pro", t: "Get on other players' call lists", goal: "Three musicians call you when they can't make it.", min: 5, items: [
    { id: "pee1", t: "Go to two open mics or jams this month" },
    { id: "pee2", t: "Tell three players you'll cover for them" },
    { id: "pee3", t: "Pass on one gig you can't take", how: "It comes back around." },
    { id: "pee4", t: "Add them under People, Musicians" } ] },
  { id: "upmarket", cat: "booking", lvl: "vet", t: "Move up to weddings and private events", goal: "One private event booked at a price that surprised you.", min: 15, kinds: ["Wedding", "Private event", "Corporate event", "Ceremony"], items: [
    { id: "upm1", t: "Make a set for each part: ceremony, cocktail hour, dinner, dancing" },
    { id: "upm2", t: "Meet two planners and one venue coordinator" },
    { id: "upm3", t: "Get a quote for liability insurance", how: "Many event venues ask for proof of it." },
    { id: "upm4", t: "Use a contract and a deposit, every time" },
    { id: "upm5", t: "Know your number before they ask", tool: "rate" } ] },

  { id: "stage", cat: "brand", lvl: "pro", t: "Be findable from the stage", goal: "Someone across the room can find you in five seconds.", min: 5, sys: "promo", items: [
    { id: "sta1", t: "Get a banner or sign with your name on it" },
    { id: "sta2", t: "One QR code: tips, your Instagram, book me" },
    { id: "sta3", t: "Cards within reach, not in the case" },
    { id: "sta4", t: "Mention that you play private parties, once a set" } ] },
  { id: "onepage", cat: "brand", lvl: "pro", t: "One page that says it all", goal: "One link answers every question a booker has.", min: 15, sys: "promo", items: [
    { id: "one1", t: "Three sentences about you, no life story" },
    { id: "one2", t: "Two good photos and your best clip" },
    { id: "one3", t: "Where you've played" },
    { id: "one4", t: "How to book you, at the top" } ] },
  { id: "film", cat: "brand", lvl: "pro", t: "Film every gig", goal: "A new clip every week without extra work.", min: 5, items: [
    { id: "fil1", t: "Put a small phone stand in the gig bag" },
    { id: "fil2", t: "Record your three strongest songs, every time" },
    { id: "fil3", t: "Post one clip and tag the venue" } ] },

  { id: "room", cat: "perform", lvl: "pro", t: "Read the room", goal: "You changed the plan mid-set, and it worked.", min: 10, items: [
    { id: "roo1", t: "Plan in threes: three songs, then look up and decide" },
    { id: "roo2", t: "Background or show? Decide which one this room wants", how: "Dinner wants company. Ten o'clock wants a show." },
    { id: "roo3", t: "Have an answer for requests you don't know", how: "“Not that one, but here's one just like it.”" },
    { id: "roo4", t: "Find the table that's into it, and play to them first" } ] },
  { id: "five", cat: "arsenal", lvl: "pro", t: "Two new songs a month", goal: "Your list grows and never gets stale.", min: 5, sys: "setlist", items: [
    { id: "fiv1", t: "Keep a note of every request you couldn't play" },
    { id: "fiv2", t: "Learn the two that come up the most" },
    { id: "fiv3", t: "Drop one song you're sick of" },
    { id: "fiv4", t: "Check you have enough for a longer gig", tool: "songs" } ] },
  { id: "deadair", cat: "perform", lvl: "pro", t: "Kill the dead air", goal: "Less than ten seconds between songs.", min: 5, items: [
    { id: "dea1", t: "Order songs so you retune and move the capo less" },
    { id: "dea2", t: "Have three short stories ready", how: "One about a song, one about the town, one about you." },
    { id: "dea3", t: "Tune with the sound off, while you talk" },
    { id: "dea4", t: "Record a whole set and time the gaps" } ] },
  { id: "ring", cat: "gear", sub: "Live sound", lvl: "pro", t: "Stop feedback before it starts", goal: "You can find the squeal and cut it in ten seconds.", min: 10, sys: "sound", items: [
    { id: "rin1", t: "Keep mics behind the speakers, always" },
    { id: "rin2", t: "Turn the monitor down before you turn the vocal up" },
    { id: "rin3", t: "Before doors, raise the gain until it rings, then cut that one frequency" },
    { id: "rin4", t: "Save your mixer settings for each room you play twice" } ] },

  { id: "rate", cat: "pro", lvl: "pro", t: "Know your number", goal: "You can say your price without apologizing.", min: 10, sys: "getpaid", items: [
    { id: "rat1", t: "Work out the least you should take", how: "Every hour counts: the drive, setting up, packing out.", tool: "rate" },
    { id: "rat2", t: "Ask two players what those rooms pay" },
    { id: "rat3", t: "Say the price, then stop talking" },
    { id: "rat4", t: "Raise it for the next new client", how: "New clients first. Regulars once a year." } ] },
  { id: "paper", cat: "pro", lvl: "vet", t: "Boring paperwork, handled", goal: "A deposit and a signed page before you hold a date.", min: 15, sys: "contracts", kinds: ["Wedding", "Corporate event"], items: [
    { id: "pap1", t: "One-page agreement: date, times, pay, what happens if someone cancels", how: "Have a lawyer look at it once." },
    { id: "pap2", t: "Take a deposit to hold the date" },
    { id: "pap3", t: "Send the invoice the morning after", how: "Quick invoice is on every gig's page." },
    { id: "pap4", t: "Keep a folder for your accountant" } ] },
  { id: "checkin", cat: "clients", lvl: "pro", t: "The check-in habit", goal: "Every good client hears from you when they're planning, not after.", min: 5, sys: "followup", items: [
    { id: "che1", t: "Ask each regular when they book the next season" },
    { id: "che2", t: "Say hello once when you don't need anything" },
    { id: "che3", t: "Look at Marketing once a month", how: "Clients who went quiet show up there on their own." } ] },
  { id: "spare", cat: "gear", sub: "Instruments", lvl: "vet", t: "Nothing stops the show", goal: "Any one thing can break and the next song still starts.", min: 5, items: [
    { id: "spa1", t: "Go through your rig: what if this died right now?" },
    { id: "spa2", t: "Carry a backup for the top three" },
    { id: "spa3", t: "Know one friend with a PA who'd answer at 6 pm" } ] },

  { id: "leadband", cat: "lead", lvl: "pro", t: "Run a band people want to be in", goal: "Everyone knows the plan and the pay before they say yes.", min: 10, items: [
    { id: "lea1", t: "Tell them the pay with the first message, not after" },
    { id: "lea2", t: "Send the songs, keys and set list a week ahead" },
    { id: "lea3", t: "One message with everything: address, load-in, start, what to wear" },
    { id: "lea4", t: "Pay everyone the same night" } ] },
  { id: "bench", cat: "lead", lvl: "vet", t: "Build a bench", goal: "A first and a second call for every chair.", min: 5, items: [
    { id: "ben1", t: "Name a backup for every part", how: "On the band's page, under backups." },
    { id: "ben2", t: "Play one low-stakes gig with each of them" },
    { id: "ben3", t: "Keep charts or recordings in one shared folder" } ] },
];
// Coach's own questions. "have" = what you've got a system for: those modules stop being suggested first.
export const CQ = {
  gigs: [["none", "None yet"], ["few", "A handful"], ["lots", "Dozens"], ["vet", "I've lost count"]],
  how: ["Solo", "With my own band", "As a hired gun", "Open mics"],
  kinds: ["Bar", "Restaurant", "Winery or brewery", "House party", "Private event", "Wedding", "Ceremony", "Banquet", "Corporate event", "Festival", "Church", "On the street"],
  sound: [["yes", "Yes, start to finish"], ["some", "I get by"], ["other", "Someone else does it"], ["no", "What's a mixer?"]],
  have: [["setlist", "Set lists"], ["packing", "Packing gear"], ["outreach", "Asking for gigs"], ["followup", "Following up with clients"], ["getpaid", "Pricing and getting paid"], ["contracts", "Contracts and deposits"], ["promo", "Photos, videos, promo"]],
  goal: [["first", "Play my first gig"], ["more", "Get more gigs"], ["better", "Get better-paying gigs"], ["craft", "Be better on stage"]],
};
