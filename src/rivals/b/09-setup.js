// Setup: your name, what you want to keep track of, where your gigs are. Three taps and a word. Everything else has a switch later.
const RB_PICKS = [["pay", "Pay", "What gigs pay, who owes you", ["pay", "tips"]], ["invoices", "Invoices", "Send them from here", ["invoices"]], ["expenses", "Expenses", "Gas, miles, gear", ["expenses"]], ["clients", "Clients", "Who books you, and how to reach them", ["clients", "contacts"]], ["marketing", "Getting more gigs", "Follow-ups, flyers, Coach", ["marketing", "flyers", "coach"]], ["venues", "Venues", "Load-in, parking, house PA", ["venues"]], ["bands", "Bands", "Who's playing, and paying them", ["bands", "splits"]], ["tiers", "Extras", "Tiers, fun stats, linked gigs", ["tiers", "stats", "links"]]];
const RB_SETUP = [
  { id: "rb_you", title: "What should we call you?", say: ["Hi, I'm Picky. Three quick questions and you're in.", "hi"], go: "Next",
    body: () => field("First name", input("su_name", D.settings.name, 'autocomplete="given-name" enterkeyhint="done"')) + (signedIn() || PREVIEW ? "" : `<button class="btn2 wz-alt" onclick="pushSheet();accountSheet('in')">I already have an account</button>`) + (D.gigs.length || signedIn() ? "" : `<button class="lnk wz-alt" onclick="suSample()">Just looking? Try it with made-up gigs</button>`),
    next() { const n = val("su_name"), s = D.settings, m = suMe(), was = s.name; if (!n) return "A first name is plenty."; s.name = n; if (m && ["Me", "You", was, ""].includes(m.name)) m.name = n; suKeep(); } },
  { id: "rb_track", title: "What do you want to keep track of?", say: ["You can turn anything on or off later.", "think"],
    body: () => wzCards("rbt", [["simple", "Just my gigs and my pay", "Drummer Mode. Where, when, how much.", ["Show up, play, get paid. Got it.", "smirk"]], ["advanced", "Everything", "Manager Mode. Clients, invoices, bands, expenses.", ["Oh, we're going to get along.", "yay"]], ["pick", "Let me pick", "", ["Your call.", "wink"]]], SU().rbt || ""),
    next() { const v = wzVal("rbt"); if (!v) return "Tap whichever is closest. You can change it later."; SU().rbt = v; if (v !== "pick") rb_startAs(v); suKeep(); } },
  { id: "rb_pick", title: "Turn off what you don't need", when: () => SU().rbt === "pick", say: ["All on to start with.", "hi"], go: "Next",
    body: () => `<div class="card rb-sws">${RB_PICKS.map(([k, n, s]) => `<label class="check rb-sw"><div class="grow"><div class="t1">${n}</div><div class="t2">${s}</div></div><span class="switch"><input type="checkbox" role="switch" class="rb_pk" data-k="${k}" aria-label="${n}" ${(SU().rbOff || []).includes(k) ? "" : "checked"}><i></i></span></label>`).join("")}</div>`,
    next() { const off = [...document.querySelectorAll(".rb_pk")].filter(e => !e.checked).map(e => e.dataset.k); SU().rbOff = off; rb_startAs("advanced"); const s = D.settings; RB_PICKS.filter(x => off.includes(x[0])).forEach(x => x[3].forEach(k => { s.off[k] = true; if (k === "tiers") s.tiersOff = true; if (k === "coach") s.coachOff = true; })); suKeep(); } },
  { id: "rb_cal", title: "Where are your gigs now?", go: "Done", say: ["No wrong answers. I've seen setlists with phone numbers on them.", "hi"],
    body: () => wzCards("cal", [["apple", "My iPhone calendar", "", ["We can pull those in next.", "yay"]], ["google", "Google Calendar", "", ["We can pull those in next.", "yay"]], ["paper", "On paper, or in my head", "", ["You can add them as they come.", "smirk"]], ["other", "Somewhere else, or all over", "", ["That's why we're here.", "hi"]]], SU().cal),
    next() { const v = wzVal("cal"); if (!v) return "Pick the place with the most gigs in it."; SU().cal = v; suKeep(); } },
];
function rb_startAs(k) { const s = D.settings; s.level = k; s.off = {}; s.on = {}; s.tiersOff = k === "simple"; s.coachOff = false; }
function rb_setupOpen(fromTop) {
  const s = SU(); delete s.put; if (fromTop) delete s.at;
  wizOpen({ id: "setup", laterL: "Later", steps: RB_SETUP, at: id => { SU().at = id; suKeep(); },
    later() { SU().put = 1; save(); tab("home"); toast("Saved. Pick it back up from Home"); },
    done() { const s = SU(); s.done = today(); ["at", "put", "made", "rbt", "rbOff"].forEach(k => delete s[k]); rb_tabs(); save(); tab("home"); } }, s.at);
}
// No gigs at all: the two ways in.
function rb_firstGig() {
  const cal = ["apple", "google"].includes((D.setup || {}).cal), q = CALQ && CALQ.length, a = `<button class="${cal || q ? "btn2" : "btn"}" onclick="gigForm()">Add your first gig</button>`, b = `<button class="${cal || q ? "btn" : "btn2"}" onclick="${q ? "calSort()" : "calStart()"}">${q ? `Sort ${plural(CALQ.length, "calendar event")}` : "Bring in my calendar"}</button>`;
  return `<div class="card pad rb-first1"><h2>No gigs yet</h2>${cal || q ? b + a : a + b}</div>`;
}
