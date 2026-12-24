// Setup: three questions (A's), each one tap or one word. What the testers tripped on is fixed here: the keyboard's return key
// moves on, a Next button sits right under the box while you type, and someone who plays in other people's bands is asked who calls them.
const fk_csv = v => String(v || "").split(/[,\n]+/).map(x => nameCase(x.trim())).filter(x => x.length > 1);
const FK_SETUP = [
  { id: "play", title: "What do you do?", say: ["Hi, I'm Picky. Three quick questions and you're in.", "hi"], sub: "This sets how much the app shows you. You can change it later.",
    body: () => `<div class="ra-su">${wzCards("plays", [["hired", "I play in other people's bands", "Just the gigs, the pay, and where to be"], ["solo", "I play on my own", "Your gigs, who booked you, who still owes you"], ["leader", "I run a band", "All of that, plus paying the band"], ["manager", "A mix, or something else", "Everything on. Turn off what you don't need."]], D.settings.plays)}
      ${D.gigs.length || signedIn() ? "" : `<button type="button" class="lnk ra-all" onclick="suSample()">Just looking? Try it with made-up gigs</button>`}${signedIn() || PREVIEW ? "" : `<button type="button" class="lnk ra-all" onclick="pushSheet();accountSheet('in')">I already have an account</button>`}</div>`,
    after: () => ra_suTap("plays"),
    next() { const v = wzVal("plays"); if (!v) return "Tap the one that's closest."; if (v !== D.settings.plays || !D.settings.level) { rb_startAs(v === "hired" ? "simple" : "advanced"); if (v === "solo") ["bands", "splits"].forEach(k => D.settings.off[k] = true); } D.settings.plays = v; suKeep(); } },   // "I book my own gigs": no bands, no paying the band (both one switch away)
  { id: "name", title: "What should we call you?", get say() { return [D.settings.plays === "hired" ? "Drummer Mode it is, for those who need things a little more… simple. A first name is plenty." : "A first name is plenty.", D.settings.plays === "hired" ? "smirk" : "hi"]; },
    body: () => { const p = D.settings.plays, lead = p === "leader" && !D.bands.length, ent = last => `enterkeyhint="${last ? "done" : "next"}" onkeydown="fk_suKey(event)"`;
      return `<div class="ra-su">${field("First name", input("su_name", D.settings.name, `autocomplete="given-name" ${ent(!lead && p !== "hired")}`))}${lead ? field("Your band's name", input("su_band1", "", `data-name autocapitalize="words" ${ent(1)} placeholder="You can add more later"`)) : ""}${p === "hired" ? field("Who calls you for gigs?", input("su_who", "", `data-name autocapitalize="words" ${ent(1)} placeholder="Marty, The Wet Socks"`)) + `<p class="hint" style="margin:6px 4px 0">A name or two is enough, with a comma between them. Or leave it.</p>` : ""}<button type="button" class="btn fk-next" onclick="wizNext()">Next</button></div>`; },
    has: () => !!(val("su_name") || has("su_band1") && val("su_band1") || has("su_who") && val("su_who")),
    next() {
      const n = val("su_name"), m = suMe(), was = D.settings.name; if (n) { D.settings.name = n; if (m && ["Me", "You", was, ""].includes(m.name)) m.name = n; }
      const b = has("su_band1") && nameCase(val("su_band1")); if (b && !D.bands.some(x => plain(x.name) === plain(b))) D.bands.push({ id: "b_" + uid(), name: b, invoiceAs: b, rules: [{ id: "r_" + uid(), min: "", max: "", top: [], rest: "even" }], lineups: [{ id: "l_" + uid(), name: "The band", members: m ? [m.id] : [] }], backups: [] });
      if (has("su_who")) fk_csv(val("su_who")).forEach(name => { if (!D.clients.some(c => plain(c.name) === plain(name))) D.clients.push({ id: "c_" + uid(), name, kind: "", city: "", contacts: [], notes: "", autoInvoice: false }); });
      suKeep(); } },
  { id: "where", title: "Where are your gigs now?", get go() { return fk_tourAsk() ? "" : "Open the app"; }, say: ["No wrong answers. I've seen set lists with phone numbers on them.", "hi"],
    body: () => `<div class="ra-su">${wzCards("cal", [["apple", "In my calendar", "Bring them all in at once"], ["paper", "In my texts, on paper, in my head", "Add the next one first"], ["other", "Nothing booked right now", "Have a look around"]], "")}${fk_tourAsk() ? "" : fk_looks()}</div>`,
    after: () => ra_suTap("cal"),
    next() { const v = wzVal("cal"); if (v) { SU().cal = v; suKeep(); } } },
  // Not a fourth question about you: Picky's offer, on the way out. Only where he talks, and never once he's been switched off.
  { id: "tour", when: () => fk_tourAsk(), title: "Want me to show you around?", go: "Open the app", say: ["Only the basics. For more on any page, tap the little pick at the top of it. I'm always there.", "wink"],
    body: () => `<div class="ra-su">${wzCards("tour", [["full", `Tour the whole app <span class="tag">Strongly recommended</span>`, "Two minutes. I say what to tap, you tap it."], ["quick", "A quick look", "Thirty seconds. I do the tapping."], ["no", "I'll find my own way", "Tap me at the top of any page and I'll walk you through that one."]], "")}${fk_looks()}</div>`,
    after: () => ra_suTap("tour"),
    next() { FK_T = wzVal("tour") || ""; } },
];
// On the last screen, small and easy to pass by: the app can wear something else. Tapping one shows it right there.
const fk_looks = () => LOOKS.length && !JUDGE ? `<div class="fk-looks"><p class="hint">Or dress it up. You can change this any time in Options.</p>${lookPick()}</div>` : "";
let FK_T = "";   // the tour picked on the way out
const fk_tourAsk = () => vShipped() && !D.settings.pickyOff;
// Return on the keyboard: the next box if there is one, otherwise the next question.
function fk_suKey(ev) {
  if (ev.key !== "Enter") return; ev.preventDefault();
  const l = [...document.querySelectorAll("#wiz .ra-su input")], i = l.indexOf(ev.target); if (l[i + 1]) l[i + 1].focus(); else { ev.target.blur(); wizNext(); }
}
// The Undo waits until nothing's on top of the page (a tour, the calendar). Switches flipped again since then are yours: no Undo.
function fk_setBack(now, sw, back) { setTimeout(() => { if (sw() !== now) return; if (TOUR || layers().length || $("#ask") || $("#wiz")) return fk_setBack(now, sw, back); rb_undo("What I track now matches your answer", back, true); }, 350); }
function fk_setupOpen(fromTop) {
  const s = SU(); delete s.put; if (fromTop) { delete s.at; delete s.cal; }   // run again: only an answer given this time counts
  // Run again with another answer: the switches follow it, and an Undo puts yours back (and how you play with them).
  const again = !!s.done, sw = () => JSON.stringify(["off", "on", "level", "tiersOff", "coachOff"].map(k => D.settings[k] || "")), was = sw(), back = rb_snap(), plays = D.settings.plays;
  const end = () => { const s = SU(); s.done = today(); delete s.at; delete s.put; delete s.made; rb_tabs(); save(); tab("home"); if (again && sw() !== was) fk_setBack(sw(), sw, () => { back(); D.settings.plays = plays; rb_tabs(); save(); }); };
  wizOpen({ id: "setup", laterL: "Skip setup", steps: FK_SETUP, at: id => { SU().at = id; suKeep(); }, later: end,
    done() { const c = SU().cal, t = FK_T; FK_T = ""; end(); if (t === "full" || t === "quick") return tourStart(t);   // the tour first: Home's first card still leads to the calendar or the first gig
      if (c === "apple") calStart(); else if (c === "paper" && !D.gigs.length) gigForm(); } }, s.at);
}
