// The startup wizard: a few questions, then you, your bands, your clients, your venues, and off to the Gigs tab.
// The 80/20 rule runs all of it: names of the regulars now, everything else later (or never). Nothing here uses the AI.
// D.setup = { at: the step you're on, put: closed early (Home offers to pick it back up), done: date, cal: where your gigs
// live now, made: {clients, venues, bands, musicians: ids added in here, so they can be removed in here} }.
const SU = () => { const s = D.setup = D.setup || {}; s.made = s.made || {}; ["clients", "venues", "bands", "musicians"].forEach(k => s.made[k] = s.made[k] || []); return s; };
const suKeep = () => { store(JSON.stringify(D)); schedulePush(); };
const suMine = k => D[k].filter(x => SU().made[k].includes(x.id)), suOld = k => D[k].filter(x => !SU().made[k].includes(x.id));
const suMe = () => D.musicians.find(m => m.me) || D.musicians[0];
const plural = (n, w) => `${n} ${w}${n === 1 ? "" : "s"}`;
// What was already in the app before this run (running setup again): counted, not listed out.
const suHad = (k, w) => { const l = suOld(k); return l.length ? `<p class="hint" style="margin:14px 6px 0">Already in the app: ${esc(l.slice(0, 3).map(x => x.name).join(", "))}${l.length > 3 ? ` and ${l.length - 3} more` : ""}.</p>` : ""; };

function setupOpen(fromTop) {
  const s = SU(); delete s.put; if (fromTop) delete s.at;
  wizOpen({ id: "setup", laterL: "Later", steps: SETUP, at: id => { SU().at = id; suKeep(); },
    later() { SU().put = 1; save(); tab("home"); toast("Saved. Pick it back up from Home"); },
    done() { const s = SU(); s.done = today(); delete s.at; delete s.put; delete s.made; save(); tab("gigs"); const t = SUT; SUT = ""; if (t === "full" || t === "quick") tourStart(t); } }, s.at);
}
// Only a brand-new, unfinished setup opens by itself. Older data has no D.setup at all.
const setupDue = () => !!D.setup && !D.setup.done && !D.setup.put;

const SETUP = [
  { id: "hello", title: "First, a few questions about your music business", go: "Let's go",
    say: ["Hi, I'm Picky. I'm a guitar pick, and I'm the help around here.", "hi"],
    body: () => `<ul class="wz-pts"><li><b>About five minutes.</b> Most of it is tapping.</li><li><b>Regulars first.</b> A few names cover most of your gigs. The rest can wait.</li><li><b>Skip anything.</b> It all has a home in the app, and you can change every answer.</li></ul>
      ${signedIn() || PREVIEW ? "" : `<button class="btn2 wz-alt" onclick="pushSheet();accountSheet('in')">I already have an account</button>`}${D.gigs.length || signedIn() ? "" : `<button class="lnk wz-alt" onclick="suSample()">Just looking? Try it with made-up gigs</button>`}` },
  { id: "plays", title: "How do you usually play?", sub: "Pick the lowest one that fits you. Each one includes everything above it.", say: ["This is so I know how much help to give you.", "hi"],
    body: () => `<div class="pyr">${wzCards("plays", [["hired", "Hired gun", "In somebody's band. I just play.", ["Show up, play, get paid. I'll keep it short.", "smirk"]], ["solo", "Solo act", "I book my own gigs too.", ["So you're the talent and the office.", "hi"]], ["leader", "Band leader", "I book the band and pay everybody.", ["Herding musicians. I'll bring a list.", "smirk"]], ["manager", "Manager or booking agent", "Give me all the bells and whistles.", ["Oh good. I have so much to show you.", "yay"]]], D.settings.plays)}</div><p class="hint wz-note">The app does the same things whichever you pick. This only changes how I guide you through it. You can change it in Options.</p>`,
    next() { const v = wzVal("plays"); if (!v) return "Tap whichever is closest. You can change it later."; D.settings.plays = v; suKeep(); } },
  { id: "level", title: "How much do you want to keep track of?", say: ["Both do the job. One of them just asks more questions.", "think"],
    body: () => wzCards("level", [["simple", "Drummer Mode", "For those who need things a little more… simple. The gig, the client, the pay.", ["Gig. Client. Pay. I'll type slowly.", "smirk"]], ["advanced", "Manager Mode", "All the details. Venues, pay splits, invoices, who's late, who's worth calling back.", ["Oh, we're going to get along.", "yay"]]], D.settings.level) + `<p class="hint wz-note">You can switch any time in Options. While the app is being built, both show everything.</p>`,
    next() { const v = wzVal("level"); if (!v) return "Not sure? Go with Manager Mode. You can skip whatever you don't need."; D.settings.level = v; suKeep(); } },
  { id: "picky", title: "Do you want my help?", say: ["Fair question. Here's how it works.", "think"],
    body: () => `<ul class="wz-pts"><li><b>A few cards per page.</b> Each one opens the thing it's about. Skip it for now, or dismiss it for good.</li><li><b>Then I shrink.</b> I turn into a little pick at the top of the page. Tap it whenever you're stuck.</li></ul>` +
      wzCards("picky", [["tour", `Show me around <span class="tag">Strongly recommended</span>`, "The cards, then the pick.", ["Good call. I'll keep it short.", "yay"]], ["btn", "Just the button", "No cards. The pick is there if I need it.", ["I'll be up top, minding my own business.", "wink"]], ["off", "No thanks", "You can turn Picky on later, in Options.", ["Ouch. I'll see you through this part, then I'm gone.", "smirk"]]], pickyMode()) + `<p class="hint" style="margin-top:12px">Light or dark? It matches your phone. Change it any time in More, Options.</p>`,
    next() { const v = wzVal("picky") || "tour"; D.settings.pickyOff = v === "off"; D.settings.pickyBtn = v === "btn"; suKeep(); } },
  { id: "cal", title: "Where are your gigs written down now?", say: ["No wrong answers. I've seen setlists with phone numbers on them.", "hi"],
    body: () => wzCards("cal", [["apple", "My iPhone calendar", "", ["We can pull those in at the end. No retyping.", "yay"]], ["google", "Google Calendar", "", ["We can pull those in at the end. No retyping.", "yay"]], ["paper", "On paper, or in my head", "", ["Let's get them out of there while they're still in there.", "smirk"]], ["other", "Somewhere else, or all over", "", ["That's why we're here.", "hi"]]], SU().cal),
    next() { const v = wzVal("cal"); if (!v) return "Pick the place with the most gigs in it."; SU().cal = v; suKeep(); } },
  { id: "you", title: "Who are you?", say: ["Your name is all I need. The rest helps when you send an invoice.", "hi"],
    body: () => { const s = D.settings, m = suMe();
      return field("First name", input("su_name", s.name, 'autocomplete="given-name" enterkeyhint="done"')) + `<label class="f"><span>What do you play?</span></label>${wzChips("inst", [...new Set([...INSTRUMENTS, ...m.inst])], m.inst)}` +
        `<details class="wz-more"${s.business || s.venmo || s.phone ? " open" : ""}><summary>Add how you get paid</summary><p class="hint" style="margin:0 4px">This goes on your invoices. It can wait until you send one.</p>${field("Name on your solo invoices", input("su_business", s.business, 'placeholder="Your full name or stage name" autocomplete="name"'))}<div class="f2">${field("Phone", input("su_phone", s.phone, 'type="tel" autocomplete="tel"'))}${field("Venmo", input("su_venmo", s.venmo, 'placeholder="@you" autocapitalize="off" autocorrect="off"'))}</div>${field("Email", input("su_email", s.email, 'type="email" autocomplete="email" autocapitalize="off"'))}</details>`; },
    next() {
      const n = val("su_name"); if (!n) return "I need something to call you. A first name is plenty.";
      const s = D.settings, m = suMe(), was = s.name; s.name = n; ["business", "phone", "venmo", "email"].forEach(k => s[k] = val("su_" + k));
      if (m) { if (["Me", "You", was, ""].includes(m.name)) m.name = n; m.inst = wzVals("inst"); }
      suKeep(); } },
  { id: "bands", title: "Who do you play with?", sub: "Each band gets its own card. A duo counts.",
    say: ["Start with the one you gig with most. First names are fine.", "hi"],
    body: () => `<div id="su_bands"></div><button type="button" class="btn2 wz-big" id="su_bandmore" onclick="suBandMore()">+ Add another band</button>${suHad("bands")}`,
    after() { suBandLoad(); suBandDraw(); }, has: () => !!(suOld("bands").length || SB.some(b => b.name || b.people.length) || val("su_band") || val("su_person")),
    next: () => suBandKeep() },
  { id: "clients", title: "Who books you the most?", sub: "A client is whoever pays you: a bar, an agency, a planner, a friend with a backyard.",
    say: ["Think of the last few people who paid you. Three to five is plenty.", "think"],
    body: () => qBox("su_client", "Corner Tap", "suClient", "Client's name", "Add client") + `<div id="su_clients"></div>${suHad("clients")}`,
    after: suClientDraw, has: () => !!(suMine("clients").length || val("su_client")),
    next() { suClient(1); } },
  { id: "venues", title: "Where do they book you?", when: () => inMode("venues") && D.clients.length > 0, sub: "Tap a client and add the places you play for them.",
    say: ["A bar usually has one place: itself. An agency might send you to ten.", "think"],
    body: () => `<div id="su_vc"></div>`, after: suVenueDraw, has: () => suMine("venues").length > 0 || D.clients.some(c => (c.venueIds || []).length) },
  { id: "end", title: "That's the important stuff", say: ["That's the 20% that does 80% of the work. The rest fills in as you go.", "yay"],
    body: () => { const r = (id, k, v) => `<button class="row" onclick="wizGo('${id}',true)"><div class="grow"><div class="t2">${k}</div><div class="t1" style="overflow-wrap:anywhere">${v}</div></div>${ICON.chev}</button>`, names = (k, none) => { const l = suMine(k).concat(suOld(k)); return l.length ? esc(l.slice(0, 4).map(x => x.name).join(", ")) + (l.length > 4 ? ` and ${l.length - 4} more` : "") : none; };
      return `<div class="card">${r("you", "You", esc([D.settings.name, suMe().inst.join(", ")].filter(Boolean).join(", ")))}${r("bands", "Bands", names("bands", "None yet"))}${r("clients", "Clients", names("clients", "None yet"))}${inMode("venues") ? r("venues", "Venues", names("venues", "None yet")) : ""}</div><p class="hint wz-note">${["apple", "google"].includes(SU().cal) ? "Next: your gigs. You can bring them in from your calendar." : "Next: your first gig."}</p>`; } },
  { id: "tour", when: () => !D.settings.pickyOff, title: "Want me to show you around?", go: "Let's go", say: ["You can quit any time, and I'm always at the top of the page. Tap me and I'll show you around that page.", "wink"],
    body: () => wzCards("tour", [["full", `The full tour <span class="tag">Strongly recommended</span>`, "Two minutes. I say what to tap, you tap it.", ["That's the one. It sticks better when you do the tapping.", "yay"]], ["quick", "A quick look", "Thirty seconds. I do the tapping.", ["Fast version. Keep up.", "smirk"]], ["no", "I'll find my own way", "The tours stay in More, Options.", ["Respect. You know where to find me.", "wink"]]], "full"),
    next() { SUT = wzVal("tour"); } },
];
let SUT = "";   // the tour picked on the last step
// ---- Bands: one card each. The one you're on is open; the others fold up to a line you can tap to reopen. ----
let SB = [], SBO = 0;   // [{ id?, name, people: [names] }], and which one is open
function suBandLoad() { SB = suMine("bands").map(b => ({ id: b.id, name: b.name, people: ((b.lineups[0] || {}).members || []).map(mus).filter(m => m && !m.me).map(m => m.name) })); if (!SB.length) SB = [{ name: "", people: [] }]; SBO = SB.length - 1; }
function suBandDraw() {
  $("#su_bands").innerHTML = SB.map((b, i) => i !== SBO
    ? `<button type="button" class="card su-bc" onclick="suBandOpen(${i})"><span class="grow"><span class="t1 ell">${esc(b.name || "No name yet")}</span><span class="t2 ell">${esc(["You", ...b.people].join(", "))}</span></span><span class="lnk" style="padding:0">Edit</span></button>`
    : `<div class="card pad su-b">${field("Band name", `<input id="su_band" value="${esc(b.name)}" class="in" data-name autocapitalize="words" autocomplete="off" enterkeyhint="done" placeholder="The Night Owls">`)}<label class="f"><span>Who else is in it?</span></label><div id="su_people"></div>${qBox("su_person", "First name", "suPerson", "Band member's name", "Add band member")}${SB.length > 1 || b.id ? `<button type="button" class="lnk danger" style="padding:14px 4px 0" onclick="suBandDrop()">Remove this band</button>` : ""}</div>`).join("");
  suPeople(); wizFoot();
}
function suPeople() { const p = SB[SBO].people; $("#su_people").innerHTML = `<div class="wz-tags"><span class="chip on">You</span>${p.map((n, i) => `<button type="button" class="chip" onclick="suBandRead();SB[SBO].people.splice(${i},1);suPeople()" aria-label="Remove ${esc(n)}">${esc(n)} ✕</button>`).join("")}</div>`; }
function suBandRead() { const b = SB[SBO]; if (!b || !has("su_band")) return; b.name = val("su_band"); qRead("su_person").forEach(n => { if (!b.people.some(p => plain(p) === plain(n))) b.people.push(n); }); }
// The typing box itself is never redrawn here, so the keyboard stays up for the next name.
function suPerson() { suBandRead(); suPeople(); wizFoot(); }
function suBandOpen(i) { suBandRead(); SBO = i; suBandDraw(); }
function suBandDrop() { const b = SB.splice(SBO, 1)[0]; if (b.id && !suDrop("bands", b.id, 1)) SB.splice(SBO, 0, b); if (!SB.length) SB = [{ name: "", people: [] }]; SBO = SB.length - 1; suBandDraw(); }
function suBandMore() {
  const no = suBandKeep(); if (no) return void wizSay(no, "think"); if (!SB[SBO].name) return void wizSay("Name this one first, then add the next.", "think");
  SB.push({ name: "", people: [] }); SBO = SB.length - 1; suBandDraw(); wizSay(`${esc(SB[SBO - 1].name)} is in. Who's next?`, "yay"); centerOn("su_band");
}
// Puts every named band into the app (an even split; the band's page changes it). Returns what's wrong, if anything.
function suBandKeep() {
  suBandRead(); const s = SU(), names = new Set();
  for (const [i, b] of SB.entries()) {
    if (!b.name) { if (!b.people.length) continue; SBO = i; suBandDraw(); return "What's this band called? Your own names work: “Sam and Derek”."; }
    if (names.has(plain(b.name)) || D.bands.some(x => x.id !== b.id && !SB.some(y => y.id === x.id) && plain(x.name) === plain(b.name))) { SBO = i; suBandDraw(); return `${esc(b.name)} is already in here.`; } names.add(plain(b.name));
  }
  SB.filter(b => b.name).forEach(b => {
    const ids = [suMe().id, ...b.people.map(n => { let m = D.musicians.find(x => plain(x.name) === plain(n)); if (!m) { m = { id: "m_" + uid(), name: n, roles: ["player"], inst: [], note: "", phone: "", email: "" }; D.musicians.push(m); s.made.musicians.push(m.id); } return m.id; })], lu = LU_NAMES[ids.length] || ids.length + "-piece";
    let x = b.id && band(b.id);
    if (!x) { x = { id: "b_" + uid(), rules: [{ id: "r_" + uid(), min: "", max: "", top: [], rest: "even" }], lineups: [{ id: "l_" + uid() }], backups: [] }; D.bands.push(x); s.made.bands.push(x.id); b.id = x.id; }
    x.name = x.invoiceAs = b.name; Object.assign(x.lineups[0], { name: lu, members: ids });
  });
  suTidyPeople(); suKeep();
}
// Someone added in here who isn't in any band any more goes again.
function suTidyPeople() { const m = SU().made; const inBand = id => D.bands.some(b => b.lineups.some(l => l.members.includes(id)) || (b.backups || []).some(p => p.ids.includes(id))); D.musicians = D.musicians.filter(x => !m.musicians.includes(x.id) || inBand(x.id)); m.musicians = m.musicians.filter(inBand); }
// ---- Clients ----
function suClientDraw() { $("#su_clients").innerHTML = suMine("clients").length ? `<div class="card" style="margin-top:12px">${suMine("clients").map(c => qRow(c.name, "", `suDrop('clients','${c.id}')`)).join("")}</div>` : ""; wizFoot(); }
function suClient(quiet) {
  const had = suMine("clients").length;
  qRead("su_client").forEach(n => { if (D.clients.some(c => plain(c.name) === plain(n))) return quiet || toast(`${n} is already in here`); const c = { id: "c_" + uid(), name: n, kind: "", city: "", contacts: [], notes: "", autoInvoice: false }; D.clients.push(c); SU().made.clients.push(c.id); });
  const n = suMine("clients").length; if (n === had || quiet) return quiet || suClientDraw();
  suKeep(); suClientDraw();
  if (n >= 5) wizSay("That's plenty. The one-offs will show up on their own.", "yay"); else if (n >= 3) wizSay("Good. That's probably most of your gigs already.", "yay"); else wizSay("Who else calls you back?", "hi");
}
// ---- Venues: a client's places, in a pop-up. A place two clients book is one venue, attached to both. ----
const suPlaces = c => (c.venueIds || []).map(venue).filter(Boolean);
function suVenueDraw() {
  const cs = suMine("clients").concat(suOld("clients")), l = SV.all ? cs : cs.slice(0, STEP);
  $("#su_vc").innerHTML = `<div class="card">${l.map(c => { const v = suPlaces(c); return `<button type="button" class="row" onclick="suVenuePop('${c.id}')"><div class="grow"><div class="t1 ell">${esc(c.name)}</div><div class="t2 ell">${v.length ? esc(v.map(x => x.name).join(", ")) : "No venues yet"}</div></div>${v.length ? `<b class="num">${v.length}</b>` : ""}${ICON.chev}</button>`; }).join("")}</div>${l.length < cs.length ? `<button type="button" class="btn2 gomore" onclick="SV.all=true;suVenueDraw()">Show all ${cs.length}</button>` : ""}`; wizFoot();
}
let SV = { id: "", all: false, txt: "" };
function suVenuePop(id) {
  SV.id = id; SV.txt = ""; const c = client(id);
  // Closed with a name still in the box: it counts, like everywhere in here.
  const o = pushSheet(shead(esc(c.name), `<button class="back" onclick="closeTop()">Done</button>`) + `<p class="hint" style="margin:0 4px 12px">The places you play for them. Just the names for now: we'll ask for details like the address later.</p><div id="sv_list"></div>${qBox("su_venue", "Name of the place", "suVenue", "Venue's name", "Add venue")}`);
  o.addEventListener("input", e => { if (e.target.id === "su_venue") SV.txt = e.target.value; }); o.dismiss = () => { if (SV.txt.trim()) suVenueAdd(SV.txt.split(/[,\n]+/).map(x => nameCase(x.trim())).filter(Boolean)); SV.txt = ""; if ($("#su_vc")) suVenueDraw(); };
  suVenueList();
}
function suVenueList() { const l = suPlaces(client(SV.id)); $("#sv_list").innerHTML = l.length ? `<div class="card" style="margin-bottom:12px">${l.map(v => qRow(v.name, "", `suVenueOff('${v.id}')`)).join("")}</div>` : `<div class="card" style="margin-bottom:12px">${empty("No venues yet")}</div>`; }
function suVenueAdd(names) { const c = client(SV.id); names.forEach(n => { let v = D.venues.find(x => plain(x.name) === plain(n)); if (!v) { v = newVenue({ name: n }); D.venues.push(v); SU().made.venues.push(v.id); } if (!(c.venueIds || []).includes(v.id)) c.venueIds = [...(c.venueIds || []), v.id]; }); suKeep(); }
function suVenue() { suVenueAdd(qRead("su_venue")); SV.txt = ""; suVenueList(); }
// Off this client. The venue itself goes too if it was added in here and nobody else has it.
function suVenueOff(id) { const c = client(SV.id); c.venueIds = c.venueIds.filter(i => i !== id); if (SU().made.venues.includes(id) && !D.clients.some(x => (x.venueIds || []).includes(id)) && !D.gigs.some(g => g.venueId === id)) suDrop("venues", id, 1); suKeep(); suVenueList(); }
// Take back something added in here (never anything that was in the app before, or that a gig uses).
function suDrop(k, id, quiet) {
  if (D.gigs.some(g => g.clientId === id || g.venueId === id || g.act === id)) return void toast("A gig uses this one, so it stays");
  D[k] = D[k].filter(x => x.id !== id); if (k === "bands") suTidyPeople();
  if (k === "venues") D.clients.forEach(c => { if (c.venueIds) c.venueIds = c.venueIds.filter(i => i !== id); });
  const s = SU(); s.made[k] = s.made[k].filter(i => i !== id); suKeep(); if (!quiet) suClientDraw(); return true;
}
// ---- Ways around it ----
function suSample() { wizClose(); D = sample(); save(); tab("home"); }
async function suFromSample() { if (signedIn()) return startFresh(); D = leaveSample(D) || blank(); try { localStorage.removeItem(TIPS_KEY); } catch (e) {} save(); setupOpen(true); }
// Signed in from the first screen: an account with things in it means there's nothing to set up.
function suSignedIn() { if (WZ && WZ.def.id === "setup" && (D.gigs.length || !setupDue())) { wizClose(); if (D.setup) D.setup.done = D.setup.done || today(); save(); tab("home"); } else if (WZ) wizGo(WZ.id); else if (setupDue() && !$("#sheet").innerHTML) setupOpen(); }

// ---- No gigs yet: what Home and the Gigs tab show ----
function firstGig() {
  // Calendar already read: sorting it is the next step, and this card stays until there's a gig.
  const wait = (CALQ || []).length;
  if (wait) return `<div class="card fgig"><h2>Nothing here yet</h2><p>${plural(wait, "calendar event")} waiting to be sorted.</p>${pickySays("Your calendar's in. Tell me which ones are gigs and this fills up.", "yay")}<div class="btns tall"><button class="btn" onclick="calSort()">Sort my calendar</button><button class="btn2" onclick="gigForm()">Add a gig by hand</button></div></div>`;
  const cal = (D.setup || {}).cal, imp = cal !== "paper", add = `<button class="btn${imp && cal ? "2" : ""}" onclick="gigForm()">Add your first gig</button>`, bring = `<button class="btn${imp && cal ? "" : "2"}" onclick="calStart()">Bring in my calendar</button>`;
  return `<div class="card fgig"><h2>Nothing here yet</h2><p>${cal === "paper" ? "Start with the next gig you have to show up for." : "Add your first gig, or bring in the ones you have."}</p>${pickySays(cal === "paper" && !PREVIEW ? "Add them here one at a time. If some are in your phone's calendar, our AI can pull those in for you." : PREVIEW ? "You can add your gigs here one at a time, or bring in a calendar file." : "You can add your gigs here one at a time. Or get a head start: our AI tool reads your calendar and sorts out the gigs.", "hi")}<div class="btns tall">${imp && cal ? bring + add : add + bring}</div></div>`;
}
const setupRow = () => D.setup && !D.setup.done ? `<div class="card" style="margin-bottom:14px"><div class="row">${picky("hi", 40)}<div class="grow"><div class="t1">Finish setting up</div><div class="t2">Your answers so far are saved</div></div><button class="btn sm" onclick="setupOpen()">Continue</button></div></div>` : "";

// ---- Bring in your calendar: one place that walks you through account → link → sort, whichever of them is left ----
function calStart() {
  if (PREVIEW) return void pushSheet(shead("Bring in your calendar") + pickySays("This is the preview, so I can't link your calendar. I can read a calendar file, though.", "hi") + `<p class="hint" style="margin:14px 4px">On a Mac: open Calendar, click your gigs calendar, then File, Export, Export. Send the file to your phone.</p><label class="btn" style="width:100%;cursor:pointer">Pick a calendar file<input type="file" accept=".ics,text/calendar" style="display:none" onchange="importICS(this.files[0]);this.value=''"></label>`);
  const inn = signedIn(), urls = SYNC.calUrls || [], g = (D.setup || {}).cal === "google", at = !inn ? 0 : !urls.length ? 1 : 2;
  const step = (i, t, body) => `<li class="${i < at ? "ok" : i === at ? "now" : ""}"${i === at ? ' aria-current="step"' : ""}><b class="n">${i < at ? ICON.check : i + 1}</b><div class="grow"><div class="t1">${t}</div>${i === at ? body : ""}</div></li>`;
  const how = { a: `<p>On your iPhone:</p><ol><li>Open Calendar and tap <b>Calendars</b> at the bottom</li><li>Tap the ⓘ next to the calendar with your gigs</li><li>Turn on <b>Public Calendar</b></li><li>Tap <b>Share Link</b>, then <b>Copy</b></li></ol>`, g: `<p>This one needs a computer:</p><ol><li>Open calendar.google.com, then Settings</li><li>Click the calendar with your gigs, on the left</li><li>Scroll to <b>Integrate calendar</b></li><li>Copy the <b>Secret address in iCal format</b> and send it to your phone</li></ol>` };
  const html = shead("Bring in your calendar") + `<div id="calstart">${pickySays(["We only read it. Nothing in your calendar gets changed or deleted.", "Copy the link, come back here, paste it.", "Linked. The AI checks what's a gig and asks you about the rest."][at], at === 2 ? "yay" : "hi")}
    <ol class="csteps">${step(0, "Make an account", `<p>It reads the calendar for you, and keeps your gigs safe if you lose your phone.</p><div class="btns"><button class="btn" onclick="pushSheet();accountSheet('up')">Create account</button><button class="btn2" onclick="pushSheet();accountSheet('in')">Sign in</button></div>`)}
    ${step(1, "Link your calendar", `<div class="seg" style="margin:8px 0">${[["a", "iPhone"], ["g", "Google"]].map(([k, l]) => `<button class="${(k === "g") === g ? "on" : ""}" onclick="[...this.parentNode.children].forEach(b=>b.classList.toggle('on',b===this));$('#cs_a').hidden=${k === "g"};$('#cs_g').hidden=${k !== "g"}">${l}</button>`).join("")}</div><div id="cs_a"${g ? " hidden" : ""}>${how.a}</div><div id="cs_g"${g ? "" : " hidden"}>${how.g}</div>${CAL_NOTE}${field("Paste the link", input("cs_new", "", 'placeholder="webcal://…" autocapitalize="off" autocorrect="off" type="url"'))}<button class="btn" style="width:100%;margin-top:10px" onclick="addCal('cs_new')">Link it</button>`)}
    ${step(2, "Sort the gigs from the rest", `<p>The ones that match your clients, venues and bands fill themselves in.</p><button class="btn" style="width:100%" onclick="checkCalendars(true)">Sort my calendar</button>`)}</ol>
    ${at < 2 ? `<label class="lnk" style="display:block;cursor:pointer;padding:12px 4px">Have a calendar file (.ics)? Use that instead<input type="file" accept=".ics,text/calendar" style="display:none" onchange="importICS(this.files[0]);this.value=''"></label>` : ""}</div>`;
  $("#calstart") ? openSheet(html) : pushSheet(html);
}
