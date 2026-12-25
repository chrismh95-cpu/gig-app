// New gig, editing one detail of a gig, and "change the others too?".
function gigForm(id, clientId) {
  REOPEN = () => gigForm(id, clientId);
  const g = id ? gig(id) : { title: "", clientId: clientId || "", date: today(), start: "19:00", end: "22:00", loadIn: "", venue: "", address: "", pay: "", status: "booked", act: D.bands[0] ? D.bands[0].id : "solo", lineupId: "", notes: "" };
  const clients = clientOpts();
  openSheet(shead(id ? "Edit gig" : "New gig") +
    (!id && readsOn("files") ? `<button type="button" class="btn2" style="width:100%;margin-bottom:6px" onclick="pushSheet(shead('Gigs from a photo or file')+pickySays('A page of your planner, a schedule, a contract. I read the gigs, you check them.','hi')+readBtn('gigs'))">Read gigs from a photo or file</button>` : "") +
    (!id && (D.links || []).length ? field("Link to (fills this in)", select("g_tpl", [["", "Not linked"], ...D.links.slice().sort((a, b) => a.name.localeCompare(b.name)).map(l => [l.id, l.name])], "", 'onchange="tplFill(this.value)"')) : "") +
    reqNote("Free gig? Put 0 for the pay.") +
    rfield("What", input("g_title", g.title, 'placeholder="Saturday night"'), "Give it a name") +
    rfield("Client", select("g_client", clients, clientPick(g), `onchange="showNew('g_newc',this.value==='__new','g_newname')"`), "Pick a client, or “No client”") +
    `<div id="g_newc" style="display:none">${rfield("New client's name", input("g_newname", ""), "Name the new client")}</div>` +
    `<div class="f2">${rfield("Date", input("g_date", g.date, 'type="date"'), "Pick a date")}${rfield("Gig pay", moneyIn("g_pay", g.pay, 'placeholder="300" oninput="gigCut()"'), "What does it pay?")}</div>` +
    `<div id="g_cutw" style="display:none">${rfield("Your take-home", moneyIn("g_cut", "", 'placeholder="150" oninput="this.dataset.touched=1;gigCut()"'), "What do you keep?")}<p class="hint" id="g_cutn" style="margin:6px 4px 0"></p></div>` +
    `<div class="f2">${rfield("Start", input("g_start", g.start, 'type="time"'), "Start time?")}${field("End", input("g_end", g.end, 'type="time"'))}${field("Load-in", input("g_loadIn", g.loadIn, 'type="time"'))}</div>` + callField(g.call) +
    `<div class="f2">${field("Venue", select("g_venueId", [["", "No venue"], ["__new", "+ New venue…"], ...D.venues.slice().sort((a, b) => a.name.localeCompare(b.name)).map(v => [v.id, v.name])], g.venueId || "", 'onchange="fillRooms(null,1)"'))}<div id="g_rm"></div></div>` +
    `<div id="g_newv" style="display:none">${rfield("New venue's name", input("g_newvname", ""), "Name the new venue")}${field("Address (for directions)", input("g_newvaddr", ""))}</div>` +
    `<div class="f2">${field("Who's playing", select("g_act", actOpts(), g.act, 'onchange="actPick(this)||(fillLineups(),gigCut())"'))}<div id="g_lu" onchange="gigCut()"></div></div>` +
    `<div class="f2">${field("Status", select("g_status", STATUS_OPTS, g.status))}${field("Payment due", select("g_terms", [["", "The usual"], ...TERMS], g.terms != null ? g.terms : ""))}</div>` +
    field("Notes", `<textarea id="g_notes" rows="3">${esc(g.notes)}</textarea>`) +
    (id ? "" : `<div class="f2">${field("Repeats", select("g_rep", REPEATS.map(r => [r[0], r[1]]), "none", `onchange="document.getElementById('g_untilw').style.display=this.value==='none'?'none':'block'"`))}<div id="g_untilw" style="display:none">${field("Until", input("g_until", addD(g.date, 91), 'type="date"'))}</div></div>`) +
    `<button class="btn sbtn" onclick="saveGig(${id ? `'${id}'` : "null"})">${id ? "Save" : "Add gig"}</button>` +
    (id ? `<button class="btn2 danger" style="width:100%;margin-top:10px" onclick="delGig('${id}')">Delete gig</button>` : ""));
  fillLineups(g.lineupId); fillRooms(g.roomId); if (!id) gigCut();
}
// Clients in a gig's picker. Blank isn't an answer (red on Save); "No client" on purpose is.
const clientOpts = () => [["", "Pick a client"], ["__new", "+ New client…"], ...D.clients.slice().sort((a, b) => a.name.localeCompare(b.name)).map(c => [c.id, c.name]), ["__none", "No client / not applicable"]];
const clientPick = g => g.clientId || (g.skip && g.skip.client ? "__none" : "");
// New gig with a band: your take-home, worked out from the band's split as you type the pay. Type over it when this
// gig's money is different: the rest becomes one "Everyone else" line (same as It's complicated in the importer).
const cutFrom = () => { const g = { act: val("g_act"), lineupId: val("g_lineup"), pay: num(val("g_pay")) }; return Math.round((g.pay - (rulePayouts(g) || []).reduce((a, p) => a + p.amount, 0)) * 100) / 100; };
function gigCut() {
  const w = $("#g_cutw"), e = $("#g_cut"), b = band(val("g_act")); if (!w) return;
  w.style.display = b ? "" : "none"; if (!b) return;
  if (!e.value.trim()) delete e.dataset.touched;
  if (!e.dataset.touched && document.activeElement !== e) { e.value = val("g_pay") === "" ? "" : cutFrom(); reqSweep(); }
  $("#g_cutn").textContent = e.dataset.touched && num(e.value) !== cutFrom() ? "Different from the band's usual split: the rest goes down as “Everyone else”." : `From ${b.name}'s usual split. Change it if this one's different.`;
}
function fillRooms(cur, picked) {
  const vid = val("g_venueId"), v = venue(vid), box = $("#g_rm");
  showNew("g_newv", vid === "__new" && picked, "g_newvname"); if (!picked) $("#g_newv").style.display = vid === "__new" ? "block" : "none";
  box.innerHTML = v && v.rooms.length ? field("Room", select("g_roomId", [["", "Whole venue"], ...v.rooms.map(r => [r.id, r.name])], cur || "")) : "";
}
// Call time: hidden unless a gig has one ("+ Call time" shows the box).
const callField = v => v ? field("Call time", input("g_call", v, 'type="time"')) : `<div id="g_callw"><button class="lnk" type="button" onclick="this.parentNode.innerHTML=field('Call time',input('g_call','','type=&quot;time&quot;'))">+ Call time</button></div>`;
const STATUS_OPTS = [["inquiry", "Inquiry"], ["booked", "Booked"], ["invoiced", "Invoiced"], ["paid", "Paid"], ["cancelled", "Cancelled"]];
// [key, label, next date from a date]
const REPEATS = [
  ["none", "Doesn't repeat"],
  ["w1", "Every week", d => addD(d, 7)],
  ["w2", "Every 2 weeks", d => addD(d, 14)],
  ["m", "Every month (same weekday)", (d, first) => { const f = pd(first), n = Math.ceil(f.getDate() / 7); let x = pd(d); for (let k = 0; k < 3; k++) { x = new Date(x.getFullYear(), x.getMonth() + 1, 1, 12); const off = (f.getDay() - x.getDay() + 7) % 7, day = 1 + off + (n - 1) * 7; const y = new Date(x.getFullYear(), x.getMonth(), day, 12); if (y.getMonth() === x.getMonth()) return iso(y); } return addD(d, 28); }],
];
function repeatLabel(key, date) { const d = pd(date), w = DOW[d.getDay()]; return key === "w1" ? "Every " + w : key === "w2" ? "Every other " + w : key === "m" ? "The " + ["1st", "2nd", "3rd", "4th", "5th"][Math.ceil(d.getDate() / 7) - 1] + " " + w + " of the month" : ""; }
function fillLineups(cur) {
  const b = band(val("g_act")), box = $("#g_lu");
  box.innerHTML = b && b.lineups.length ? field("Lineup", select("g_lineup", b.lineups.map(l => [l.id, l.name]), cur)) : "";
}
function saveGig(id) {
  const title = val("g_title"), date = val("g_date");
  if (!checkReq()) return;
  const cut = !id && band(val("g_act")) && num(val("g_cut")) !== cutFrom() ? num(val("g_cut")) : null;   // a take-home that isn't the band's split
  if (cut != null && cut > num(val("g_pay"))) return reqSay("g_cut", "That's more than the gig pays");
  let clientId = val("g_client"); if (clientId === "__none") clientId = "";
  if (clientId === "__new") {
    const name = val("g_newname");
    clientId = "c_" + uid(); D.clients.push({ id: clientId, name, kind: "", city: "", contacts: [], notes: "" });
  }
  let venueId = val("g_venueId");
  if (venueId === "__new") {
    const name = val("g_newvname");
    const v = newVenue({ name, address: val("g_newvaddr") }); D.venues.push(v); venueId = v.id;
  }
  const g = id ? gig(id) : { id: uid(), payments: [], invoice: null };
  const before = id ? PFIELDS.reduce((o, k) => (o[k] = g[k] ?? "", o), {}) : null, oldTitle = g.title;
  const tv = val("g_terms"); if (tv === "") delete g.terms; else g.terms = +tv;
  Object.assign(g, { title, date, clientId, pay: num(val("g_pay")) || 0, start: val("g_start"), end: val("g_end"), loadIn: val("g_loadIn"), venueId, roomId: venueId ? val("g_roomId") : "", status: val("g_status"), act: val("g_act"), lineupId: val("g_lineup"), notes: val("g_notes"), call: val("g_call") });
  if (!g.call) delete g.call;
  if (!g.pay) skipNeed([g], "pay");   // 0 typed on purpose: a free gig
  markBlank(g);   // "No client" / "No venue" picked by hand: Needs you stops asking
  if (g.invoice && g.invoice.sentAt && g.terms != null) g.invoice.terms = g.terms;
  if (id && g.status === "paid" && paidTotal(g) < (+g.pay || 0)) g.status = g.invoice && g.invoice.sentAt ? "invoiced" : "booked";
  if (!id) { const lk = link(val("g_tpl")); if (lk) g.linkId = lk.id; }
  // A new gig gets its band's split. One you're editing is split again only if its own pay, band or lineup changed: a played gig keeps the split it had.
  if (!id || MONEYF.some(k => String(before[k]) !== String(g[k] ?? ""))) resplit(g);
  if (cut != null) { g.cx = true; g.payouts = [{ name: "Everyone else", amount: Math.round((g.pay - cut) * 100) / 100, rough: true }]; }
  if (id && g.needsInfo && g.clientId && g.pay) delete g.needsInfo;
  if (!id) D.gigs.push(g);
  const rk = id ? "none" : val("g_rep"), R = REPEATS.find(r => r[0] === rk);
  let made = 1;
  if (R && R[2]) {
    const until = val("g_until") || addD(date, 91);
    g.seriesId = "s_" + uid(); g.repeat = repeatLabel(rk, date);
    let d = R[2](date, date);
    while (d <= until && made < 104) { D.gigs.push({ ...JSON.parse(JSON.stringify(g)), id: uid(), date: d, payments: [], invoice: null }); made++; d = R[2](d, date); }
  }
  if (!id) D.gigs.slice(-made).forEach(settleNew);   // saved as Paid or Invoiced: the payment, or the invoiced mark, goes on with it (logic/money.ts)
  closeSheet(); save();
  if (!id) { openGig(g.id); if (made > 1) toast(made + " gigs added: " + g.repeat); return; }
  // Like a calendar app: changed something on a gig that has namesakes? Offer to change them too.
  // A name that only changed capitals (Proper Case) isn't a real change.
  const changed = PFIELDS.filter(k => k === "title" ? normTitle(before.title) !== normTitle(g.title) : String(before[k]) !== String(g[k] ?? ""));
  const sibs = changed.length ? D.gigs.filter(x => x.id !== id && normTitle(x.title) === normTitle(oldTitle)).sort((a, b) => a.date.localeCompare(b.date)) : [];
  if (!sibs.length) return toast("Saved");
  PROP = { from: id, fields: changed, ids: sibs.map(x => x.id) };
  pushSheet(propAsk()).dismiss = () => { PROP = null; toast("Saved: only this gig"); };
}
// Edit one piece of a gig from its page (no separate edit form). Same "change the others too?" afterwards.
function gigEdit(id, part) {
  const g = gig(id);
  const P = {
    title: ["Gig name", () => rfield("What", input("g_title", g.title), "Give it a name")],
    when: ["When", () => rfield("Date", input("g_date", g.date, 'type="date"'), "Pick a date") + `<div class="f2">${rfield("Start", input("g_start", g.start, 'type="time"'), "Start time?")}${field("End", input("g_end", g.end, 'type="time"'))}${field("Load-in", input("g_loadIn", g.loadIn, 'type="time"'))}</div>` + callField(g.call)],
    client: ["Client", () => rfield("Client", select("g_client", clientOpts(), clientPick(g), `onchange="showNew('g_newc',this.value==='__new','g_newname')"`), "Pick a client, or “No client”") + `<div id="g_newc" style="display:none">${rfield("New client's name", input("g_newname", ""), "Name the new client")}</div>`],
    venue: ["Venue", () => `<div class="f2">${field("Venue", select("g_venueId", [["", "No venue"], ["__new", "+ New venue…"], ...D.venues.slice().sort((a, b) => a.name.localeCompare(b.name)).map(v => [v.id, v.name])], g.venueId || "", 'onchange="fillRooms(null,1)"'))}<div id="g_rm"></div></div><div id="g_newv" style="display:none">${rfield("New venue's name", input("g_newvname", ""), "Name the new venue")}${field("Address (for directions)", input("g_newvaddr", ""))}</div>`],
    who: ["Who's playing", () => `<div class="f2">${field("Who's playing", select("g_act", actOpts(), g.act, 'onchange="actPick(this)||fillLineups()"'))}<div id="g_lu"></div></div>`],
    pay: ["Pay", () => { const ih = inhTerms(g); return rfield("Gig pays", moneyIn("g_pay", !+g.pay && g.skip && g.skip.pay ? "0" : g.pay), "What does it pay? 0 if it's free") +
      field("Payment due", select("g_terms", TERMS, termsOf(g))) +
      `<p class="hint" style="margin:6px 4px 0">${ih.level === "you" ? `Your usual is ${termsTxt(ih.n)}.` : `Follows ${esc(ih.from)} (${termsTxt(ih.n)}). Pick something else and this gig keeps its own ${ICON.lock}.`}</p>`; }],
    notes: ["Notes", () => field("Notes", `<textarea id="g_notes" rows="5">${esc(g.notes)}</textarea>`)],
  }[part];
  REOPEN = () => gigEdit(id, part);
  pushSheet(shead(P[0]) + P[1]() + `<button class="btn sbtn" onclick="saveGigPart('${id}')">Save</button>`);
  if (part === "venue") fillRooms(g.roomId);
  if (part === "who") fillLineups(g.lineupId);
}
function saveGigPart(id) {
  const g = gig(id), before = PFIELDS.reduce((o, k) => (o[k] = g[k] ?? "", o), {}), oldTitle = g.title, has = k => !!document.getElementById(k);
  if (!checkReq()) return;
  if (has("g_title")) g.title = val("g_title");
  if (has("g_date")) g.date = val("g_date");
  ["loadIn", "start", "end"].forEach(k => { if (has("g_" + k)) g[k] = val("g_" + k); });
  if (has("g_call")) { g.call = val("g_call"); if (!g.call) delete g.call; }
  if (has("g_client")) {
    let c = val("g_client"); if (c === "__none") c = "";
    if (c === "__new") { const name = val("g_newname"); c = "c_" + uid(); D.clients.push({ id: c, name, kind: "", city: "", contacts: [], notes: "", autoInvoice: false }); }
    g.clientId = c; markBlank(g, ["client"]);
  }
  if (has("g_venueId")) {
    let v = val("g_venueId");
    if (v === "__new") { const name = val("g_newvname"); const nv = newVenue({ name, address: val("g_newvaddr") }); D.venues.push(nv); v = nv.id; }
    g.venueId = v; g.roomId = v && has("g_roomId") ? val("g_roomId") : ""; markBlank(g, ["venue"]);
  }
  if (has("g_act")) { g.act = val("g_act"); g.lineupId = val("g_lineup"); }
  if (has("g_pay")) { g.pay = num(val("g_pay")) || 0; if (!g.pay) skipNeed([g], "pay"); }
  // Picking what the gig would follow anyway isn't a change: it just keeps following.
  if (has("g_terms")) { const tv = val("g_terms"); delete g.terms; if (tv !== "" && +tv !== inhTerms(g).n) g.terms = +tv; }
  if (has("g_notes")) g.notes = val("g_notes");
  if (g.invoice && g.invoice.sentAt && has("g_terms")) g.invoice.terms = termsOf(g);
  if (g.status === "paid" && paidTotal(g) < (+g.pay || 0)) g.status = g.invoice && g.invoice.sentAt ? "invoiced" : "booked";
  // Its split is worked out again only when this gig's own pay, band or lineup changed. Editing a note on a played gig never moves its money.
  if (MONEYF.some(k => String(before[k]) !== String(g[k] ?? ""))) resplit(g);
  if (g.needsInfo && g.clientId && g.pay) delete g.needsInfo;
  const changed = PFIELDS.filter(k => k === "title" ? (linkOf(g) ? before.title !== g.title : normTitle(before.title) !== normTitle(g.title)) : String(before[k]) !== String(g[k] ?? ""));
  const lch = linkOf(g) ? changed.filter(k => LFIELDS.includes(k)) : [];
  if (lch.length) { g.locks = g.locks || {}; lch.forEach(k => g.locks[k] = true); }   // safe default: only this gig
  closeSheet(); save();
  if (linkOf(g)) {
    if (!lch.length) return toast("Saved");
    const diff = lch.filter(k => fieldLock(g, k));   // put back to what the link says: nothing to ask
    if (!diff.length) return toast("Saved: matches its linked gigs again");
    LK = { gid: id, fields: diff }; pushSheet(linkAsk()).dismiss = () => { LK = null; toast("Saved: only this gig"); }; return;
  }
  const sibs = changed.length ? D.gigs.filter(x => x.id !== id && !x.linkId && normTitle(x.title) === normTitle(oldTitle)) : [];
  if (!sibs.length) return toast("Saved");
  PROP = { from: id, fields: changed, ids: sibs.sort((a, b) => a.date.localeCompare(b.date)).map(x => x.id) };
  pushSheet(propAsk()).dismiss = () => { PROP = null; toast("Saved: only this gig"); };
}
// The details that can be copied to other gigs with the same name (never the date or status).
const PFIELDS = ["title", "clientId", "pay", "terms", "start", "end", "loadIn", "call", "venueId", "roomId", "act", "lineupId", "notes"];
const PNAME = { title: "name", clientId: "client", pay: "pay", terms: "payment terms", start: "start time", end: "end time", loadIn: "load-in", call: "call time", venueId: "venue", roomId: "room", act: "who's playing", lineupId: "lineup", notes: "notes" };
let PROP = null;
// ---- Several gigs are about to get the same thing written over them (Christopher, Dec 25) ----
// One place for the words: what changes, on how many gigs, and what's left alone. Picky says them; where he's switched off
// (Options, or anywhere but the app as it ships) the same words are there as a plain line.
const MONEYF = ["pay", "act", "lineupId"];   // what a gig pays and who played it: never passed down to a gig that's done (keepsOwn)
const pickyOn = () => !D.settings.pickyOff && !document.documentElement.classList.contains("v-notips");
const manySay = (html, mood = "think") => pickyOn() ? pickySays(html, mood) : `<p class="hint" style="margin:0 4px;font-size:14px">${html}</p>`;
// fields = what changes, gs = the gigs it's offered to, names = what each field is called, what(n) = "4 other gigs called …",
// lock(g, k) = that gig has its own k, lead = how the sentence starts. Returns the sentence and how many of the gigs really get something written.
function manyWords(fields, gs, names, what, lock = () => false, lead = "You're changing") {
  const n = gs.length, list = listTxt([...new Set(fields.map(k => names[k]))]), hit = gs.filter(g => fields.some(k => !keepsOwn(g, k) && !lock(g, k))).length;
  const kp = fields.includes("pay") ? gs.filter(g => keepsOwn(g, "pay")).length : 0, ka = fields.some(k => k === "act" || k === "lineupId") ? gs.filter(g => keepsOwn(g, "act")).length : 0;
  const ex = [kp && `${kp} already played or paid keep${kp === 1 ? "s its" : " their"} pay`, ka && `${ka} already played keep${ka === 1 ? "s" : ""} who played`].filter(Boolean).join(", and ");
  return { hit, kept: kp || ka, html: hit ? `${lead} the <b>${esc(list)}</b> for ${hit < n ? `${hit} of the` : n === 1 ? "the" : "all"} ${what(n)}.${ex ? `${hit < n ? " " : " Except: "}${ex}.` : ""} Locked fields won't be changed.` : `Nothing changes on the ${what(n)}: ${ex || "each has its own, locked"}.` };
}
// The app's own question (ask, ui/sheets.js) with those words in it: same box, same buttons, a tap outside is No.
function manyAsk(title, html, opts = {}) {
  return askLine = askLine.then(() => { const p = askShow(title, "", opts), h = $("#ask h2"); if (h) h.insertAdjacentHTML("afterend", `<div class="manys" style="--surf:var(--field);--sh:none;margin:10px 0 2px">${manySay(html)}</div>`); return p; });
}
// Before a change made in one place passes down to gigs (a lineup, a split rule, a client's terms): what changes, on how
// many gigs, and what's left alone. `lines` = the sentences, one per line. No gigs = no question.
const passAsk = (n, what, lines, yes) => !n ? Promise.resolve(true) : ask(`This changes ${what}`, lines.filter(Boolean).join("\n"), { yes: yes || (n === 1 ? "Change it" : "Change them") });
const propWhat = t => n => `${plural(n, "other gig")} called “${esc(t)}”`;
function propAsk() {
  const g = gig(PROP.from), gs = PROP.ids.map(gig).filter(Boolean), n = PROP.ids.length, what = [...new Set(PROP.fields.map(k => PNAME[k]))], w = manyWords(PROP.fields, gs, PNAME, propWhat(g.title), undefined, "The button below changes");
  const list = what.length > 2 ? what.slice(0, -1).join(", ") + " and " + what.at(-1) : what.join(" and ");
  return shead("Change the others too?", `<button class="back" onclick="closeSheet();toast('Saved: only this gig')">Skip</button>`) +
    `<p style="margin:0 4px 14px">You changed the <b>${esc(list)}</b>. There ${n === 1 ? "is" : "are"} <b>${n} other gig${n === 1 ? "" : "s"}</b> called “${esc(g.title)}”.</p>
    <button class="btn" style="width:100%" onclick="closeSheet();toast('Saved: only this gig')">Only this gig</button>
    <div id="prop_say" style="margin:14px 0 10px">${manySay(w.html + (w.kept ? " To change one of those too, tap <b>Pick which…</b>" : ""))}</div>` +
    (w.hit ? `<button class="btn2" id="prop_all" style="width:100%" onclick="propApply(PROP.ids)">${w.hit === n ? `All ${n} gig${n === 1 ? "" : "s"} called “${esc(g.title)}”` : `Change ${w.hit} of the ${n}`}</button>` : "") +
    `<button class="btn2" style="width:100%;margin-top:10px" onclick="openSheet(propPick())">Pick which…</button>`;
}
function propPick() {
  const t = today(), gs = PROP.ids.map(gig).filter(Boolean), money = PROP.fields.some(k => MONEYF.includes(k)), list = listTxt([...new Set(PROP.fields.map(k => PNAME[k]))]);
  // Ticked to start with: the ones "All" would change (still to come; for the pay, not paid either). Ticking any other is your call.
  const ok = x => x.date >= t && !PROP.fields.some(k => keepsOwn(x, k));
  return shead("Pick which gigs", `<button class="back" onclick="openSheet(propAsk())">Back</button>`) +
    `<div style="margin:0 0 12px">${manySay(`You're changing the <b>${esc(list)}</b> on every gig you tick.${money ? " One that's already played or paid changes too if you tick it: a paid gig can end up owing the difference." : ""}`)}</div>
    <div class="chips" style="margin:0 0 10px"><button class="chip" onclick="document.querySelectorAll('.ppick').forEach(i=>i.checked=!!i.dataset.ok)">Upcoming only</button><button class="chip" onclick="document.querySelectorAll('.ppick').forEach(i=>i.checked=true)">All</button><button class="chip" onclick="document.querySelectorAll('.ppick').forEach(i=>i.checked=false)">None</button></div>
    <div class="card">${gs.map(x => `<label class="check"><input type="checkbox" class="ppick" value="${x.id}" data-d="${x.date}" ${ok(x) ? 'data-ok="1" checked' : ""}>${cal(x.date)}<div class="grow" style="min-width:0"><div class="t1 ell">${gno(x)}${esc(x.title)}${vis(x) ? "" : ` <span class="t2">(far ahead, hidden)</span>`}</div><div class="t2">${stHTML(status(x))}</div></div>${pill(takeHome(x), gigTier(takeHome(x)))}</label>`).join("")}</div>
    <button class="btn sbtn" data-nokeep onclick="propApply([...document.querySelectorAll('.ppick:checked')].map(i=>i.value),1)">Change the picked gigs</button>`;
}
// picked = ticked by hand in "Pick which…": everything is written. Otherwise ("All") a gig that's played or paid keeps its money (keepsOwn).
function propApply(ids, picked) {
  const src = gig(PROP.from); let n = 0;
  ids.forEach(xid => {
    const x = gig(xid); if (!x) return; const was = MONEYF.map(k => x[k] ?? "").join("|"), f = PROP.fields.filter(k => picked || !keepsOwn(x, k)); if (!f.length) return;
    f.forEach(k => { if (src[k] == null || src[k] === "") delete x[k]; else x[k] = src[k]; });
    if (f.includes("roomId") || f.includes("venueId")) x.roomId = x.venueId === src.venueId ? src.roomId || "" : "";
    if (x.invoice && x.invoice.sentAt && f.includes("terms")) x.invoice.terms = termsOf(x);
    if (MONEYF.map(k => x[k] ?? "").join("|") !== was) resplit(x);
    if (x.status === "paid" && paidTotal(x) < (+x.pay || 0)) x.status = x.invoice && x.invoice.sentAt ? "invoiced" : "booked";
    n++;
  });
  PROP = null; closeSheet(); save(); toast(n ? `Changed ${n + 1} gigs (this one + ${n})` : "Saved: only this gig");
}
