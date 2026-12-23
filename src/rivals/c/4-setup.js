// Version C: setting up and adding a gig, on the queue's cards. Setup is four questions; each can be skipped, and what's
// missing on the first gig is asked later, by the queue. The old, longer form is still there: "More to fill in".
const rc_box = (label, inner) => `<label class="f rc-f"><span>${label}</span>${inner}</label>`;
const RC_DAYS = () => { const t = today(), d = pd(t).getDay(), nx = n => addD(t, (n - d + 7) % 7 || 7); return [["Today", t], ["Tomorrow", addD(t, 1)], ["Fri", nx(5)], ["Sat", nx(6)]].filter(([, x], i, l) => l.findIndex(y => y[1] === x) === i); };
function rc_addCard(o = {}) {
  const c0 = o.clientId && client(o.clientId), acts = !rc_simple() && D.bands.length ? [["solo", "Just me"], ...D.bands.map(b => [b.id, b.name])] : null;
  const make = status => {
    const place = val("rc_aplace"), who = val("rc_awho"), date = val("rc_adate"), start = val("rc_astart"), end = val("rc_aend"), pay = val("rc_apay");
    const bad = (id, m) => { toast(m); const e = $("#" + id); e.classList.add("rc-bad"); centerOn(id); return false; };
    if (!place && !who) return bad("rc_aplace", "Where is it, or who asked?"); if (!date) return bad("rc_adate", "Pick a day");
    let v = null, c = c0 || null;
    if (place) { const L = splitLocation(place); v = matchIn(L.name, D.venues); if (!v) { v = newVenue({ name: nameCase(L.name), address: L.address || "" }); D.venues.push(v); } }
    if (who) c = matchIn(who, D.clients) || client(rc_newClient(who));
    if (!c && v) c = client(guessGig({ title: v.name, venueId: v.id }).clientId) || null;
    const act = acts ? val("rc_aact") : "solo", g = { id: uid(), title: v ? v.name : c.name, clientId: c ? c.id : "", venueId: v ? v.id : "", roomId: "", date, start, end, loadIn: "", pay: num(pay) || 0, status, act, lineupId: "", notes: "", payments: [], payouts: [], invoice: null };
    if (pay !== "" && !g.pay) g.skip = { pay: true };   // 0 typed on purpose: a free gig
    g.payouts = rulePayouts(g) || []; D.gigs.push(g); return g;
  };
  const go = status => () => { const g = make(status); if (!g) return false; if (o.done) return o.done(g); RCQ.say = ""; save(); rcq_close(); openGig(g.id); toast(status === "booked" ? `Added, ${rc_when(g)}` : `Added as an inquiry, ${rc_when(g)}`); return false; };
  return { k: "add", live: () => true, area: "gigs", name: o.setup ? "Your next gig" : "New gig", line: c0 && !o.setup ? "For " + esc(c0.name) : "", q: o.setup ? "When do you play next?" : "Where and when?", sub: o.setup ? "Leave blank what you don't know." : "",
    body: `<div class="rc-form">${rc_box("Where", input("rc_aplace", "", 'placeholder="The bar, the lodge, an address" autocomplete="off" enterkeyhint="next"'))}
      <div class="f rc-f"><span>Day</span><div class="rc-days">${RC_DAYS().map(([l, d]) => `<button type="button" class="chip" data-d="${d}" onclick="rc_day('${d}')">${l}</button>`).join("")}</div><input class="in" type="date" id="rc_adate" aria-label="Day" onchange="rc_day(this.value)"></div>
      <div class="rc-two">${rc_box("Starts", `<input class="in" type="time" id="rc_astart">`)}${rc_box("Ends", `<input class="in" type="time" id="rc_aend">`)}</div>
      <div class="rc-two">${rc_box("Pays", moneyIn("rc_apay", "", 'placeholder="300"'))}${acts ? rc_box("Who's playing", select("rc_aact", acts, "solo")) : ""}</div>
      ${c0 || rc_simple() && o.setup ? "" : rc_box("Who booked you", input("rc_awho", "", 'placeholder="If it isn\'t the place itself" autocomplete="off" enterkeyhint="done"'))}</div>`,
    opts: [{ l: o.setup ? "Save it" : "Add it", main: 1, go: go("booked") }, ...(o.setup ? [] : [{ l: "They only asked so far", s: "Keeps it as an inquiry", go: go("inquiry") }])],
    quiet: o.setup ? [{ l: "Skip", go: o.skip }] : [{ l: "More to fill in", go: () => { rcq_close(); rc_oldGigForm(null, o.clientId); return false; } }] };
}
function rc_day(d) { const e = $("#rc_adate"); e.value = d; e.classList.remove("rc-bad"); document.querySelectorAll(".rc-days .chip").forEach(b => { b.classList.toggle("on", b.dataset.d === d); b.setAttribute("aria-pressed", b.dataset.d === d); }); }
const rc_oldGigForm = gigForm;
function rc_gigForm(id, clientId) { if (id) return rc_oldGigForm(id, clientId); rcq_one(() => rc_addCard({ clientId })); }
// "Use this template" fills in the long form, so that one opens it.
function rc_tplGig(id) { closeSheet(); rc_oldGigForm(); $("#g_tpl").value = id; tplFill(id); }

// ---- Setup. D.setup.at = the question you're on; the answers are kept as they're given.
let RC_AFTER = "";   // what opens once setup is done: "cal"
const RC_SETUP = [
  () => ({ k: "su1", live: () => true, area: "gigs", name: "Welcome", line: "Four quick questions", q: "How do you play?", opts: [
    { l: "In other people's bands", s: "They call, I show up and play", main: 0, go: () => rc_plays("hired", "simple") }, { l: "On my own", s: "I book my own gigs", go: () => rc_plays("solo", "advanced") }, { l: "I run a band", s: "I book it and pay everybody", go: () => rc_plays("leader", "advanced") }, { l: "A bit of everything", go: () => rc_plays("manager", "advanced") }],
    quiet: [...(D.gigs.length || signedIn() ? [] : [{ l: "Just looking around", go: () => { RCQ.away = null; rcq_close(); suSample(); return false; } }]), { l: "Skip", go: () => {} }, ...(signedIn() || PREVIEW ? [] : [{ l: "I already have an account", go: () => { pushSheet(); accountSheet("in"); return false; } }])] }),
  () => ({ k: "su2", live: () => true, area: "people", name: "You", line: "", q: "What's your first name?", mid: `<div class="f rc-type">${input("rc_myname", D.settings.name && D.settings.name !== "Me" ? D.settings.name : "", 'placeholder="First name" aria-label="Your first name" autocomplete="given-name" enterkeyhint="done" onkeydown="if(event.key===\'Enter\'&&!event.isComposing)this.blur()"')}</div>`,
    opts: [{ l: "Next", main: 1, go: () => { const v = val("rc_myname"); if (!v) { toast("Type your name, or tap Skip"); return false; } const m = suMe(), was = D.settings.name; D.settings.name = v; if (m && ["Me", "You", was, ""].includes(m.name)) m.name = v; } }], quiet: [{ l: "Skip", go: () => {} }] }),
  () => ({ k: "su3", live: () => true, area: "cal", name: "Your gigs", line: "", q: "Where do you keep your gigs now?", opts: [["In my phone's calendar", "apple"], ["In Google Calendar", "google"], ["In my head, or in texts", "paper"], ["Somewhere else", "other"]].map(([l, v]) => ({ l, go: () => { SU().cal = v; } })), quiet: [{ l: "Skip", go: () => {} }] }),
  () => { const cal = ["apple", "google"].includes(SU().cal); const add = () => rc_addCard({ setup: true, done: () => { }, skip: () => {} });
    return cal ? { k: "su4", live: () => true, area: "cal", name: "Your calendar", line: "", q: "Bring your gigs in from it?", sub: "Nothing in your calendar changes. You say what's a gig, then answer a few questions about them.", opts: [{ l: "Yes, bring them in", main: 1, go: () => { RC_AFTER = "cal"; } }, { l: "Type in my next gig instead", go: add }], quiet: [{ l: "Not now", go: () => {} }] } : add(); }];
function rc_plays(p, lv) { D.settings.plays = p; D.settings.level = lv; }
function rc_setupOpen(fromTop) {
  const s = SU(); delete s.put; if (fromTop) delete s.at; RC_AFTER = "";
  rcq_layer("su"); const at = typeof s.at === "number" ? s.at : 0;
  RCQ = { scope: "setup", flow: RC_SETUP, at, hist: [], subs: [], did: 0, keep: i => { SU().at = i; suKeep(); }, finish: rc_setupDone,
    away: () => { rc_pickyQuiet(); SU().put = 1; save(); RCQ = null; wizClose(); tab("home"); toast("Saved. Home has the rest when you want it"); } };
  rcq_step(0);
}
// Nothing here needs explaining, so Picky waits at the top of the page until you tap him.
const rc_pickyQuiet = () => { if (D.settings.pickyOff == null && D.settings.pickyBtn == null) D.settings.pickyBtn = true; };
function rc_setupDone() { rc_pickyQuiet(); const s = SU(); s.done = today(); ["at", "put", "made"].forEach(k => delete s[k]); RCQ = null; wizClose(); save(); tab("home"); if (RC_AFTER === "cal") calStart(); }
// Signed in from the first question: an account with gigs in it has nothing to set up.
function rc_suSignedIn() { const up = rcq_on() && RCQ.flow; if (up && (D.gigs.length || !setupDue())) { if (D.setup) D.setup.done = D.setup.done || today(); RCQ = null; wizClose(); save(); tab("home"); } else if (up) rcq_step(0); else if (setupDue() && !$("#sheet").innerHTML) setupOpen(); }

// ---- No gigs yet: two ways in, nothing else.
function rc_firstGig() {
  const wait = (CALQ || []).length, cal = (D.setup || {}).cal, first = wait || ["apple", "google"].includes(cal);
  const b = (l, s, fn, on, ic) => `<button class="${on ? "btn" : "btn2"} rc-way" onclick="${fn}"><i>${ic}</i><span>${l}<small>${s}</small></span></button>`;
  const l = [b("Add a gig", "Where, when and what it pays", "gigForm()", !first, ICON.plus), wait ? b("Sort my calendar", `${plural(wait, "event")}: which ones are gigs?`, "rcq_open('gigs')", first, ICON.calendar) : b("Bring in my calendar", "Pulls in the gigs you already have", "calStart()", first, ICON.calendar)];
  return `<div class="card pad rc-first fgig"><h2>No gigs in here yet</h2>${(first ? l.reverse() : l).join("")}</div>`;
}
piece("c", "setup", { label: "Four questions", note: "Setup is four cards, each can be skipped, and the last one puts your next gig in.", fns: { setupOpen: rc_setupOpen, firstGig: rc_firstGig, suSignedIn: rc_suSignedIn } });
piece("c", "add", { label: "One card", note: "A new gig is one short card; what you leave blank is asked later.", fns: { gigForm: rc_gigForm, tplGig: rc_tplGig } });
