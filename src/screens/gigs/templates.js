// Old templates (links took over; kept so old data still loads) and picking a client or venue by name.
function applyTemplate(g, t) {
  Object.assign(g, { clientId: t.clientId || g.clientId, act: t.act || g.act, lineupId: t.lineupId || "", pay: +t.pay || g.pay, payouts: JSON.parse(JSON.stringify(t.payouts || [])), tplId: t.id });
  if (!g.venueId) g.venueId = t.venueId || "";
  if (g.venueId === t.venueId) g.roomId = t.roomId || "";
  if (!g.loadIn) g.loadIn = t.loadIn || "";
  if (!g.call && t.call) g.call = t.call;
  if (t.terms != null && g.terms == null) g.terms = t.terms;
  if (!g.start) { g.start = t.start; g.end = t.end; }
  delete g.needsInfo;
  if (t.isLink) { delete g.tplId; g.linkId = t.id; if (t.terms != null) delete g.terms; const l = link(t.id), r = ruleOf(l, g); if (r) linkPush(l, Object.keys(r.set).filter(k => k !== "start" && k !== "end"), x => x === g); }
}
// Marks an imported gig paid (a payment dated the gig day) or not. Only touches payments the import made.
function setPaid(g, paid) {
  g.payments = (g.payments || []).filter(p => p.note !== "Imported");
  if (paid && g.pay > 0 && g.date < today() && paidTotal(g) < g.pay) {   /* only what's still missing: a gig paid by hand (Got paid on Home) gets nothing added */ g.payments.push({ amount: Math.round((g.pay - paidTotal(g)) * 100) / 100, method: "Unknown", date: g.date, note: "Imported" }); g.status = "paid"; }
  else if (g.status === "paid" && paidTotal(g) < g.pay) g.status = "booked";
}
function fillFromTemplates() {
  let n = 0;
  D.gigs.filter(g => g.needsInfo).forEach(g => { const t = findTemplate(g); if (t) { applyTemplate(g, t); setPaid(g, g.date < addD(today(), -60)); n++; } });
  return n;
}
VIEWS.templates = () => {
  let h = backBtn("Gigs") + `<div class="top" style="margin-top:0"><h1>Templates</h1><button class="plus" aria-label="Add template" onclick="tplForm()">${ICON.plus}</button></div>`;
  h += `<p class="hint" style="margin:0 6px 12px">For gigs you play again and again. Calendar events with the same name (and place) fill in from a template by themselves. Hours change by season? Duplicate it and make a summer and a winter version.</p>`;
  if (!D.templates.length) return h + `<div class="card">${empty("No templates yet. Tap + or open any gig › Save as a template.")}</div>`;
  return h + `<div class="card">${D.templates.slice().sort((a, b) => a.name.localeCompare(b.name)).map(t => {
    const c = client(t.clientId), v = venue(t.venueId), th = takeHome(t);
    return `<button class="row" onclick="tplForm('${t.id}')"><div class="grow" style="min-width:0"><div class="t1 ell">${esc(t.name)}</div><div class="t2 ell">${esc([c && c.name, v && v.name, t.start && ftime(t.start) + (t.end ? "–" + ftime(t.end) : ""), t.act === "solo" ? "Solo" : (band(t.act) || {}).name].filter(Boolean).join(" · "))}</div></div>${t.pay ? pill(th, gigTier(th)) : ""}${ICON.chev}</button>`;
  }).join("")}</div>`;
};
function pickClient() {
  let id = val("g_client");
  if (id === "__new") { const name = val("g_newname"); if (!name) return null; id = "c_" + uid(); D.clients.push({ id, name, kind: "", city: "", contacts: [], notes: "" }); }
  return id;
}
function pickVenue() {
  let id = val("g_venueId");
  if (id === "__new") { const name = val("g_newvname"); if (!name) return null; const v = newVenue({ name, address: val("g_newvaddr") }); D.venues.push(v); id = v.id; }
  return id;
}
function tplForm(id) {
  REOPEN = () => tplForm(id);
  const t = id ? D.templates.find(x => x.id === id) : newTpl({ act: D.bands[0] ? D.bands[0].id : "solo" });
  const clients = [["", "No client"], ["__new", "+ New client…"], ...D.clients.slice().sort((a, b) => a.name.localeCompare(b.name)).map(c => [c.id, c.name])];
  openSheet(shead(id ? "Edit template" : "New template") +
    field("Template name", input("t_name", t.name, 'placeholder="Driftwood Fridays (summer)"')) +
    field("Gig name", input("t_title", t.title, 'placeholder="Friday night"')) +
    field("Fills in calendar events called", input("t_match", t.match || t.title, 'placeholder="Same as the gig name"')) +
    field("Client", select("g_client", clients, t.clientId, `onchange="showNew('g_newc',this.value==='__new','g_newname')"`)) +
    `<div id="g_newc" style="display:none">${field("New client's name", input("g_newname", ""))}</div>` +
    `<div class="f2">${field("Venue", select("g_venueId", [["", "No venue"], ["__new", "+ New venue…"], ...D.venues.slice().sort((a, b) => a.name.localeCompare(b.name)).map(v => [v.id, v.name])], t.venueId || "", 'onchange="fillRooms(null,1)"'))}<div id="g_rm"></div></div>` +
    `<div id="g_newv" style="display:none">${field("New venue's name", input("g_newvname", ""))}${field("Address (for directions)", input("g_newvaddr", ""))}</div>` +
    `<div class="f2">${field("Who's playing", select("g_act", actOpts(), t.act, 'onchange="actPick(this)||fillLineups()"'))}<div id="g_lu"></div></div>` +
    `<div class="f2">${field("Load-in", input("g_loadIn", t.loadIn, 'type="time"'))}${field("Start", input("g_start", t.start, 'type="time"'))}${field("End", input("g_end", t.end, 'type="time"'))}</div>` + callField(t.call) +
    `<div class="f2">${field("Pay", moneyIn("t_pay", t.pay || "", 'placeholder="300"'))}${field("Status", select("t_status", STATUS_OPTS.filter(x => !["invoiced", "paid"].includes(x[0])), t.status || "booked"))}</div>` +
    field("Payment due", select("t_terms", [["", "Usual"], ...TERMS], t.terms != null ? t.terms : "")) +
    field("Notes", `<textarea id="g_notes" rows="2">${esc(t.notes)}</textarea>`) +
    `<button class="btn sbtn" onclick="tplSave(${id ? `'${id}'` : "null"})">Save template</button>` +
    (id ? `<div class="btns" style="margin-top:10px"><button class="btn2" onclick="tplGig('${id}')">Make a gig</button><button class="btn2" onclick="tplDup('${id}')">Duplicate</button></div>
      <button class="btn2 danger" style="width:100%;margin-top:10px" onclick="tplDel('${id}')">Delete template</button>${(t.payouts || []).length ? `<p class="hint" style="margin:10px 6px 0">Also copies its pay split (${t.payouts.length} payout${t.payouts.length === 1 ? "" : "s"}).</p>` : ""}` : ""));
  fillLineups(t.lineupId); fillRooms(t.roomId);
}
function tplSave(id) {
  const name = val("t_name") || val("t_title"), title = val("t_title") || val("t_name");
  if (!name) return toast("Give the template a name");
  const clientId = pickClient(); if (clientId === null) return toast("Name the new client");
  const venueId = pickVenue(); if (venueId === null) return toast("Name the new venue");
  const t = id ? D.templates.find(x => x.id === id) : newTpl();
  Object.assign(t, { name, title, match: val("t_match") || title, clientId, venueId, roomId: venueId ? val("g_roomId") : "", act: val("g_act"), lineupId: val("g_lineup"), loadIn: val("g_loadIn"), call: val("g_call"), status: val("t_status") || "booked", terms: val("t_terms") === "" ? null : +val("t_terms"), start: val("g_start"), end: val("g_end"), pay: num(val("t_pay")) || 0, notes: val("g_notes") });
  if (!id) D.templates.push(t);
  const n = fillFromTemplates();
  closeSheet(); save(); toast(n ? `Saved. ${n} imported gig${n === 1 ? "" : "s"} filled in from it` : "Template saved");
}
function tplDup(id) {
  const c = { ...JSON.parse(JSON.stringify(D.templates.find(x => x.id === id))), id: "t_" + uid() };
  c.name += " (copy)"; D.templates.push(c); save(); tplForm(c.id); toast("Copy made. Rename it and change the hours.");
}
async function tplDel(id) { if (!await ask("Delete this template?", "Gigs made from it stay.", { yes: "Delete", danger: true })) return; D.templates = D.templates.filter(x => x.id !== id); closeSheet(); save(); }
function tplGig(id) { closeSheet(); gigForm(); $("#g_tpl").value = id; tplFill(id); }
function tplFill(id) {
  const lk = link(id), t = lk ? { title: lk.name, ...lk.d } : D.templates.find(x => x.id === id); if (!t) return;
  const sv = (k, v) => { const e = $("#" + k); if (e) e.value = v == null ? "" : v; };
  sv("g_title", t.title); sv("g_client", t.clientId); sv("g_venueId", t.venueId); fillRooms(t.roomId);
  sv("g_act", t.act); fillLineups(t.lineupId); sv("g_loadIn", t.loadIn); if (t.call) { const w = $("#g_callw"); if (w) w.innerHTML = field("Call time", input("g_call", t.call, 'type="time"')); else sv("g_call", t.call); } if (t.status) sv("g_status", t.status); if (t.terms != null) sv("g_terms", t.terms); sv("g_start", t.start); sv("g_end", t.end); sv("g_pay", t.pay || ""); if (!val("g_notes")) sv("g_notes", t.notes);
  if ($("#g_cut")) { delete $("#g_cut").dataset.touched; gigCut(); } reqSweep();
}
function tplFromGig(gid) {
  const g = gig(gid);
  const t = newTpl({ name: g.title, title: g.title, match: g.title, clientId: g.clientId, venueId: g.venueId, roomId: g.roomId, act: g.act, lineupId: g.lineupId, loadIn: g.loadIn, call: g.call || "", terms: g.terms != null ? g.terms : null, status: ["inquiry", "booked"].includes(g.status) ? g.status : "booked", start: g.start, end: g.end, pay: g.pay, payouts: JSON.parse(JSON.stringify(g.payouts || [])) });
  D.templates.push(t); fillFromTemplates(); save(); tplForm(t.id); toast("Template saved. Rename it if you like.");
}
