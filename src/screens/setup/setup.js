// The startup wizard: a few questions, then you, your bands, your clients, your venues, and off to the Gigs tab.
// The 80/20 rule runs all of it: names of the regulars now, everything else later (or never). Nothing here uses the AI.
// D.setup = { at: the step you're on, put: closed early (Home offers to pick it back up), done: date, cal: where your gigs
// live now, made: {clients, venues, bands: ids added in here, so they can be removed in here} }.
const SU = () => { const s = D.setup = D.setup || {}; s.made = s.made || {}; ["clients", "venues", "bands"].forEach(k => s.made[k] = s.made[k] || []); return s; };
const suKeep = () => { store(JSON.stringify(D)); schedulePush(); };
const suMine = k => D[k].filter(x => SU().made[k].includes(x.id)), suOld = k => D[k].filter(x => !SU().made[k].includes(x.id));
const suMe = () => D.musicians.find(m => m.me) || D.musicians[0];
const plural = (n, w) => `${n} ${w}${n === 1 ? "" : "s"}`;
// What was already in the app before this run (running setup again): counted, not listed out.
const suHad = (k, w) => { const l = suOld(k); return l.length ? `<p class="hint" style="margin:14px 6px 0">Already in the app: ${esc(l.slice(0, 3).map(x => x.name).join(", "))}${l.length > 3 ? ` and ${l.length - 3} more` : ""}.</p>` : ""; };

function setupOpen(fromTop) {
  const s = SU(); delete s.put; if (fromTop) delete s.at; SB = { name: "", people: [] };
  wizOpen({ id: "setup", laterL: "Later", steps: SETUP, at: id => { SU().at = id; suKeep(); },
    later() { SU().put = 1; save(); tab("home"); toast("Saved. Pick it back up from Home"); },
    done() { const s = SU(); s.done = today(); delete s.at; delete s.put; delete s.made; save(); tab("gigs"); } }, s.at);
}
// Only a brand-new, unfinished setup opens by itself. Older data has no D.setup at all.
const setupDue = () => !!D.setup && !D.setup.done && !D.setup.put;

let SB = { name: "", people: [] };   // the band being typed
const SETUP = [
  { id: "hello", title: "First, a few questions about your music business", go: "Let's go",
    say: ["Hi, I'm Picky. I'm a guitar pick, and I'm the help around here.", "hi"],
    body: () => `<ul class="wz-pts"><li><b>About five minutes.</b> Most of it is tapping.</li><li><b>Regulars first.</b> A few names cover most of your gigs. The rest can wait.</li><li><b>Skip anything.</b> It all has a home in the app, and you can change every answer.</li></ul>
      ${signedIn() ? "" : `<button class="btn2 wz-alt" onclick="pushSheet();accountSheet('in')">I already have an account</button>`}${D.gigs.length || signedIn() ? "" : `<button class="lnk wz-alt" onclick="suSample()">Just looking? Try it with made-up gigs</button>`}` },
  { id: "plays", title: "How do you usually play?", say: ["Closest one wins. You can change it later.", "hi"],
    body: () => wzCards("plays", [["solo", "Solo", "Just me", ["All the glory, all the gear to carry.", "smirk"]], ["band", "With a band or duo", "The same people most of the time", ["Good. Someone to split the driving.", "hi"]], ["hired", "Whoever calls me", "Hired gun, subbing, filling in", ["Have bass, will travel.", "smirk"]], ["mix", "More than one of these", "It depends on the week", ["Welcome to being a working musician.", "yay"]]], D.settings.plays),
    next() { const v = wzVal("plays"); if (!v) return "Tap whichever is closest. None of them is a commitment."; D.settings.plays = v; suKeep(); } },
  { id: "level", title: "How much do you want to keep track of?", say: ["Both do the job. One of them just asks more questions.", "think"],
    body: () => wzCards("level", [["simple", "Drummer Mode", "For those who need things a little more… simple. The gig, the client, the pay.", ["Gig. Client. Pay. I'll type slowly.", "smirk"]], ["advanced", "Manager Mode", "All the details. Venues, pay splits, invoices, who's late, who's worth calling back.", ["Oh, we're going to get along.", "yay"]]], D.settings.level) + `<p class="hint wz-note">You can switch any time in Settings. While the app is being built, both show everything.</p>`,
    next() { const v = wzVal("level"); if (!v) return "Not sure? Go with Manager Mode. You can skip whatever you don't need."; D.settings.level = v; suKeep(); } },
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
  { id: "bands", title: "Who do you play with?", when: playsInBand, sub: "A duo counts as a band.",
    say: ["Start with the one you gig with most. First names are fine.", "hi"],
    body: () => `<div id="su_bands"></div>${field("Band name", `<input id="su_band" value="${esc(SB.name)}" class="in" data-name autocapitalize="words" autocomplete="off" enterkeyhint="done">`)}<label class="f" style="margin-bottom:-4px"><span>Who else is in it?</span></label>${qBox("su_person", "Sam, Derek", "suPerson", "Bandmate's name")}<div id="su_people"></div><button class="lnk" id="su_bandmore" onclick="suBandSave(1)">+ Add another band</button>`,
    after: suBandDraw, has: () => !!(suMine("bands").length || suOld("bands").length || val("su_band") || SB.people.length || val("su_person")),
    next() { return suBandSave(); } },
  { id: "clients", title: "Who books you the most?", sub: "A client is whoever pays you: a bar, an agency, a planner, a friend with a backyard.",
    say: ["Think of the last few people who paid you. Three to five is plenty.", "think"],
    body: () => qBox("su_client", "Corner Tap", "suClient", "Client's name") + `<div id="su_clients"></div>${suHad("clients")}`,
    after: suClientDraw, has: () => !!(suMine("clients").length || val("su_client")),
    next() { suClient(1); } },
  { id: "venues", title: "Where do you play?", when: () => inMode("venues"), sub: "Attach each place to the client who books you there. Your calendar gigs then sort themselves better.",
    say: ["A bar is usually both: the client and the place. An agency isn't.", "think"],
    body: () => { const cs = suMine("clients").concat(suOld("clients").slice(0, Math.max(0, 6 - suMine("clients").length)));
      return (cs.length ? `<label class="f"><span>You also play at their place</span></label><div class="card">${cs.map(c => `<label class="check"><input type="checkbox" value="${c.id}" ${suOwnVenue(c) ? "checked" : ""} onchange="suSame(this)"><div class="grow t1">${esc(c.name)}</div></label>`).join("")}</div>` : "") +
        `<label class="f" style="margin-bottom:-4px"><span>${cs.length ? "Anywhere else" : "Places you play"}</span></label>${qBox("su_venue", "Lakeside Inn", "suVenue", "Venue's name")}<div id="su_venues"></div>`; },
    after: suVenueDraw, has: () => !!(suMine("venues").length || val("su_venue") || document.querySelector("#wiz .check input:checked")),
    next() { suVenue(1); } },
  { id: "end", title: "That's the important stuff", go: "Go to my gigs", say: ["That's the 20% that does 80% of the work. The rest fills in as you go.", "yay"],
    body: () => { const r = (id, k, v) => `<button class="row" onclick="wizGo('${id}',true)"><div class="grow"><div class="t2">${k}</div><div class="t1" style="overflow-wrap:anywhere">${v}</div></div>${ICON.chev}</button>`, names = (k, none) => { const l = suMine(k).concat(suOld(k)); return l.length ? esc(l.slice(0, 4).map(x => x.name).join(", ")) + (l.length > 4 ? ` and ${l.length - 4} more` : "") : none; };
      return `<div class="card">${r("you", "You", esc([D.settings.name, suMe().inst.join(", ")].filter(Boolean).join(", ")))}${playsInBand() ? r("bands", "Bands", names("bands", "None yet")) : ""}${r("clients", "Clients", names("clients", "None yet"))}${inMode("venues") ? r("venues", "Venues", names("venues", "None yet")) : ""}</div><p class="hint wz-note">${["apple", "google"].includes(SU().cal) ? "Next: your gigs. You can bring them in from your calendar." : "Next: your first gig."}</p>`; } },
];
// ---- Bands ----
function suBandDraw() {
  $("#su_bands").innerHTML = suMine("bands").length ? `<div class="card" style="margin-bottom:6px">${suMine("bands").map(b => qRow(b.name, esc((b.lineups[0] || { members: [] }).members.map(id => (mus(id) || {}).me ? "you" : (mus(id) || {}).name).join(", ")), `suDrop('bands','${b.id}')`)).join("")}</div>` : suHad("bands");
  $("#su_people").innerHTML = SB.people.length ? `<div class="wz-tags">${SB.people.map((p, i) => `<button type="button" class="chip" onclick="SB.people.splice(${i},1);suBandDraw()" aria-label="Remove ${esc(p)}">${esc(p)} ✕</button>`).join("")}</div>` : "";
  wizFoot();
}
function suPerson() { qRead("su_person").forEach(n => { if (!SB.people.some(p => plain(p) === plain(n))) SB.people.push(n); }); suBandDraw(); }
// Keeps the band that's typed in (an even split; the band's page changes it). more = and start another.
function suBandSave(more) {
  suPerson(); SB.name = val("su_band");
  if (!SB.name) { if (SB.people.length) return more ? void wizSay("What's this band called?", "think") : "What's this band called? Your own names work: “Sam and Derek”."; if (more) wizSay("Type the band's name first.", "think"); return; }
  if (D.bands.some(b => plain(b.name) === plain(SB.name))) { if (more) return void wizSay(`${esc(SB.name)} is already in here.`, "think"); SB = { name: "", people: [] }; return; }
  const ids = [suMe().id, ...SB.people.map(n => { let m = D.musicians.find(x => plain(x.name) === plain(n)); if (!m) { m = { id: "m_" + uid(), name: n, roles: ["player"], inst: [], note: "", phone: "", email: "" }; D.musicians.push(m); } return m.id; })];
  const b = { id: "b_" + uid(), name: SB.name, invoiceAs: SB.name, rules: [{ id: "r_" + uid(), min: "", max: "", top: [], rest: "even" }], lineups: [{ id: "l_" + uid(), name: LU_NAMES[ids.length] || ids.length + "-piece", members: ids }], backups: [] };
  D.bands.push(b); SU().made.bands.push(b.id); suKeep(); SB = { name: "", people: [] };
  if (more) { $("#su_band").value = ""; suBandDraw(); wizSay(`${esc(b.name)} is in. Who else?`, "yay"); }
}
// ---- Clients ----
function suClientDraw() { $("#su_clients").innerHTML = suMine("clients").length ? `<div class="card" style="margin-top:12px">${suMine("clients").map(c => qRow(c.name, "", `suDrop('clients','${c.id}')`)).join("")}</div>` : ""; wizFoot(); }
function suClient(quiet) {
  const had = suMine("clients").length;
  qRead("su_client").forEach(n => { if (D.clients.some(c => plain(c.name) === plain(n))) return quiet || toast(`${n} is already in here`); const c = { id: "c_" + uid(), name: n, kind: "", city: "", contacts: [], notes: "", autoInvoice: false }; D.clients.push(c); SU().made.clients.push(c.id); });
  const n = suMine("clients").length; if (n === had || quiet) return quiet || suClientDraw();
  suKeep(); suClientDraw();
  if (n >= 5) wizSay("That's plenty. The one-offs will show up on their own.", "yay"); else if (n >= 3) wizSay("Good. That's probably most of your gigs already.", "yay"); else wizSay("Who else calls you back?", "hi");
}
// ---- Venues ----
const suOwnVenue = c => D.venues.find(v => plain(v.name) === plain(c.name) && (c.venueIds || []).includes(v.id));
function suLink(c, v) { if (c && !(c.venueIds || []).includes(v.id)) c.venueIds = [...(c.venueIds || []), v.id]; }
function suSame(box) {
  const c = client(box.value); if (!c) return;
  if (box.checked) { let v = D.venues.find(x => plain(x.name) === plain(c.name)); if (!v) { v = newVenue({ name: c.name }); D.venues.push(v); SU().made.venues.push(v.id); } suLink(c, v); }
  else { const v = suOwnVenue(c); if (v) { c.venueIds = c.venueIds.filter(i => i !== v.id); if (SU().made.venues.includes(v.id)) suDrop("venues", v.id, 1); } }
  suKeep(); suVenueDraw();
}
function suVenue(quiet) {
  let n = 0;
  qRead("su_venue").forEach(x => { if (D.venues.some(v => plain(v.name) === plain(x))) return quiet || toast(`${x} is already in here`); const v = newVenue({ name: x }); D.venues.push(v); SU().made.venues.push(v.id); n++; });
  suKeep(); if (quiet) return; suVenueDraw(); if (n && D.clients.length) wizSay("Got it. Now who books you there?", "hi");
}
// The picker on a venue's own row: who books you there.
function suBooker(vid, cid) { D.clients.forEach(c => { if (c.venueIds) c.venueIds = c.venueIds.filter(i => i !== vid); }); suLink(client(cid), venue(vid)); suKeep(); }
function suVenueDraw() {
  const l = suMine("venues").filter(v => !D.clients.some(c => suOwnVenue(c) === v));
  const cs = D.clients.slice().sort((a, b) => a.name.localeCompare(b.name));
  $("#su_venues").innerHTML = l.length ? `<div class="card" style="margin-top:12px">${l.map(v => { const c = cs.find(c => (c.venueIds || []).includes(v.id)); return `<div class="su-v">${qRow(v.name, "", `suDrop('venues','${v.id}')`)}${cs.length ? `<label class="f"><span>Who books you there?</span>${select("su_b_" + v.id, [["", "Not sure yet"], ...cs.map(x => [x.id, x.name])], c ? c.id : "", `onchange="suBooker('${v.id}',this.value)"`)}</label>` : ""}</div>`; }).join("")}</div>` : ""; wizFoot();
}
// Take back something added in here (never anything that was in the app before, or that a gig uses).
function suDrop(k, id, quiet) {
  if (D.gigs.some(g => g.clientId === id || g.venueId === id || g.act === id)) return toast("A gig uses this one, so it stays");
  if (k === "bands") { const b = band(id), mine = new Set(b.lineups.flatMap(l => l.members)); D.bands = D.bands.filter(x => x !== b); D.musicians = D.musicians.filter(m => m.me || !mine.has(m.id) || m.phone || m.email || m.note || m.inst.length || D.bands.some(x => x.lineups.some(l => l.members.includes(m.id)) || (x.backups || []).some(p => p.ids.includes(m.id)))); }
  else D[k] = D[k].filter(x => x.id !== id);
  if (k === "venues") D.clients.forEach(c => { if (c.venueIds) c.venueIds = c.venueIds.filter(i => i !== id); });
  const s = SU(); s.made[k] = s.made[k].filter(i => i !== id); suKeep(); if (!quiet) ({ bands: suBandDraw, clients: suClientDraw, venues: suVenueDraw })[k]();
}
// ---- Ways around it ----
function suSample() { wizClose(); D = sample(); save(); tab("home"); }
async function suFromSample() { if (signedIn()) return startFresh(); D = leaveSample(D) || blank(); try { localStorage.removeItem(TIPS_KEY); } catch (e) {} save(); setupOpen(true); }
// Signed in from the first screen: an account with things in it means there's nothing to set up.
function suSignedIn() { if (WZ && WZ.def.id === "setup" && (D.gigs.length || !setupDue())) { wizClose(); if (D.setup) D.setup.done = D.setup.done || today(); save(); tab("home"); } else if (WZ) wizGo(WZ.id); else if (setupDue() && !$("#sheet").innerHTML) setupOpen(); }

// ---- No gigs yet: what Home and the Gigs tab show ----
function firstGig() {
  const cal = (D.setup || {}).cal, imp = cal !== "paper", add = `<button class="btn${imp && cal ? "2" : ""}" onclick="gigForm()">Add your first gig</button>`, bring = `<button class="btn${imp && cal ? "" : "2"}" onclick="calStart()">Bring in my calendar</button>`;
  return `<div class="card fgig"><h2>Nothing here yet</h2><p>${cal === "paper" ? "Start with the next gig you have to show up for." : "Add your first gig, or bring in the ones you have."}</p>${pickySays(cal === "paper" ? "Add them here one at a time. If some are in your phone's calendar, our AI can pull those in for you." : "You can add your gigs here one at a time. Or get a head start: our AI tool reads your calendar and sorts out the gigs.", "hi")}<div class="btns tall">${imp && cal ? bring + add : add + bring}</div></div>`;
}
const setupRow = () => D.setup && !D.setup.done ? `<div class="card" style="margin-bottom:14px"><div class="row">${picky("hi", 40)}<div class="grow"><div class="t1">Finish setting up</div><div class="t2">Your answers so far are saved</div></div><button class="btn sm" onclick="setupOpen()">Continue</button></div></div>` : "";

// ---- Bring in your calendar: one place that walks you through account → link → sort, whichever of them is left ----
function calStart() {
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
