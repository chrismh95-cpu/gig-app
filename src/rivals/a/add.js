// The plus: one box. Say it the way you'd text it; what it understood shows as tiles under the box, tap one to fix it.
// Only the day is needed. "All the details" is today's form, filled in with what you've said so far.
const ra_gigForm0 = gigForm;
let RA_A = null;   // { text, fix: {what you changed by hand}, open }
function ra_gigForm(id, clientId) {
  if (id) return ra_gigForm0(id, clientId);
  RA_A = { text: "", fix: clientId ? { clientId } : {}, open: "" }; REOPEN = null;
  pushSheet(shead("New gig") + `<label class="f" style="margin-top:0"><span>Say it like you'd text it</span><textarea id="ra_say_note" class="ra-say" rows="3" placeholder="Blue Heron this Saturday 7 to 10, $250" enterkeyhint="done" oninput="RA_A.text=this.value;ra_addDraw()"></textarea></label>
    <div id="ra_got"></div><div id="ra_fix"></div>
    <button type="button" class="btn sbtn" onclick="ra_addSave()">Save gig</button>
    <button type="button" class="lnk ra-all" onclick="ra_addAll()">All the details</button>`);
  ra_addDraw();
}
const ra_got = () => ({ ...ra_read(RA_A.text), ...RA_A.fix });
const ra_span = x => { const a = ftime(x.start), b = ftime(x.end); return !b ? a : a.slice(-2) === b.slice(-2) ? `${a.slice(0, -3)} to ${b}` : `${a} to ${b}`; };
const ra_addAct = x => x.act || (D.bands[0] ? D.bands[0].id : "solo");
function ra_addDraw() {
  const x = ra_got(), v = venue(x.venueId), c = client(x.clientId), set = (k, l, val, sub) => `<button type="button" class="ra-t${val ? " has" : ""}${RA_A.open === k ? " on" : ""}" onclick="ra_addOpen('${k}')"><small>${l}</small><b>${val ? esc(val) : "+ Add"}</b>${sub ? `<i>${sub}</i>` : ""}</button>`;
  const same = x.date ? VG().filter(g => g.date === x.date && g.status !== "cancelled") : [];
  $("#ra_got").innerHTML = `<div class="ra-tiles">${set("day", "Day", x.date && fdate(x.date))}${set("time", "Time", x.start && ra_span(x), x.loadIn ? "Load-in " + ftime(x.loadIn) : x.call ? "Call " + ftime(x.call) : "")}${set("place", "Where", v ? v.name : x.place, x.place && !v ? "New place" : "")}${set("pay", "Pay", x.pay ? money(x.pay) : "")}${c || !ra_simple() ? set("client", "Client", c ? c.name : x.newClient) : ""}${D.bands.length ? set("who", "Playing", ra_addAct(x) === "solo" ? "Solo" : (band(ra_addAct(x)) || {}).name) : ""}</div>` +
    (same.length ? `<p class="ra-same">You already have ${esc(same[0].title)} that day${same[0].start ? ", " + ftime(same[0].start) : ""}.</p>` : "");
}
// One tile open at a time, its boxes right under the tiles. What's typed there wins over the words.
function ra_addOpen(k, why) {
  const x = ra_got(), box = $("#ra_fix"); if (RA_A.open === k && !why) { RA_A.open = ""; box.innerHTML = ""; return ra_addDraw(); }
  RA_A.open = k; const t = today(), put = (id, f) => `oninput="ra_addSet('${f}',this.value)"`;
  const sorted = l => l.slice().sort((a, b) => a.name.localeCompare(b.name)).map(y => [y.id, y.name]);
  box.innerHTML = `<div class="card pad ra-fix">${why && why !== " " ? `<p class="ra-why">${why}</p>` : ""}${{
    day: () => `<div class="ra-days">${Array.from({ length: 12 }, (_, i) => addD(t, i)).map(d => `<button type="button" class="chip${x.date === d ? " on" : ""}" onclick="ra_addSet('date','${d}');ra_addOpen('day',' ')"><small>${d === t ? "Today" : DOW[pd(d).getDay()]}</small>${+d.slice(8)}</button>`).join("")}</div>${field("Another day", input("ra_a_date", x.date || "", `type="date" ${put(0, "date")}`))}`,
    time: () => `<div class="f2">${field("Start", input("ra_a_start", x.start || "", `type="time" ${put(0, "start")}`))}${field("End", input("ra_a_end", x.end || "", `type="time" ${put(0, "end")}`))}</div>${field("Load-in", input("ra_a_load", x.loadIn || "", `type="time" ${put(0, "loadIn")}`))}`,
    pay: () => field("What it pays", moneyIn("ra_a_pay", x.pay || "", put(0, "pay"))),
    place: () => (D.venues.length ? field("One of yours", select("ra_a_ven", [["", x.place ? "Somewhere new" : "Pick one"], ...sorted(D.venues)], x.venueId || "", `onchange="ra_addSet('venueId',this.value);if(this.value)ra_addOpen('place',' ')"`)) : "") + (x.venueId ? "" : field(D.venues.length ? "Or somewhere new" : "Where", input("ra_a_place", x.place || "", `data-name autocapitalize="words" ${put(0, "place")}`)) + field("Address (for Directions)", input("ra_a_addr", x.addr || "", `data-name autocapitalize="words" ${put(0, "addr")}`))),
    client: () => (D.clients.length ? field("One of yours", select("ra_a_cli", [["", "Pick one"], ...sorted(D.clients)], x.clientId || "", `onchange="ra_addSet('clientId',this.value);if(this.value)ra_addOpen('client',' ')"`)) : "") + (x.clientId ? "" : field(D.clients.length ? "Or someone new" : "Who's it for", input("ra_a_newc", x.newClient || "", `data-name autocapitalize="words" ${put(0, "newClient")}`))),
    who: () => field("Who's playing", select("ra_a_act", actOpts().filter(o => o[0] !== "__new"), ra_addAct(x), `onchange="ra_addSet('act',this.value)"`)),
  }[k]()}</div>`;
  ra_addDraw(); if (why) box.scrollIntoView({ block: "nearest" });
}
function ra_addSet(k, v) { RA_A.fix[k] = k === "pay" ? num(v) : k === "date" && !v ? undefined : v; if (k === "date" && !v) delete RA_A.fix.date; ra_addDraw(); }
function ra_addSave() {
  const x = ra_got(); if (!x.date) return ra_addOpen("day", "Which day?");
  let venueId = x.venueId || "", clientId = x.clientId || "";
  if (!venueId && x.place) { const name = nameCase(x.place), v = matchIn(name, D.venues.filter(y => plain(y.name) === plain(name))) || newVenue({ name, address: x.addr || "" }); if (!venue(v.id)) D.venues.push(v); venueId = v.id; }
  if (!clientId && x.newClient) { clientId = "c_" + uid(); D.clients.push({ id: clientId, name: nameCase(x.newClient), kind: "", city: "", contacts: [], notes: "", autoInvoice: false }); }
  const act = ra_addAct(x), b = band(act), title = x.title || (venue(venueId) || client(clientId) || (act === "solo" ? null : b) || { name: "Gig" }).name;
  const g = { id: uid(), payments: [], invoice: null, title, date: x.date, clientId, pay: x.pay || 0, start: x.start || "", end: x.end || "", loadIn: x.loadIn || "", venueId, roomId: "", status: "booked", act, lineupId: b && b.lineups[0] ? b.lineups[0].id : "", notes: x.said || "", quick: true };
  if (x.call) g.call = x.call;
  g.payouts = rulePayouts(g) || []; if (!g.pay) skipNeed([g], "pay"); markBlank(g);
  D.gigs.push(g); RA_A = null; closeSheet(); save(); openGig(g.id); toast(`Saved: ${fdate(g.date)}`);
}
// Today's whole form, carrying over what's understood so far.
function ra_addAll() {
  const x = ra_got(); closeTop(); ra_gigForm0(null, x.clientId || undefined);
  const put = (id, v) => { const e = $("#" + id); if (e && v) { e.value = v; e.dispatchEvent(new Event("change", { bubbles: true })); } };
  put("g_title", x.title || (venue(x.venueId) || {}).name || x.place); put("g_date", x.date); put("g_start", x.start); if (x.start) $("#g_end").value = x.end || ""; put("g_loadIn", x.loadIn); put("g_act", x.act); put("g_notes", x.said);
  if (x.venueId) put("g_venueId", x.venueId); else if (x.place) { put("g_venueId", "__new"); $("#g_newvname").value = x.place; }
  if (x.pay) { $("#g_pay").value = x.pay; gigCut(); } reqSweep();
}
piece("a", "add", { label: "Say it", note: "One box: type or paste the text you got, it finds the day, times, pay and place.", fns: { gigForm: ra_gigForm } });
