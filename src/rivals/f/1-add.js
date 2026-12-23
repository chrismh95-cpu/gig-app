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
function fk_read(text) {
  const r = ra_read(text);
  if (!r.clientId && r.other) { const who = r.other.find(x => x.split(" ").length <= 4 && !RA_EVENT.test(x) && plain(x) !== plain(r.title || "")); if (who) { const c = matchIn(who, D.clients); if (c) r.clientId = c.id; else r.newClient = who; } }
  const lu = fk_lineup(band(r.act || (D.bands[0] || {}).id), text); if (lu) r.lineupId = lu;
  return r;
}
const fk_got = () => ({ ...fk_read(FK_A.text), ...FK_A.fix });
const fk_act = x => x.act || (rb_on("bands") && D.bands[0] ? D.bands[0].id : "solo");
const fk_lu = x => { const b = band(fk_act(x)); return b ? b.lineups.find(l => l.id === x.lineupId) || b.lineups[0] : null; };
function fk_gigForm(id, clientId) {
  if (id) return ra_gigForm0(id, clientId);
  FK_A = { text: "", fix: clientId ? { clientId } : {}, open: "" }; REOPEN = null;
  pushSheet(shead("New gig") + `<label class="f" style="margin-top:0"><span>Say it like you'd text it</span><textarea id="fk_say_note" class="ra-say" rows="3" placeholder="Blue Heron this Saturday 7 to 10, $250" enterkeyhint="done" oninput="FK_A.text=this.value;fk_addDraw()"></textarea></label>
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
    place: () => (D.venues.length ? field("One of yours", select("fk_a_ven", [["", x.place ? "Somewhere new" : "Pick one"], ...sorted(D.venues)], x.venueId || "", `onchange="fk_addSet('venueId',this.value);if(this.value)fk_addOpen('place',' ')"`)) : "") + (x.venueId ? "" : field(D.venues.length ? "Or somewhere new" : "Where", input("fk_a_place", x.place || "", `data-name autocapitalize="words" ${put("place")}`)) + field("Address (for Directions)", input("fk_a_addr", x.addr || "", `data-name autocapitalize="words" ${put("addr")}`))),
    client: () => (D.clients.length ? field("One of your clients", select("fk_a_cli", [["", "Pick one"], ...sorted(D.clients)], x.clientId || "", `onchange="fk_addSet('clientId',this.value);if(this.value)fk_addOpen('client',' ')"`)) : "") + (x.clientId ? "" : field(D.clients.length ? "Or someone new" : "Who booked you", input("fk_a_newc", x.newClient || "", `data-name autocapitalize="words" ${put("newClient")}`))),
    who: () => field("Who's playing", select("fk_a_act", actOpts().filter(o => o[0] !== "__new"), fk_act(x), `onchange="fk_addSet('act',this.value);fk_addSet('lineupId','');fk_addOpen('who',' ')"`)) + (b && b.lineups.length > 1 ? field("Lineup", select("fk_a_lu", b.lineups.map(y => [y.id, `${y.name}: ${fk_names(y)}`]), l ? l.id : "", `onchange="fk_addSet('lineupId',this.value)"`)) : ""),
  }[k]()}</div>`;
  fk_addDraw(); if (why) box.scrollIntoView({ block: "nearest" });
}
function fk_addSet(k, v) { if ((k === "date" || k === "lineupId") && !v) delete FK_A.fix[k]; else FK_A.fix[k] = k === "pay" ? num(v) : v; fk_addDraw(); }
function fk_addSave() {
  const x = fk_got(); if (!x.date) return fk_addOpen("day", "Which day?");
  let venueId = x.venueId || "", clientId = x.clientId || "";
  if (!venueId && x.place) { const name = nameCase(x.place), v = matchIn(name, D.venues.filter(y => plain(y.name) === plain(name))) || newVenue({ name, address: x.addr || "" }); if (!venue(v.id)) D.venues.push(v); venueId = v.id; }
  if (!clientId && x.newClient) { const name = nameCase(x.newClient), had = D.clients.find(c => plain(c.name) === plain(name)); clientId = had ? had.id : "c_" + uid(); if (!had) D.clients.push({ id: clientId, name, kind: "", city: "", contacts: [], notes: "", autoInvoice: false }); }
  const act = fk_act(x), b = band(act), l = fk_lu(x), title = x.title || (venue(venueId) || client(clientId) || (act === "solo" ? null : b) || { name: "Gig" }).name;
  const g = { id: uid(), payments: [], invoice: null, title, date: x.date, clientId, pay: x.pay || 0, start: x.start || "", end: x.end || "", loadIn: x.loadIn || "", venueId, roomId: "", status: "booked", act, lineupId: l ? l.id : "", notes: x.said || "", quick: true };
  if (x.call) g.call = x.call;
  g.payouts = rulePayouts(g) || []; if (!g.pay) skipNeed([g], "pay"); markBlank(g);
  D.gigs.push(g); FK_A = null; closeSheet(); save(); openGig(g.id); toast(`Saved: ${fdate(g.date)}`);
}
// Today's whole form, carrying over what's understood so far.
function fk_addAll() {
  const x = fk_got(); ra_gigForm0(null, x.clientId || undefined);
  const put = (id, v) => { const e = $("#" + id); if (e && v) { e.value = v; e.dispatchEvent(new Event("change", { bubbles: true })); } };
  put("g_title", x.title || (venue(x.venueId) || {}).name || x.place); put("g_date", x.date); put("g_start", x.start); if (x.start && $("#g_end")) $("#g_end").value = x.end || ""; put("g_loadIn", x.loadIn); put("g_act", x.act); put("g_notes", x.said);
  if (x.venueId) put("g_venueId", x.venueId); else if (x.place) { put("g_venueId", "__new"); if ($("#g_newvname")) $("#g_newvname").value = x.place; }
  if (x.pay && $("#g_pay")) { $("#g_pay").value = x.pay; gigCut(); } reqSweep();
}
