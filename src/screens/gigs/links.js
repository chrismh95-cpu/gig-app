// Linked gigs: the Linked row, linking and unlinking, "only this / all linked", the link sheet, busy-season rules.
const monthsTxt = ms => { const a = ms.slice().sort((x, y) => x - y), run = a.every((m, i) => !i || m === a[i - 1] + 1); return run && a.length > 2 ? MON[a[0] - 1] + "–" + MON[a.at(-1) - 1] : a.map(m => MON[m - 1]).join(", "); };
const ruleWhat = r => [r.set.pay != null && money(r.set.pay), (r.set.start || r.set.end) && [r.set.start && ftime(r.set.start), r.set.end && ftime(r.set.end)].filter(Boolean).join("–"), r.set.act && (r.set.act === "solo" ? "Solo" : (band(r.set.act) || {}).name)].filter(Boolean).join(" · ");
// --- the Linked row on a gig, and linking / unlinking one gig
function linkRow(g) {
  const l = linkOf(g);
  if (!l) return `<div class="drow"><button class="dl" onclick="linkPick('${g.id}')"><span class="k">Linked</span><span class="v"><span class="add">+ Link with other gigs</span></span></button></div>`;
  const n = linked(l.id).length, sub = subName(g);
  return `<div class="drow"><button class="dl" onclick="seeGigs('link','${l.id}')"><span class="k">Linked</span><span class="v"><b>${esc(l.name)}</b>${sub ? ` · ${esc(sub)}` : ""} ›<br><span class="t2">${n} gig${n === 1 ? "" : "s"} · change one, or all at once</span></span></button><button class="dchg ped" onclick="linkSheet('${l.id}')" aria-label="Edit all ${n} linked gigs">${PENCIL}</button></div>`;
}
function linkPick(gid) {
  const g = gig(gid), k = normTitle(g.title), sibs = D.gigs.filter(x => x.id !== gid && !x.linkId && x.status !== "cancelled" && normTitle(x.title) === k && (!g.clientId || !x.clientId || x.clientId === g.clientId));
  pushSheet(shead("Link this gig") + `<p class="hint" style="margin:0 4px 10px">Linked gigs are the same gig over and over. Edit them in one place and changes apply everywhere, or change just one.</p>` +
    (sibs.length ? `<button class="btn" style="width:100%" onclick="linkNew('${gid}',1)">Link with the ${sibs.length} other “${esc(g.title)}” gig${sibs.length === 1 ? "" : "s"}</button>` : "") +
    (D.links.length ? `<div class="kicker" style="margin:14px 6px 6px">Or join</div><div class="card">${D.links.slice().sort((a, b) => a.name.localeCompare(b.name)).map(l => `<button class="row" onclick="linkJoin('${gid}','${l.id}')"><div class="grow"><div class="t1 ell">${esc(l.name)}</div><div class="t2">${linked(l.id).length} gigs</div></div>${ICON.chev}</button>`).join("")}</div><p class="hint" style="margin:8px 4px 0">${keepsOwn(g, "pay") ? `Joining gives this gig that link's name, client, venue and hours. Its pay${keepsOwn(g, "act") ? " and who played stay" : " stays"} as ${keepsOwn(g, "act") ? "they are" : "it is"}: it's already ${g.date < today() ? "played" : "paid"}.` : "Joining gives this gig that link's client, venue, pay and hours."}</p>` : "") +
    `<button class="btn2" style="width:100%;margin-top:12px" onclick="linkNew('${gid}',0)">Start a new link with just this gig</button>`);
}
function linkNew(gid, withSibs) {
  const g = gig(gid), k = normTitle(g.title), gs = [g, ...(withSibs ? D.gigs.filter(x => x.id !== gid && !x.linkId && x.status !== "cancelled" && normTitle(x.title) === k && (!g.clientId || !x.clientId || x.clientId === g.clientId)) : [])];
  makeLink(gs, g.title); closeSheet(); save(); toast(gs.length > 1 ? `Linked ${gs.length} gigs` : "Linked. Future gigs with this name join it");
}
function linkJoin(gid, lid) { joinLink(gig(gid), link(lid)); closeSheet(); save(); toast("Linked to “" + link(lid).name + "”"); }
function linkGroup(k) {
  const [t, cid] = k.split("|"), gs = D.gigs.filter(g => !g.linkId && g.status !== "cancelled" && normTitle(g.title) === t && (g.clientId || "") === cid);
  if (gs.length < 2) return; gs.sort((a, b) => b.date.localeCompare(a.date)); makeLink(gs, gs[0].title); closeSheet(); save(); toast(`Linked ${gs.length} gigs`);
}
// --- you changed a linked gig: all of them, only this one, or unlink it
let LK = null;
const listTxt = a => a.length > 2 ? a.slice(0, -1).join(", ") + " and " + a.at(-1) : a.join(" and ");
function linkAsk() {
  const g = gig(LK.gid), l = linkOf(g), n = linked(l.id).length, list = listTxt([...new Set(LK.fields.map(k => LNAME[k]))]);
  return shead("This gig is linked", `<button class="back" onclick="linkOnly()">Skip</button>`) +
    `<p style="margin:0 4px 14px">You changed the <b>${esc(list)}</b>. “${esc(l.name)}” links ${n} gig${n === 1 ? "" : "s"}.</p>
    <button class="btn" style="width:100%" onclick="linkOnly()">Only this gig</button>
    <p class="hint" style="margin:6px 4px 12px">It stays linked. This change is locked here ${ICON.lock}, so changes to all of them skip it.</p>
    <button class="btn2" style="width:100%" onclick="linkAll()">All ${n} linked gigs…</button>
    <button class="btn2" style="width:100%;margin-top:10px" onclick="linkCut()">Unlink this gig</button>`;
}
function linkOnly() { LK = null; closeSheet(); toast("Saved: only this gig"); }   // the lock was set when you saved
// What a gig has locked for itself (changed on that gig alone): a change to all of them skips it.
const lkOwn = (g, k) => !!(g.locks && g.locks[k]);
const linkWhat = (l, past, where = "", one = "gig") => n => `${plural(n, one)} linked as “${esc(l.name)}”${where}${past ? ", past and upcoming" : ""}`;
async function linkAll() {
  const g = gig(LK.gid), l = linkOf(g), n = linked(l.id).length, list = listTxt([...new Set(LK.fields.map(k => LNAME[k]))]), r = ruleOf(l, g);
  const inRule = r && LK.fields.some(k => r.set[k] != null && r.set[k] !== "");
  // The gigs each changed detail would reach (a busy-season detail only goes to that season's gigs), this one left out: it already has it.
  const reach = k => linked(l.id).filter(x => x !== g && (k === "title" || !(r && r.set[k] != null && r.set[k] !== "") || ruleOf(l, x) === r)), gs = [...new Set(LK.fields.flatMap(reach))];
  const w = manyWords(LK.fields, gs, LNAME, linkWhat(l, LK.fields.some(k => !MONEYF.includes(k)), "", "other gig"), lkOwn);
  if (w.hit && !await manyAsk(`Change the ${list} on ${inRule ? `the “${r.name}” gigs` : `all ${n} gigs`}?`, w.html, { yes: inRule ? "Change them" : `Change all ${n}` })) return;
  LK.fields.forEach(k => {
    delete g.locks[k]; const v = g[k] ?? "";
    if (k === "title") { l.name = v; linkPass(l, [k]); }
    else if (r && r.set[k] != null && r.set[k] !== "") { r.set[k] = v; linkPass(l, [k], x => ruleOf(l, x) === r); }
    else { l.d[k] = v; linkPass(l, [k]); }
  });
  if (!Object.keys(g.locks).length) delete g.locks;
  LK = null; closeSheet(); save(); toast(w.hit ? "Changed the linked gigs" : "Saved for the link. No other gig changed");
}
function linkCut() { const g = gig(LK.gid); delete g.linkId; delete g.locks; LK = null; closeSheet(); save(); toast("Unlinked: this gig is on its own now"); }
// --- the link itself: defaults, busy-season rules, notes, tips
function linkSheet(id) {
  const l = link(id); if (!l) return; const n = linked(id).length, d = l.d, acts = [["solo", "Solo"], ...D.bands.map(b => [b.id, b.name])];
  const by = (a, b) => a.name.localeCompare(b.name);
  const row = (r, kind) => `<button class="row" onclick="linkFirst('${id}',()=>linkRule('${id}','${r.id}','${kind}'))"><div class="grow"><div class="t1">${esc(r.name)}</div><div class="t2">${esc(monthsTxt(r.months))} · ${esc(kind === "tip" ? money(r.amount) + " in tips" : ruleWhat(r))}</div></div>${ICON.chev}</button>`;
  pushSheet(shead("Linked gigs") + `<p class="hint" style="margin:0 4px">What you save here changes all ${n} gig${n === 1 ? "" : "s"}, past and upcoming, except anything you changed on one gig by itself (${ICON.lock}). The pay and who's playing only change on gigs still to come: one that's played or paid keeps its own. Who wins: your usual → the client → linked → the gig.</p>` +
    field("Name", input("lk_name", l.name)) +
    `<div class="f2">${field("Client", select("lk_clientId", [["", "No client"], ...D.clients.slice().sort(by).map(c => [c.id, c.name])], d.clientId))}${field("Venue", select("lk_venueId", [["", "No venue"], ...D.venues.slice().sort(by).map(v => [v.id, v.name])], d.venueId))}</div>` +
    `<div class="f2">${field("Who's playing", select("lk_act", acts, d.act))}${field("Gig pays", moneyIn("lk_pay", d.pay))}</div>` +
    `<div class="f2">${field("Starts", input("lk_start", d.start, 'type="time"'))}${field("Ends", input("lk_end", d.end, 'type="time"'))}</div>` +
    field("Payment due", select("lk_terms", [["", "The client's terms"], ...TERMS], d.terms != null ? d.terms : "")) +
    field(`Notes for all ${n} linked gigs`, `<textarea id="lk_notes" rows="3" placeholder="The alarm code, where to park, who to ask for">${esc(l.notes || "")}</textarea>`) +
    field("Even on a slow night, tips are about", moneyIn("lk_tip", l.tipFloor || "", 'placeholder="0"')) +
    `<p class="hint" style="margin:6px 4px 0">A starting point for gigs where you didn't write tips down. Update them as you go.</p>` +
    `<button class="btn" data-keep style="width:100%;margin-top:14px" onclick="linkSave('${id}')">Save for all ${n}</button>` +
    sec("Busy season") + `<div class="card">${(l.rules || []).map(r => row(r, "rule")).join("") || empty("Same pay and hours all year.")}</div><button class="lnk" onclick="linkFirst('${id}',()=>linkRule('${id}','','rule'))">+ Add a busy season rule</button>` +
    ((l.tipRules || []).length ? `<div class="card" style="margin-top:8px">${l.tipRules.map(r => row(r, "tip")).join("")}</div>` : "") + `<button class="lnk" onclick="linkFirst('${id}',()=>linkRule('${id}','','tip'))">+ Add a busy season tip rule</button>` +
    `<button class="btn2" style="width:100%;margin-top:16px" onclick="linkFirst('${id}',()=>seeGigs('link','${id}'))">See all ${n} gigs ›</button>
     <button class="btn2 danger" style="width:100%;margin-top:10px" onclick="linkDel('${id}')">Unlink all ${n} gigs</button>`);
}
// Off to a rule or the list of gigs: what you changed here is saved first.
async function linkFirst(id, then) { if (typedIn(topLayer())) { await linkSave(id); if ($("#lk_name")) return; } then(); }
async function linkSave(id) {
  const l = link(id), d = l.d, name = val("lk_name"), gs = linked(id), n = gs.length; if (!name) return toast("Add a name");
  const nv = { clientId: val("lk_clientId"), venueId: val("lk_venueId"), act: val("lk_act"), pay: num(val("lk_pay")) || 0, start: val("lk_start"), end: val("lk_end") };
  const ch = Object.keys(nv).filter(k => String(d[k] ?? "") !== String(nv[k])); if (name !== l.name && name !== nameCase(l.name)) ch.push("title");
  // Payment terms aren't written onto gigs: gigs without their own simply follow the link's. Still a change to all of them, so it's in the question.
  const tv = val("lk_terms"), tch = String(d.terms ?? "") !== tv, w = manyWords(tch ? [...ch, "terms"] : ch, gs, { ...LNAME, terms: "payment terms" }, linkWhat(l, tch || ch.some(k => !MONEYF.includes(k))), (g, k) => k === "terms" ? lockedTerms(g) : lkOwn(g, k));
  if ((ch.length || tch) && n > 1 && w.hit && !await manyAsk(`Change the ${listTxt([...ch, ...(tch ? ["terms"] : [])].map(k => k === "terms" ? "payment terms" : LNAME[k]))} on all ${n} linked gigs?`, w.html, { yes: `Change all ${n}` })) return;
  if (ch.includes("venueId")) d.roomId = ""; if (ch.includes("act")) d.lineupId = "";
  Object.assign(d, nv); if (ch.includes("title")) l.name = name;
  if (tv === "") delete d.terms; else d.terms = +tv;
  l.notes = val("lk_notes"); l.tipFloor = num(val("lk_tip")) || 0;
  linkPass(l, ch); closeSheet(); save(); toast(ch.length || tch ? w.hit ? `Changed ${w.hit} linked gig${w.hit === 1 ? "" : "s"}` : "Saved for the link. No gig changed" : "Saved");
}
async function linkDel(id) { const n = linked(id).length; if (!await ask(`Unlink all ${n} gigs?`, "They keep their details; they just stop changing together.", { yes: "Unlink", danger: true })) return; D.gigs.forEach(g => { if (g.linkId === id) { delete g.linkId; delete g.locks; } }); D.links = D.links.filter(l => l.id !== id); if (ui.gf.link === id) { ui.gf.link = ""; ui.gf.sub = ""; } closeSheet(); save(); toast("Unlinked"); }
function linkNotes(id) {
  const l = link(id), n = linked(id).length;
  pushSheet(shead("Linked notes") + `<p class="hint" style="margin:0 4px">Shown on all ${n} linked gigs (the alarm code, where to park). For something about one night only, use that gig's own notes.</p>` +
    field(`Notes for all ${n}`, `<textarea id="ln_notes" rows="6">${esc(l.notes || "")}</textarea>`) + `<button class="btn sbtn" onclick="link('${id}').notes=val('ln_notes');closeSheet();save();toast('Saved on all ${n}')">Save for all ${n}</button>`);
}
// Busy-season rules: in these months the pay, hours or who plays is different (kind "rule"), or tips are (kind "tip").
let LR = null;
function linkRule(lid, rid, kind) {
  const l = link(lid), list = kind === "tip" ? (l.tipRules = l.tipRules || []) : (l.rules = l.rules || []), r = list.find(x => x.id === rid) || { name: "", months: [], set: {}, amount: "" };
  LR = { lid, rid, kind, months: new Set(r.months) };
  pushSheet(shead(kind === "tip" ? "Busy season tips" : "Busy season rule") +
    `<p class="hint" style="margin:0 4px">${kind === "tip" ? "Tips on a typical night in these months, for gigs where you didn't write them down." : "In these months these gigs pay differently, run different hours, or have a different lineup. Leave blank whatever stays the same."}</p>` +
    field("Name", input("lr_name", r.name, 'placeholder="Summer"')) +
    `<label class="f"><span>Months</span></label><div class="mgrid">${MON.map((m, i) => `<button type="button" class="chip ${LR.months.has(i + 1) ? "on" : ""}" aria-pressed="${LR.months.has(i + 1)}" onclick="const on=!LR.months.has(${i + 1});LR.months[on?'add':'delete'](${i + 1});this.classList.toggle('on',on);this.setAttribute('aria-pressed',on)">${m}</button>`).join("")}</div>` +
    (kind === "tip" ? field("Tips on a typical night", moneyIn("lr_amt", r.amount || "", 'placeholder="0"'))
      : field("Gig pays", moneyIn("lr_pay", r.set.pay ?? "", 'placeholder="Same as usual"')) + `<div class="f2">${field("Starts", input("lr_start", r.set.start || "", 'type="time"'))}${field("Ends", input("lr_end", r.set.end || "", 'type="time"'))}</div>` + field("Who's playing", select("lr_act", [["", "Same as usual"], ["solo", "Solo"], ...D.bands.map(b => [b.id, b.name])], r.set.act || ""))) +
    `<p id="lr_err" role="alert" style="display:none;margin:12px 4px 0;color:var(--red);font-weight:600;font-size:14px"></p>
    <button class="btn sbtn" onclick="linkRuleSave()">Save rule</button>` +
    (rid ? `<button class="btn2 danger" style="width:100%;margin-top:10px" onclick="linkRuleDel()">Delete this rule</button>` : ""));
}
// Saving or deleting a busy-season rule writes its pay, hours or band onto that season's gigs: asked first, in Picky's words.
function linkRuleAsk(l, fields, months, title) {
  const gs = linked(l.id).filter(g => months.includes(+g.date.slice(5, 7))), w = manyWords(fields, gs, LNAME, linkWhat(l, fields.some(k => !MONEYF.includes(k)), ` in ${monthsTxt(months)}`), lkOwn);
  return w.hit ? manyAsk(title(listTxt([...new Set(fields.map(k => LNAME[k]))]), gs.length), w.html, { yes: gs.length === 1 ? "Change it" : "Change them" }) : Promise.resolve(true);
}
async function linkRuleSave() {
  const { lid, rid, kind } = LR, l = link(lid), name = val("lr_name"), months = [...LR.months].sort((a, b) => a - b);
  const err = m => { const e = $("#lr_err"); e.textContent = m; e.style.display = "block"; e.scrollIntoView({ block: "center" }); };
  if (!name) return err("Give it a name, like Summer."); if (!months.length) return err("Pick at least one month.");
  if (kind === "tip") {
    const clash = l.tipRules.find(x => x.id !== rid && x.months.some(m => months.includes(m)));
    if (clash) return err(`“${clash.name}” already covers ${MON[clash.months.find(m => months.includes(m)) - 1]}. Two tip rules can't cover the same month.`);
    let r = l.tipRules.find(x => x.id === rid); if (!r) { r = { id: "r_" + uid() }; l.tipRules.push(r); }
    Object.assign(r, { name, months, amount: num(val("lr_amt")) || 0 });
  } else {
    const set = {}, p = val("lr_pay"); if (p !== "") set.pay = num(p) || 0; if (val("lr_start")) set.start = val("lr_start"); if (val("lr_end")) set.end = val("lr_end"); if (val("lr_act")) set.act = val("lr_act");
    if (!Object.keys(set).length) return err("Set at least one thing that changes: the pay, the hours or who's playing.");
    const clash = l.rules.find(x => x.id !== rid && x.months.some(m => months.includes(m)) && Object.keys(x.set).some(k => k in set));
    if (clash) return err(`“${clash.name}” already sets the ${LNAME[Object.keys(clash.set).find(k => k in set)]} for ${MON[clash.months.find(m => months.includes(m)) - 1]}. Two rules can't set the same thing in the same month.`);
    let r = l.rules.find(x => x.id === rid); const oldM = r ? r.months : [], oldK = r ? Object.keys(r.set) : [];
    const tm = [...new Set([...oldM, ...months])].sort((a, b) => a - b), fields = [...new Set([...oldK, ...Object.keys(set)])];
    if (!await linkRuleAsk(l, fields, tm, (list, n) => `Change the ${list} on ${plural(n, "linked gig")}?`)) return;
    if (!r) { r = { id: "r_" + uid() }; l.rules.push(r); }
    Object.assign(r, { name, months, set });
    linkPass(l, fields, g => tm.includes(+g.date.slice(5, 7)));
  }
  LR = null; closeSheet(); save(); linkSheet(lid); toast("Rule saved");
}
async function linkRuleDel() {
  const { lid, rid, kind } = LR, l = link(lid);
  if (kind === "tip") l.tipRules = l.tipRules.filter(x => x.id !== rid);
  else {
    const r = l.rules.find(x => x.id === rid);
    if (r && !await linkRuleAsk(l, Object.keys(r.set), r.months, (list, n) => `Put the ${list} back on ${plural(n, "linked gig")}?`)) return;
    l.rules = l.rules.filter(x => x.id !== rid); if (r) linkPass(l, Object.keys(r.set), g => r.months.includes(+g.date.slice(5, 7))); if (ui.gf.sub === rid) ui.gf.sub = "";
  }
  LR = null; closeSheet(); save(); linkSheet(lid); toast("Rule deleted");
}
