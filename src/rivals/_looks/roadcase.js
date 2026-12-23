// Road Case (a look): black tolex, aluminum edges, stencil paint, console tape. Always dark. Talks like the load-out crew.
look("roadcase", {
  label: "Road Case", note: "Black tolex, aluminum edges, stencil paint and console tape. Talks like the crew at load-out.",
  top: "#0B0B0D", sw: ["#0B0B0D", "#C9CDD3", "#8B55FF", "#EFEBDF"], dark: "always",
  voice: {
    // The empty states
    "Nothing here yet": "Dead quiet in here",
    "Nothing waiting": "Nothing on fire",
    "All caught up": "All loaded out",
    "All caught up.": "All loaded out.",
    "No gigs yet": "No gigs on the truck yet",
    "Nothing booked ahead.": "Nothing on the truck yet.",
    "No gigs this month.": "No gigs this month. Rest up.",
    "No payments came in.": "Not a dime came in.",
    "Nothing spent.": "Didn't spend a dime.",
    "No contacts yet.": "Nobody to call yet.",
    "No clients yet. Tap + to add one.": "No clients yet. Hit + to add one.",
    "No one to chase. Clients show up here when their campaign says it's time.": "Nobody to chase. Clients land here when their campaign says it's time.",
    "Nothing yet. Add a source, then tick who came from it.": "Dead quiet. Add a source, then tick who came from it.",
    "Gigs anyone can walk into show up here. Private ones don't.": "Gigs anyone can walk into land here. Private ones stay private.",
    // Headings
    "Been a while": "Gone quiet",
    "Coming up": "Up ahead",
    "Fun stats": "Nerd stats",
    "Premium clients": "Headliner clients",
    "Could use a flyer": "Begging for a flyer",
    "Where clients come from": "How they found you",
    // Questions and pop-ups
    "Got paid?": "They pay up?",
    "It can't be brought back.": "Once it's gone, it's gone.",
    "Say it like you'd text it": "Say it like you'd text the drummer",
    "Finds gigs, clients, venues, musicians and bands, by name, note or number (#227). Part of a word is enough.": "Digs up gigs, clients, venues, musicians and bands by name, note or number (#227). Part of a word will do.",
    "One line per kind of gig. Put in what each one paid, if you remember. Blank is fine.": "One line per kind of gig. Put in what each one paid, if it's not a blur. Blank is fine.",
    // Setup
    "Hi, I'm Picky. Three quick questions and you're in.": "I'm Picky. Three questions and you're in.",
    "What do you do?": "What's your job?",
    "This sets how much the app shows you. You can change it later.": "Decides how much the app throws at you. Change it whenever.",
    "Just the gigs, the pay, and where to be": "Where to be, when, and what it pays",
    "All of that, plus paying the band": "All that, plus the band's payday",
    "A mix, or something else": "A mix, or weirder",
    "Everything on. Turn off what you don't need.": "Everything on. Mute what you don't need.",
    "Your answers so far are saved": "Your answers so far are taped down",
    "Just looking? Try it with made-up gigs": "Just looking? Kick the tires on fake gigs",
    // More, What I track, Settings
    "Turn off what you don't need": "Mute what you don't need",
    "Off only hides it. Everything you had is kept.": "Off just mutes it. Everything you had is kept.",
    "Everything you had is still here.": "Everything you had is still in the case.",
    "Get gigs, and get asked back": "Get gigs. Get asked back. Repeat.",
    "Who you haven't played for in a while": "Who's gone quiet on you",
    "A poster for a gig, made from what's in the app": "A poster for a gig. The app knows the details.",
    "Reminders for you. The app never texts or emails anyone.": "Just reminders. The app never texts or emails anybody.",
    "Payments count in the month they came in, which isn't always the month you played.": "Money counts in the month it showed up, which isn't always the month you played.",
    "Your data is only on this phone": "Your stuff only lives on this phone",
    "Don't ask me again about what I leave blank": "Quit asking about what I leave blank",
    // Coach
    "Tell me where you're at and I'll tell you what to work on. Two minutes, mostly tapping.": "Tell me where you're at, I'll tell you what to fix. Two minutes, mostly tapping.",
    "Finding gigs and asking for them": "Finding gigs and daring to ask",
    "Getting asked back": "Not getting ghosted",
    "Crowd work, pacing, nerves": "Crowd work, pacing, not puking",
    "Songs you know, set lists": "Songs you actually know, set lists",
    "Instruments and live sound": "Axes, amps and live sound",
    "Rates, paperwork, showing up right": "Rates, paperwork, showing up on time",
    "A text, email or DM, written for you": "A text, email or DM. Words included.",
    "For any length of gig": "So you never run out of songs",
    "Counting the drive and the load-in": "The drive and the load-in count too",
    "Tick it off on the way out": "Check it off before the van leaves",
    "Draft advice, here to test the layout. The real stuff is on its way.": "Placeholder advice while we test the rig. The real stuff is on the truck.",
  },
  // Console tape: a heading's words get a wrapper, so the strip is exactly as long as they are. It takes no room and changes no words.
  boot() {
    const tape = s => { const n = s.firstChild; if (!n || n.nodeType !== 3 || !n.nodeValue.trim()) return; const b = document.createElement("b"); b.className = "rc-tape"; s.replaceChild(b, n); b.appendChild(n); };
    const look = r => { if (r.nodeType !== 1) return; if (r.matches(".sec")) tape(r); r.querySelectorAll(".sec").forEach(tape); };
    new MutationObserver(ms => ms.forEach(m => m.addedNodes.forEach(look))).observe(document.body, { childList: true, subtree: true });
    look(document.body);
  },
});
