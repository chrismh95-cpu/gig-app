// Setup in three questions: what you do, your name, where your gigs are now. Each answer moves on by itself.
// The first one picks Drummer or Manager Mode; bands' people, clients and venues are no longer asked up front (they arrive with the gigs).
const RA_SETUP = [
  { id: "play", title: "What do you do?", say: ["", "hi"], sub: "This sets how much the app shows you.",
    body: () => `<div class="ra-su">${wzCards("plays", [["hired", "I play in other people's bands", "Just the gigs, the pay, and where to be"], ["solo", "I book my own gigs", ""], ["leader", "I run a band", ""], ["manager", "I book gigs for other people", ""]], D.settings.plays)}
      ${D.gigs.length || signedIn() ? "" : `<button type="button" class="lnk ra-all" onclick="suSample()">Just looking? Try it with made-up gigs</button>`}${signedIn() || PREVIEW ? "" : `<button type="button" class="lnk ra-all" onclick="pushSheet();accountSheet('in')">I already have an account</button>`}</div>`,
    after: () => ra_suTap("plays"),
    next() { const v = wzVal("plays"); if (!v) return "Tap the one that's closest."; D.settings.plays = v; D.settings.level = v === "hired" ? "simple" : "advanced"; suKeep(); } },
  { id: "name", title: "What should we call you?", say: ["", "hi"],
    body: () => { const lead = ["leader", "manager"].includes(D.settings.plays); return `<div class="ra-su">${field("First name", input("su_name", D.settings.name, 'autocomplete="given-name" enterkeyhint="done"'))}${lead && !D.bands.length ? field("Your band's name", input("su_band1", "", 'data-name autocapitalize="words" enterkeyhint="done" placeholder="You can add more later"')) : ""}</div>`; },
    has: () => !!(val("su_name") || has("su_band1") && val("su_band1")),
    next() {
      const n = val("su_name"), m = suMe(), was = D.settings.name; if (n) { D.settings.name = n; if (m && ["Me", "You", was, ""].includes(m.name)) m.name = n; }
      const b = has("su_band1") && nameCase(val("su_band1")); if (b) D.bands.push({ id: "b_" + uid(), name: b, invoiceAs: b, rules: [{ id: "r_" + uid(), min: "", max: "", top: [], rest: "even" }], lineups: [{ id: "l_" + uid(), name: "The band", members: m ? [m.id] : [] }], backups: [] });
      suKeep(); } },
  { id: "where", title: "Where are your gigs now?", go: "Open the app", say: ["", "hi"],
    body: () => `<div class="ra-su">${wzCards("cal", [["apple", "In my calendar", "Bring them all in at once"], ["paper", "In my texts, on paper, in my head", "Add the next one first"], ["other", "Nothing booked right now", "Have a look around"]], "")}</div>`,
    after: () => ra_suTap("cal"),
    next() { const v = wzVal("cal"); if (v) { SU().cal = v; suKeep(); } } },
];
// A tap on an answer is the answer: it lights up, then the next question comes.
function ra_suTap(name) { const at = WZ && WZ.id; document.querySelectorAll(`#wiz input[name="${name}"]`).forEach(i => i.addEventListener("change", () => setTimeout(() => { if (WZ && WZ.id === at) wizNext(); }, 220))); }
function ra_setupOpen(fromTop) {
  const s = SU(); delete s.put; if (fromTop) delete s.at;
  const end = () => { const s = SU(); s.done = today(); delete s.at; delete s.put; delete s.made; save(); tab("home"); };
  wizOpen({ id: "setup", laterL: "Skip", steps: RA_SETUP, at: id => { SU().at = id; suKeep(); }, later: end,
    done() { const c = SU().cal; end(); if (c === "apple") calStart(); else if (c === "paper" && !D.gigs.length) gigForm(); } }, s.at);
}
// No gigs yet: two ways in, and nothing else to read.
function ra_firstGig() {
  const wait = (CALQ || []).length, cal = ["apple", "google"].includes((D.setup || {}).cal), b = (fn, l, main) => `<button class="btn${main ? "" : "2"}" onclick="${fn}">${l}</button>`;
  return `<div class="card fgig"><h2>${wait ? "Your calendar is in" : "No gigs yet"}</h2><p>${wait ? `${plural(wait, "event")} to go through. Which ones are gigs?` : "Paste a text, or bring in your whole calendar."}</p><div class="btns tall">${wait ? b("calSort()", "Sort my calendar", 1) + b("gigForm()", "Add a gig") : cal ? b("calStart()", "Bring in my calendar", 1) + b("gigForm()", "Add a gig") : b("gigForm()", "Add a gig", 1) + b("calStart()", "Bring in my calendar")}</div></div>`;
}
piece("a", "setup", { label: "Three questions", note: "What you do, your name, where your gigs are. Then you're in.", fns: { setupOpen: ra_setupOpen, firstGig: ra_firstGig } });
