// The Frankenstein: "Your call" (rival B) is the skeleton; the fast paths come from "Tonight" (rival A); the rest is fixes
// for what the blind testers tripped on in all three. Everything in this folder is fk_. It calls ra_ and rb_ helpers freely.
//
// Adding a gig: A's one box ("say it like you'd text it"), with three things the testers asked for:
//  - a name left over after the day, time, place and pay is who booked it ("Gus Tanner this Saturday 9 to 12 at the Rusty Nail, 150");
//  - "duo with Tess" picks the lineup, and the tile says who's in it before you save;
//  - the tile reads "Booked by", not "Client", and tiles for things you don't track aren't there (rb_on).
let FK_A = null;   // { text, fix: {what you changed by hand}, open }
const fk_low = s => " " + String(s || "").normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase().replace(/[^a-z0-9]+/g, " ") + " ";
const fk_first = id => { const m = D.musicians.find(x => x.id === id); return m ? (m.me ? "you" : String(m.name || "").split(" ")[0]) : ""; };
const fk_names = l => { const n = (l.members || []).map(fk_first).filter(Boolean), me = n.includes("you"), o = n.filter(x => x !== "you"), all = me ? ["you", ...o] : o; return all.length > 1 ? all.slice(0, -1).join(", ") + " and " + all[all.length - 1] : all[0] || ""; };
// The lineup the words point at: its own name ("duo", "full band"), or the only one whose other players are all named.
function fk_lineup(b, text) {
  if (!b || !(b.lineups || []).length) return ""; const low = fk_low(text);
  const byName = b.lineups.filter(l => l.name && low.includes(fk_low(l.name))); if (byName.length === 1) return byName[0].id;
  const said = l => (l.members || []).map(id => D.musicians.find(m => m.id === id)).filter(m => m && !m.me), hit = b.lineups.filter(l => { const o = said(l); return o.length && o.every(m => low.includes(fk_low(String(m.name).split(" ")[0]))); });
  return hit.length ? hit.sort((x, y) => y.members.length - x.members.length)[0].id : "";
}
// Words that are never a person or a place, and words that say "this is a place".
const FK_NOTNAME = /^(every|each|weekly|monthly|solo|duo|trio|quartet|quintet|full|acoustic|electric|tbd|tba)$/i, FK_HOL = /\b(nye|eve|xmas|christmas|halloween|thanksgiving|easter)\b/i;
const FK_PLACEY = /\b(bar|pub|tavern|taproom|tap|grill|grille|cafe|club|lounge|hall|barn|ballroom|brewery|brewing|brewhouse|winery|vineyard|cellars?|inn|hotel|lodge|resort|church|chapel|theater|theatre|room|house|park|center|centre|restaurant|bistro|kitchen|saloon|cantina|casino|legion|vfw|elks|roadhouse|diner|distillery|marina|pier|ranch|farm)\b/i;
// One of yours by its name, or by a whole word of it when only one fits ("Quill" is Lorna Quill, "Stone Meadow" is Stone Meadow Barn).
const fk_own = (x, L) => { const p = plain(x), l = p.length > 2 ? L.filter(y => (" " + plain(y.name) + " ").includes(" " + p + " ")) : []; return matchIn(x, L) || (l.length === 1 ? l[0] : null); };
// What's left of a few words once a client's name is taken out of them.
const fk_minus = (s, n) => { const w = plain(n).split(" "); return String(s).split(/\s+/).filter(x => !w.includes(plain(x))).join(" ").replace(/^[^A-Za-z0-9]+|[^A-Za-z0-9.'’)]+$/g, "").trim(); };
// A's reader finds the day, the times, the pay and the place. This sorts out the words left over:
// one of your clients or places first (a first name is enough), the name of a gig you've played before, a bandmate or a lineup word
// (never a person), and only then a new name, and only if it looks like one. Words nothing used send the sentence to the notes.
function fk_read(text) {
  const src = String(text || ""), nocaps = !/[A-Z]/.test(src); let body = src, lead = "", named = null, tclient = "", tvenue = "", moved = false;
  const lm = new RegExp("^\\s*([A-Z][\\w'’.-]*(?:\\s+[A-Z][\\w'’.-]*)?)\\s+(?:called|asked|texted|emailed|messaged|says|said|wants|needs)\\b\\s*[:,-]?\\s*", nocaps ? "i" : "").exec(src);
  if (lm) { lead = nameCase(lm[1]); body = src.slice(lm[0].length); }   // "Marty called: Blue Heron, the 28th…"
  // "…, booked by Jo": said outright, so Jo is who booked it.
  const bm = lead ? null : new RegExp("[,;.]?\\s*\\b(?:booked|hired|set up|arranged)\\s+(?:by|through|via)\\s+([A-Z][\\w'’.-]*(?:\\s+[A-Z][\\w'’.-]*)?)", nocaps ? "i" : "").exec(body);
  if (bm) { lead = nameCase(bm[1]); body = body.slice(0, bm.index) + body.slice(bm.index + bm[0].length); }
  const r = ra_read(body); if (r.said) r.said = src.trim();
  const cl = x => fk_own(x, D.clients), ve = x => fk_own(x, D.venues), said = !!matchIn(body, D.clients);   // said = the words name a client of yours outright
  const lw = ["solo", "duo", "trio", "quartet", "full band", ...D.bands.flatMap(b => [b.name, b.short, ...(b.lineups || []).map(l => l.name)])].filter(Boolean).map(fk_low);
  const isLu = x => { const l = fk_low(x); return l.trim().length > 1 && lw.some(n => n.includes(l)); };
  const mate = x => D.musicians.some(m => !m.me && [plain(m.name), plain(String(m.name).split(" ")[0])].includes(plain(x)));
  // The name of gigs you already have: it's what this one is called too, and it brings their client and their place when they agree.
  const old = x => { const n = normTitle(x), gs = n ? D.gigs.filter(g => g.status !== "cancelled" && normTitle(g.title) === n) : []; if (!gs.length) return null; const one = k => { const v = [...new Set(gs.map(g => g[k]).filter(Boolean))]; return v.length === 1 ? v[0] : ""; }; r.title = gs[gs.length - 1].title; tclient = one("clientId"); tvenue = one("venueId"); return gs; };
  const capd = y => { const f = y.split(" ").find(w => !/^(the|a|an)$/i.test(w)) || "", w = (f.match(/[A-Za-z][A-Za-z'’-]*/) || [""])[0]; return !!w && (src.match(new RegExp("\\b" + w.replace(/[.*+?^${}()|[\]\\]/g, "\\$&"), "gi")) || []).some(m => /^[A-Z]/.test(m)); };
  const namey = x => { const y = String(x || "").replace(/^[^A-Za-z]+/, "").trim(); return y && y.split(" ").length <= 4 && !/\d/.test(y) && !FK_NOTNAME.test(y) && !FK_HOL.test(y) && !RA_EVENT.test(y) && (nocaps || capd(y)) ? y : ""; };
  let rest = (r.other || []).flatMap(x => x.split(/\s+for\s+/i)).map(x => x.replace(/^[^A-Za-z]+/, "").trim()).filter(Boolean);
  // A "place" that isn't one: "Blue Heron for Gus", a lineup word, one of your clients, the name of a gig.
  if (r.place && !r.venueId) {
    const [p0, ...more] = r.place.split(/\s+for\s+/i); if (more.length && p0) { r.place = p0; rest.unshift(...more); }
    const v = ve(r.place), c = !v && !r.at && cl(r.place), gs = !v && !c && !r.at && old(r.place);
    if (v) { r.venueId = v.id; delete r.place; }
    else if (isLu(r.place) && !r.at) { delete r.place; moved = true; }
    else if (c) { named = c; const left = fk_minus(r.place, c.name); delete r.place; moved = true; if (left) rest.unshift(left); }   // "Gus Tanner Blue Heron": Gus booked it, the Blue Heron is where
    else if (gs && (tvenue || gs.some(g => g.venueId))) { delete r.place; moved = true; }
  }
  const cands = [];
  rest.forEach(x => {
    const c = cl(x); if (c) { named = named || c; return; }
    if (isLu(x) || mate(x) || FK_NOTNAME.test(x) || RA_EVENT.test(x) || plain(x) === plain(r.title || "")) return;
    if (!r.venueId) { const v = ve(x); if (v) { r.venueId = v.id; if (r.place && !r.at) cands.unshift(r.place); delete r.place; return; } }
    if (old(x)) return;
    cands.push(x);
  });
  // "with Tess" is the lineup. "with Marty", when Marty isn't in the band: for a sideman that's who called.
  (r.withs || []).flatMap(x => x.split(/\s*(?:,|&|\band\b)\s*/i)).map(x => x.trim()).filter(Boolean).forEach(x => {
    if (isLu(x) || mate(x)) return; const c = cl(x); if (c) { named = named || c; return; } if (old(x)) return;
    if (rb_simple()) cands.push(x); else r.loose = true;
  });
  if (lead) { const c = cl(lead), v = !c && ve(lead); if (c) named = c; else if (v) { const o = guessGig({ title: lead }); if (!r.venueId) { r.venueId = v.id; delete r.place; } if (!r.clientId && o.clientId) r.clientId = o.clientId; lead = ""; } }
  const evt = r.title && RA_EVENT.test(r.title);
  if (!r.venueId && !r.place && tvenue) r.venueId = tvenue;
  if (!r.venueId && !r.place && !evt && cands.length && (moved || named && cands.length === 1 && namey(cands[0]))) r.place = cands.shift();   // what was taken for the place wasn't, or the one name left after your client's: that's where
  if (named) r.clientId = named.id;                          // a name in the words beats the place's usual booker
  else if (!said && tclient) r.clientId = tclient;
  else if (!r.clientId) {
    const ok = cands.map(namey).filter(Boolean), pick = namey(lead) || (ok.length === 1 ? ok[0] : "");
    if (pick && pick !== lead && !r.venueId && FK_PLACEY.test(pick) && !(r.place && (r.at || FK_PLACEY.test(r.place)))) { const was = namey(r.place); r.place = pick; if (was) r.newClient = was; cands.splice(cands.findIndex(x => namey(x) === pick), 1); }   // "Marty Friday 8 Otter Bar": the bar is where, Marty is who
    else if (pick) { r.newClient = pick; const i = cands.findIndex(x => namey(x) === pick); if (i >= 0) cands.splice(i, 1); }
  }
  if (cands.length) r.loose = true;
  const lu = fk_lineup(band(r.act || (D.bands[0] || {}).id), text); if (lu) r.lineupId = lu;
  return r;
}
const fk_got = () => ({ ...fk_read(FK_A.text), ...FK_A.fix });
const fk_act = x => x.act || (rb_on("bands") && D.bands[0] ? D.bands[0].id : "solo");
const fk_lu = x => { const b = band(fk_act(x)); return b ? b.lineups.find(l => l.id === x.lineupId) || b.lineups[0] : null; };
function fk_gigForm(id, clientId) {
  if (id) return ra_gigForm0(id, clientId);
  FK_A = { text: "", fix: clientId ? { clientId } : {}, open: "" }; REOPEN = null;
  pushSheet(shead("New gig") + `<label class="f" style="margin-top:0"><span>Say it like you'd text it</span><textarea id="fk_say_note" class="ra-say" rows="3" placeholder="Blue Heron this Saturday 7 to 10, $250${rb_on("clients") ? ", booked by Jo" : ""}" enterkeyhint="done" oninput="FK_A.text=this.value;this.style.height='auto';this.style.height=this.scrollHeight+2+'px';fk_addDraw()"></textarea></label>
    <div id="fk_got"></div><div id="fk_fix"></div>
    <button type="button" class="btn sbtn" onclick="fk_addSave()">Save gig</button>
    <button type="button" class="lnk ra-all" onclick="fk_addAll()">All the details</button>`);
  fk_addDraw();
}
function fk_addDraw() {
  const x = fk_got(), v = venue(x.venueId), c = client(x.clientId), l = fk_lu(x), set = (k, lab, val, sub) => `<button type="button" class="ra-t${val ? " has" : ""}${FK_A.open === k ? " on" : ""}" onclick="fk_addOpen('${k}')"><small>${lab}</small><b>${val ? esc(val) : "+ Add"}</b>${sub ? `<i>${esc(sub)}</i>` : ""}</button>`;
  const same = x.date ? VG().filter(g => g.date === x.date && g.status !== "cancelled") : [], b = band(fk_act(x));
  $("#fk_got").innerHTML = `<div class="ra-tiles">${set("day", "Day", x.date && fdate(x.date))}${set("time", "Time", x.start && ra_span(x), x.loadIn ? "Load-in " + ftime(x.loadIn) : x.call ? "Call " + ftime(x.call) : "")}${set("place", "Where", v ? v.name : x.place, x.place && !v ? "New place" : "")}${rb_on("pay") ? set("pay", "Pay", x.pay ? money(x.pay) : "") : ""}${rb_on("clients") ? set("client", fk_cl(), c ? c.name : x.newClient, x.newClient && !c ? "New" : "") : ""}${rb_on("bands") && D.bands.length ? set("who", "Playing", b ? b.name : "Solo", b && l ? `${l.name}: ${fk_names(l)}` : "") : ""}</div>` +
    (same.length ? `<p class="ra-same">You already have ${esc(same[0].title)} that day${same[0].start ? ", " + ftime(same[0].start) : ""}.</p>` : "");
}
// One tile open at a time, its boxes right under the tiles. What's set there wins over the words.
function fk_addOpen(k, why) {
  const x = fk_got(), box = $("#fk_fix"); if (FK_A.open === k && !why) { FK_A.open = ""; box.innerHTML = ""; return fk_addDraw(); }
  FK_A.open = k; const t = today(), put = f => `oninput="fk_addSet('${f}',this.value)"`, b = band(fk_act(x)), l = fk_lu(x);
  const sorted = L => L.slice().sort((p, q) => p.name.localeCompare(q.name)).map(y => [y.id, y.name]);
  box.innerHTML = `<div class="card pad ra-fix">${why && why !== " " ? `<p class="ra-why">${why}</p>` : ""}${{
    day: () => `<div class="ra-days">${Array.from({ length: 12 }, (_, i) => addD(t, i)).map(d => `<button type="button" class="chip${x.date === d ? " on" : ""}" onclick="fk_addSet('date','${d}');fk_addOpen('day',' ')"><small>${d === t ? "Today" : DOW[pd(d).getDay()]}</small>${+d.slice(8)}</button>`).join("")}</div>${field("Another day", input("fk_a_date", x.date || "", `type="date" ${put("date")}`))}`,
    time: () => `<div class="f2">${field("Start", input("fk_a_start", x.start || "", `type="time" ${put("start")}`))}${field("End", input("fk_a_end", x.end || "", `type="time" ${put("end")}`))}</div>${field("Load-in", input("fk_a_load", x.loadIn || "", `type="time" ${put("loadIn")}`))}`,
    pay: () => field("What it pays", moneyIn("fk_a_pay", x.pay || "", put("pay"))),
    place: () => (D.venues.length ? field("One of yours", select("fk_a_ven", [["", x.place ? "Somewhere new" : "Pick one"], ...sorted(D.venues)], x.venueId || "", `onchange="fk_addSet('venueId',this.value);fk_addOpen('place',' ')"`)) : "") + (x.venueId ? "" : field(D.venues.length ? "Or somewhere new" : "Where", input("fk_a_place", x.place || "", `data-name autocapitalize="words" ${put("place")}`)) + field("Address (optional, for Directions)", input("fk_a_addr", x.addr || "", `data-name autocapitalize="words" ${put("addr")}`))),
    client: () => (D.clients.length ? field(rb_simple() ? "Someone you've played for" : "One of your clients", select("fk_a_cli", [["", "Pick one"], ...sorted(D.clients)], x.clientId || "", `onchange="fk_addSet('clientId',this.value);fk_addOpen('client',' ')"`)) : "") + (x.clientId ? "" : field(D.clients.length ? "Or someone new" : "Who booked you", input("fk_a_newc", x.newClient || "", `data-name autocapitalize="words" ${put("newClient")}`))),
    who: () => field("Who's playing", select("fk_a_act", actOpts().filter(o => o[0] !== "__new"), fk_act(x), `onchange="fk_addSet('act',this.value);fk_addSet('lineupId','');fk_addOpen('who',' ')"`)) + (b && b.lineups.length > 1 ? field("Lineup", select("fk_a_lu", b.lineups.map(y => [y.id, `${y.name}: ${fk_names(y)}`]), l ? l.id : "", `onchange="fk_addSet('lineupId',this.value)"`)) : ""),
  }[k]()}</div>`;
  fk_addDraw(); if (why) box.scrollIntoView({ block: "nearest" });
}
function fk_addSet(k, v) { if ((k === "date" || k === "lineupId") && !v) delete FK_A.fix[k]; else FK_A.fix[k] = k === "pay" ? num(v) : v; fk_addDraw(); }
function fk_addSave() {
  const x = fk_got(); if (!x.date) return fk_addOpen("day", "Which day?");
  const cl = rb_on("clients"); let venueId = x.venueId || "", clientId = cl ? x.clientId || "" : "";
  if (!venueId && x.place) { const name = nameCase(x.place), v = matchIn(name, D.venues.filter(y => plain(y.name) === plain(name))) || newVenue({ name, address: x.addr || "" }); if (!venue(v.id)) D.venues.push(v); venueId = v.id; }
  if (cl && !clientId && x.newClient) { const name = nameCase(x.newClient), had = D.clients.find(c => plain(c.name) === plain(name)); clientId = had ? had.id : "c_" + uid(); if (!had) D.clients.push({ id: clientId, name, kind: "", city: "", contacts: [], notes: "", autoInvoice: false }); }
  const act = fk_act(x), b = band(act), l = fk_lu(x), title = x.title || (venue(venueId) || client(clientId) || (act === "solo" ? null : b) || { name: "Gig" }).name;
  const g = { id: uid(), payments: [], invoice: null, title, date: x.date, clientId, pay: rb_on("pay") ? x.pay || 0 : 0, start: x.start || "", end: x.end || "", loadIn: x.loadIn || "", venueId, roomId: "", status: "booked", act, lineupId: l ? l.id : "", notes: x.loose || !cl && (x.clientId || x.newClient) ? FK_A.text.trim() : "", quick: true };
  if (x.call) g.call = x.call;
  g.payouts = rulePayouts(g) || []; markBlank(g);   // a blank place or booker stays quiet; the pay is asked about once, after it's played
  D.gigs.push(g); FK_A = null; closeSheet(); save();
  /* The very first gig: back to Home, where it now sits in big type, and say plainly that that's it. */
  if (D.gigs.length === 1) { tab("home"); toast("Saved. That's it: you're set up"); return; }
  openGig(g.id); toast(`Saved: ${fdate(g.date)}`);
}
// More than the tiles. Drummer Mode gets B's short form (only what you track, with its own way on to the long one);
// otherwise today's whole form. Either way what's understood so far comes along.
function fk_addAll() {
  // The form's "has anything changed" picture is taken empty, so what's carried over from your sentence counts as typed.
  const snap = () => { const o = topLayer(); if (o) o.was = keepSnap(o); };
  const x = fk_got(), v = venue(x.venueId), c = client(x.clientId), put = (id, val) => { const e = $("#" + id); if (e && val) { e.value = val; e.dispatchEvent(new Event("change", { bubbles: true })); } };
  if (rb_simple()) {
    rb_gigForm(); snap(); const set = (id, val) => { const e = $("#" + id); if (e && val) e.value = val; };
    set("rb_title", x.title || (v || {}).name || x.place); set("rb_date", x.date); set("rb_start", x.start); set("rb_where", v ? v.name : x.place); set("rb_pay", x.pay); set("rb_who", c ? c.name : x.newClient); set("rb_act", x.act);
    set("rb_load", x.loadIn); set("rb_end", x.end); set("rb_notes", x.loose ? FK_A.text.trim() : ""); if (x.loadIn || x.end || x.loose) { const d = $("#sheet .rb-more"); if (d) d.open = true; }
    rb_days(); reqSweep();
  } else {
    ra_gigForm0(null, x.clientId || undefined); snap();
    put("g_title", x.title || (v || {}).name || x.place); put("g_date", x.date); put("g_start", x.start); if (x.start && $("#g_end")) $("#g_end").value = x.end || ""; put("g_loadIn", x.loadIn); put("g_notes", x.loose ? FK_A.text.trim() : "");
    if (x.venueId) put("g_venueId", x.venueId); else if (x.place) { put("g_venueId", "__new"); if ($("#g_newvname")) $("#g_newvname").value = x.place; if (x.addr && $("#g_newvaddr")) $("#g_newvaddr").value = x.addr; }
    if (!x.clientId && x.newClient) { put("g_client", "__new"); if ($("#g_newname")) $("#g_newname").value = x.newClient; }
    const act = fk_act(x), l = fk_lu(x); if ($("#g_act") && act) { $("#g_act").value = act; fillLineups(l ? l.id : undefined); }
    if (x.call && $("#g_callw")) $("#g_callw").innerHTML = field("Call time", input("g_call", x.call, 'type="time"'));
    if (x.pay && $("#g_pay")) $("#g_pay").value = x.pay; gigCut(); reqSweep();
  }
}
