// A band's page: lineups, backups, pay split rules, and the new-group wizard.
VIEWS.band = id => {
  const b = band(id); if (!b) return backBtn("Back") + empty("Deleted.");
  const lid = ui.bandLineup[id] && b.lineups.find(l => l.id === ui.bandLineup[id]) ? ui.bandLineup[id] : (b.lineups[0] || {}).id;
  const lu = b.lineups.find(l => l.id === lid);
  const y = today().slice(0, 4), gs = D.gigs.filter(g => g.act === id && counts(g) && g.date.slice(0, 4) === y);
  let h = backBtn("Bands");
  h += `<div class="card pad" style="margin-top:8px"><button style="display:block;text-align:left;width:100%" onclick="bandEdit('${id}','name')"><h1 style="font-size:28px;margin:0">${esc(b.name)}</h1></button><div class="t2" style="font-size:15px;margin:2px 0 8px">${gs.length} gigs in ${y} · ${money(gs.reduce((a, g) => a + +g.pay, 0))}</div>
   ${prow("Short", b.short ? `<b>${esc(b.short)}</b> <span class="t2">· on gig rows</span>` : `${esc(initials(b.name, 4))} <span class="t2">(automatic)</span>`, `bandEdit('${id}','short')`)}
   ${prow("Invoices", `as ${esc(b.invoiceAs || b.name)}`, `bandEdit('${id}','inv')`)}
   <button class="btn2" style="width:100%;margin-top:12px" onclick="seeGigs('act','${b.id}')">${ICON.calendar} See ${esc(b.name)} gigs</button></div>`;
  h += `<div class="chips">${b.lineups.map(l => `<button class="chip ${l.id === lid ? "on" : ""}" onclick="ui.bandLineup['${id}']='${l.id}';render()">${esc(l.name)}</button>`).join("")}<button class="chip" onclick="lineupForm('${id}')">+ Lineup</button></div>`;
  if (lu) {
    h += sec("Starting lineup", `<button class="back" style="padding:0" onclick="lineupForm('${id}','${lu.id}')">Edit</button>`);
    h += `<div class="card">${capList("bl:" + lu.id, lu.members.map(mid => { const m = mus(mid); return m ? `<button class="row" onclick="go('musician','${m.id}')">${ring(m.name, "ink")}<div class="grow"><div class="t1">${esc(m.name)}${m.me ? " (you)" : ""}</div><div class="t2">${instList(m.inst)}</div></div><span class="tag" style="margin:0;background:var(--fill,var(--ink));color:#fff">Starting</span></button>` : ""; }).filter(Boolean), empty("Nobody in this lineup yet."))}</div>`;
  }
  h += sec("Backups", `<button class="back" style="padding:0" onclick="backupForm('${id}')">+ Add</button>`);
  h += `<div class="card">${capList("bb:" + id, b.backups.map((x, i) => `<button class="row" onclick="backupForm('${id}',${i})" style="align-items:flex-start"><span style="margin-top:2px">${instIcon(x.part)}</span><div class="grow"><div class="t1">${esc(x.part)}</div>${x.ids.map((mid, n) => { const m = mus(mid); return m ? `<div class="t2"><b style="color:var(--ink)">${["1st", "2nd", "3rd", "4th", "5th"][n] || n + 1 + "th"} call</b> · ${esc(m.name)}</div>` : ""; }).join("")}</div>${ICON.chev}</button>`), empty("No backups yet."))}</div>`;
  h += sec("Pay split", `<button class="back" style="padding:0" onclick="ruleForm('${id}')">+ Rule</button>`);
  const rules = b.rules && b.rules.length ? b.rules : [{ id: "", min: "", max: "", top: [], rest: "even" }];
  h += `<div class="card">${rules.map(r => { const t = ruleText(b, r); return `<button class="row" onclick="ruleForm('${id}'${r.id ? `,'${r.id}'` : ""})"><div class="grow"><div class="t1">${esc(t.range)}</div><div class="t2">${esc(t.text)}</div></div>${ICON.chev}</button>`; }).join("")}</div>
   <p class="hint" style="margin:8px 6px 0">New gigs for ${esc(b.name)} get paid out this way. You can still change any gig's split by hand.</p>`;
  h += `<button class="btn2 danger" style="width:100%;margin-top:20px" onclick="delBand('${id}')">Delete band</button>`;
  return h;
};
function bandEdit(id, part) {
  const b = band(id);
  const P = {
    name: ["Band name", () => field("Band name", input("b_name", b.name))],
    short: ["Short name", () => field("Short name", input("b_short", b.short || "", `placeholder="${esc(initials(b.name, 4))}" autocapitalize="characters" maxlength="6"`)) + `<p class="hint" style="margin:6px 4px 0">Shows on gig rows so the client's name fits (The Night Owls = TNO).</p>`],
    inv: ["Invoices go out as", () => field("Invoices go out as", input("b_inv", b.invoiceAs || "", `placeholder="${esc(b.name)}"`)) + `<p class="hint" style="margin:6px 4px 0">The name at the top of invoices for this band's gigs. Leave blank to use the band name.</p>`],
  }[part];
  partSheet(P[0], P[1](), `bandSavePart('${id}')`);
}
function bandSavePart(id) {
  const b = band(id);
  if (has("b_name")) { const n = val("b_name"); if (!n) return toast("Add a name"); if (!b.invoiceAs || b.invoiceAs === b.name) b.invoiceAs = n; b.name = n; }
  if (has("b_short")) b.short = val("b_short").toUpperCase();
  if (has("b_inv")) b.invoiceAs = val("b_inv") || b.name;
  closeSheet(); save(); toast("Saved");
}
function bandForm(id) {
  const b = id ? band(id) : { name: "" };
  openSheet(shead(id ? "Edit band" : "New band") + field("Band name", input("b_name", b.name, 'placeholder="The Night Owls"')) +
    `<div class="f2">${field("Invoices go out as", input("b_inv", b.invoiceAs || "", 'placeholder="Same as the band name"'))}<div style="flex:0 0 34%">${field("Short name", input("b_short", b.short || "", `placeholder="${esc(id ? initials(b.name, 4) : "LF")}" autocapitalize="characters" maxlength="6"`))}</div></div>` +
    (id ? "" : field("First lineup", input("b_lu", "Duo", 'placeholder="Duo, Trio, Full band…"'))) +
    `<button class="btn sbtn" onclick="saveBand(${id ? `'${id}'` : "null"})">${id ? "Save" : "Add band"}</button>` +
    (id ? `<button class="btn2 danger" style="width:100%;margin-top:10px" onclick="delBand('${id}')">Delete band</button>` : ""));
}
function saveBand(id) {
  const name = val("b_name"); if (!name) return toast("Add a name");
  const short = val("b_short").toUpperCase();
  if (id) { band(id).name = name; band(id).invoiceAs = val("b_inv") || name; band(id).short = short; }
  else { const b = { id: "b_" + uid(), name, short, invoiceAs: val("b_inv") || name, lineups: [{ id: "l_" + uid(), name: val("b_lu") || "Lineup", members: ["me"] }], backups: [] }; D.bands.push(b); closeSheet(); save(); go("band", b.id); return; }
  closeSheet(); save();
}
async function delBand(id) { if (!await ask("Delete this band?", "Its gigs stay, marked Solo.", { yes: "Delete", danger: true })) return; D.bands = D.bands.filter(b => b.id !== id); D.gigs.forEach(g => { if (g.act === id) { g.act = "solo"; g.lineupId = ""; } }); closeSheet(); save(); back(); }
const musChecks = (sel, ordered) => `<div class="card" id="pick">${D.musicians.map(m => `<label class="check"><input type="checkbox" value="${m.id}" ${sel.includes(m.id) ? "checked" : ""} ${ordered ? 'onchange="pickOrder(this)"' : ""}><div class="grow"><div class="t1">${esc(m.name)}${m.me ? " (you)" : ""}</div><div class="t2">${esc(m.inst.join(", "))}</div></div>${ordered ? `<b class="ord t2" style="color:var(--ink)">${sel.includes(m.id) ? ["1st", "2nd", "3rd", "4th", "5th"][sel.indexOf(m.id)] || "" : ""}</b>` : ""}</label>`).join("")}</div>`;
let order = [];
function pickOrder(el) {
  if (el.checked) order.push(el.value); else order = order.filter(x => x !== el.value);
  document.querySelectorAll("#pick label").forEach(l => { const v = l.querySelector("input").value, i = order.indexOf(v); l.querySelector(".ord").textContent = i < 0 ? "" : (["1st", "2nd", "3rd", "4th", "5th"][i] || i + 1 + "th") + " call"; });
}
function lineupForm(bid, lid) {
  const b = band(bid), l = lid ? b.lineups.find(x => x.id === lid) : { name: "", members: [] };
  openSheet(shead(lid ? "Edit lineup" : "New lineup") + field("Lineup name", input("l_name", l.name, 'placeholder="Duo, Trio, 5-piece…"')) + `<label class="f"><span>Who's in it</span></label>` + musChecks(l.members) +
    `<button class="btn sbtn" onclick="saveLineup('${bid}',${lid ? `'${lid}'` : "null"})">Save lineup</button>` +
    (lid && b.lineups.length > 1 ? `<button class="btn2 danger" style="width:100%;margin-top:10px" onclick="delLineup('${bid}','${lid}')">Delete lineup</button>` : ""));
}
function saveLineup(bid, lid) {
  const b = band(bid), name = val("l_name"); if (!name) return toast("Name the lineup");
  const members = [...document.querySelectorAll("#pick input:checked")].map(i => i.value);
  if (lid) Object.assign(b.lineups.find(x => x.id === lid), { name, members });
  else { const id = "l_" + uid(); b.lineups.push({ id, name, members }); ui.bandLineup[bid] = id; }
  closeSheet(); save();
}
async function delLineup(bid, lid) { if (!await ask("Delete this lineup?", "", { yes: "Delete", danger: true })) return; const b = band(bid); b.lineups = b.lineups.filter(x => x.id !== lid); closeSheet(); save(); }
function backupForm(bid, i) {
  const b = band(bid), x = i != null ? b.backups[i] : { part: "", ids: [] };
  order = x.ids.slice();
  openSheet(shead(i != null ? "Edit backups" : "Add backups") + field("Part", input("x_part", x.part, 'placeholder="Drums"')) + `<label class="f"><span>Tap in the order you'd call them</span></label>` + musChecks(x.ids, true) +
    `<button class="btn sbtn" onclick="saveBackup('${bid}',${i != null ? i : "null"})">Save</button>` +
    (i != null ? `<button class="btn2 danger" style="width:100%;margin-top:10px" onclick="delBackup('${bid}',${i})">Delete</button>` : ""));
  pickOrder({ checked: false, value: "" });
}
function saveBackup(bid, i) {
  const b = band(bid), part = val("x_part"); if (!part) return toast("Name the part");
  const x = { part, ids: order.slice() };
  if (i != null) b.backups[i] = x; else b.backups.push(x);
  closeSheet(); save();
}
function delBackup(bid, i) { band(bid).backups.splice(i, 1); closeSheet(); save(); }
const nm = id => { const m = mus(id); return m ? (m.me ? m.name + " (you)" : m.name) : "?"; };
function ruleText(b, r) {
  const range = r.min && r.max ? `Gigs ${money(r.min)}–${money(r.max - 1)}` : r.max ? `Gigs below ${money(r.max)}` : r.min ? `Gigs ${money(r.min)} and above` : (b.rules || []).some(hasRange) ? "All other gigs" : "Every gig";
  const top = (r.top || []).map(t => `${t.pct ? t.pct + "%" : money(t.amount)} to ${nm(t.who)} first`);
  const rest = !r.rest || r.rest === "even" ? "the rest split evenly" : "the rest: " + Object.entries(r.rest).filter(([, p]) => +p).map(([m, p]) => `${nm(m)} ${p}%`).join(", ");
  return { range, text: [...top, top.length ? rest : rest[0].toUpperCase() + rest.slice(1)].join(", then ") };
}
const bandPeople = b => [...new Set([...b.lineups.flatMap(l => l.members), ...b.backups.flatMap(x => x.ids)])].filter(mus);
let RF = null;
function ruleForm(bid, rid) {
  const b = band(bid), r = rid ? b.rules.find(x => x.id === rid) : { min: "", max: "", top: [], rest: "even" };
  const kind = r.min && r.max ? "between" : r.max ? "under" : r.min ? "over" : "any";
  RF = { bid, rid, kind, top: JSON.parse(JSON.stringify(r.top || [])), rest: r.rest === "even" || !r.rest ? "even" : { ...r.rest } };
  openSheet(shead(rid ? "Edit split rule" : "New split rule") +
    `<p class="hint" style="margin:0 4px">Example: below $500, $50 off the top to you for sound, the rest split evenly. Or above $1,000, your singer gets a flat $500 and the rest is yours.</p>` +
    `<label class="f"><span>For gigs that pay</span></label><div class="seg" id="rf_kseg">${[["any", "Any amount"], ["over", "Above"], ["under", "Below"], ["between", "Between"]].map(([k, l]) => `<button data-k="${k}" class="${kind === k ? "on" : ""}" onclick="RF.kind='${k}';rfKind()">${l}</button>`).join("")}</div>` +
    `<div class="f2" id="rf_amts">${field("From", moneyIn("rf_min", r.min || "", 'placeholder="1,000"'))}${field("Up to (not including)", moneyIn("rf_max", r.max || "", 'placeholder="500"'))}</div>` +
    `<div id="rf_err"></div>` +
    `<label class="f"><span>Off the top (fees, flat rates)</span></label><div id="rf_top"></div><button class="lnk" onclick="rfRead();RF.top.push({who:'me',amount:0});rfDraw()">+ Add one</button>` +
    `<label class="f"><span>Then the rest</span></label><div class="seg" id="rf_seg"><button data-k="even" onclick="rfRest(this)">Split evenly</button><button data-k="pct" onclick="rfRest(this)">By percent</button></div><div id="rf_pct"></div>` +
    `<button class="btn sbtn" onclick="rfSave()">Save rule</button>` + (rid ? `<button class="btn2 danger" style="width:100%;margin-top:10px" onclick="rfDel()">Delete rule</button>` : ""));
  rfKind(); rfDraw();
}
function rfKind() {
  const k = RF.kind; [...$("#rf_kseg").children].forEach(x => x.classList.toggle("on", x.dataset.k === k));
  $("#rf_min").closest("label").style.display = k === "over" || k === "between" ? "" : "none";
  $("#rf_max").closest("label").style.display = k === "under" || k === "between" ? "" : "none";
  $("#rf_amts").style.display = k === "any" ? "none" : ""; $("#rf_err").innerHTML = "";
}
function rfDraw() {
  const b = band(RF.bid), ppl = bandPeople(b).map(id => [id, nm(id)]);
  $("#rf_top").innerHTML = RF.top.map((t, i) => `<div class="card pad" style="margin-bottom:8px;padding:10px 12px"><div style="display:flex;gap:8px;align-items:center">${select("rf_who_" + i, ppl, t.who, 'class="in" aria-label="Who" style="flex:1;min-width:0;background-image:linear-gradient(45deg,transparent 50%,#8A8A93 50%),linear-gradient(135deg,#8A8A93 50%,transparent 50%);background-position:calc(100% - 18px) 52%,calc(100% - 13px) 52%;background-size:5px 5px;background-repeat:no-repeat;padding-right:32px"')}<button class="btn2 sm danger" style="flex:none" onclick="rfRead();RF.top.splice(${i},1);rfDraw()" aria-label="Remove">✕</button></div>
    <div style="display:flex;gap:8px;align-items:center;margin-top:8px"><span class="mi" style="flex:1"><b id="rf_sym_${i}">${t.pct ? "%" : "$"}</b><input id="rf_amt_${i}" class="in num" value="${t.pct || t.amount || ""}" inputmode="decimal" placeholder="0" aria-label="Gets"></span>${unitT("rf_u_" + i, !!t.pct).replace(/onclick="unitSet\(this\)"/g, `onclick="unitSet(this);$('#rf_sym_${i}').textContent=this.textContent"`)}</div></div>`).join("");
  [...$("#rf_seg").children].forEach(x => x.classList.toggle("on", x.dataset.k === (RF.rest === "even" ? "even" : "pct")));
  const lu = b.lineups[0], mem = lu ? lu.members : [];
  $("#rf_pct").innerHTML = RF.rest === "even" ? `<p class="hint" style="margin:6px 4px 0">Evenly among whoever plays the gig (its lineup).</p>` : `<div class="card" style="margin-top:8px">${[...new Set([...mem, ...Object.keys(RF.rest)])].filter(mus).map(m => `<div class="row" style="min-height:52px"><div class="grow t1">${esc(nm(m))}</div><input class="rf_p num in" data-m="${m}" value="${RF.rest[m] ?? ""}" inputmode="decimal" style="width:84px;min-height:44px" placeholder="0"> %</div>`).join("")}</div>`;
}
function rfRead() {
  RF.top = RF.top.map((t, i) => { const v = num(val("rf_amt_" + i)), w = val("rf_who_" + i) || t.who; return isPct("rf_u_" + i) ? { who: w, pct: v } : { who: w, amount: v }; });
  if (RF.rest !== "even") document.querySelectorAll(".rf_p").forEach(e => RF.rest[e.dataset.m] = +e.value || 0);
}
function rfRest(btn) { rfRead(); RF.rest = btn.dataset.k === "even" ? "even" : (() => { const b = band(RF.bid), mem = (b.lineups[0] || { members: [] }).members, o = {}; mem.forEach(m => o[m] = Math.round(100 / mem.length)); return o; })(); rfDraw(); }
// Two rules can't cover the same gig: a $500–$1,250 rule and a "$1,000 and up" rule would both claim a $1,100 gig.
const span = r => [r.min === "" || r.min == null ? 0 : +r.min, r.max === "" || r.max == null ? Infinity : +r.max];
const rangeWords = r => r.min && r.max ? `${money(r.min)} up to ${money(r.max)}` : r.max ? `below ${money(r.max)}` : r.min ? `${money(r.min)} and above` : "any amount";
function rfClash(b, r) {
  return (b.rules || []).find(x => x.id !== r.id && (hasRange(x) === hasRange(r)) && (() => { const [a1, a2] = span(x), [b1, b2] = span(r); return a1 < b2 && b1 < a2; })());
}
function rfSave() {
  rfRead();
  const k = RF.kind, b = band(RF.bid);
  if (RF.rest !== "even") { const sum = Object.values(RF.rest).reduce((a, p) => a + (+p || 0), 0); if (Math.round(sum) !== 100) return toast(`The percents add up to ${sum}%. Make them 100%.`); }
  const r = { id: RF.rid || "r_" + uid(), min: k === "over" || k === "between" ? num(val("rf_min")) || "" : "", max: k === "under" || k === "between" ? num(val("rf_max")) || "" : "", top: RF.top.filter(t => t.amount || t.pct), rest: RF.rest };
  if (k !== "any" && !hasRange(r)) return toast("Put in an amount");
  if (r.min && r.max && +r.min >= +r.max) return toast("The first amount has to be lower than the second");
  const clash = rfClash(b, r);
  if (clash) {
    $("#rf_err").innerHTML = `<div class="banner" style="margin:12px 0 0;background:var(--badbg,#FFECEA);box-shadow:0 0 0 1px var(--baded,#F6C4BF)"><b>That overlaps another rule.</b> ${hasRange(r) ? `You already have one for gigs ${rangeWords(clash)}. A gig in both ranges wouldn't know which split to use. Change the amounts here, or edit that rule first.` : "You already have a rule for any amount (the catch-all). Edit that one instead."}</div>`;
    $("#rf_err").scrollIntoView({ behavior: "smooth", block: "center" });
    return;
  }
  b.rules = (b.rules || []).filter(x => x.id !== r.id).concat(r);
  b.rules.sort((x, y) => hasRange(y) - hasRange(x)); // specific ranges before the catch-all
  closeSheet(); save(); toast("Split rule saved");
}
function rfDel() { const b = band(RF.bid); b.rules = b.rules.filter(x => x.id !== RF.rid); closeSheet(); save(); }
const actOpts = () => [["solo", "Solo"], ["__new", "+ New band…"], ...D.bands.map(b => [b.id, b.name])];
// Every pick is remembered on the picker, so backing out of "+ New band…" puts it back where it was.
function actPick(sel) { if (sel.value !== "__new") { sel.dataset.prev = sel.value; return false; } groupWizard(sel.id); return true; }
let GW = null;
const LU_NAMES = ["", "Solo", "Duo", "Trio", "4-piece", "5-piece", "6-piece", "7-piece", "8-piece"];
function groupWizard(selId) {
  // Leaving without saving (Back, a tap outside, a drag down) puts the picker back on what it was: the last pick, or Solo.
  pushSheet().dismiss = () => {
    if (!GW) return; const sel = document.getElementById(GW.selId); GW = null; if (!sel) return;
    const was = sel.dataset.prev || ([...sel.options].find(o => o.defaultSelected && o.value !== "__new") || {}).value || "solo";
    sel.value = was; sel.dispatchEvent(new Event("change", { bubbles: true }));
  };
  const me = D.musicians.find(m => m.me);
  GW = { selId, name: "", inv: "", lu: "", members: me ? [me.id] : [] };
  gwRender();
}
function gwRead() { if (!$("#gw_name")) return; GW.name = val("gw_name"); GW.inv = val("gw_inv"); GW.lu = val("gw_lu"); GW.members = [...document.querySelectorAll("#gw_mem input:checked")].map(i => i.value); GW.pct = GW.pct || {}; document.querySelectorAll(".gw_p").forEach(e => GW.pct[e.dataset.m] = +e.value || 0); }
function gwRender() {
  openSheet(shead("New band", `<button class="back" onclick="gwCancel()">Back</button>`) +
    `<p class="hint" style="margin:0 4px">Any band or act you play in. Change it any time in People › Bands.</p>` +
    field("Band name", input("gw_name", GW.name, 'placeholder="The Night Owls"')) +
    `<label class="f"><span>Who's in it</span></label><div class="card" id="gw_mem">${D.musicians.map(m => `<label class="check"><input type="checkbox" value="${m.id}" ${GW.members.includes(m.id) ? "checked" : ""}><div class="grow"><div class="t1">${esc(m.name)}${m.me ? " (you)" : ""}</div><div class="t2">${esc(m.inst.join(", "))}</div></div></label>`).join("")}</div>
    <div id="gw_add"><button class="back" onclick="gwAddPerson()">+ Add a person</button></div>` +
    `<div class="f2">${field("Lineup name", input("gw_lu", GW.lu, 'placeholder="Duo, Trio…"'))}${field("Invoices go out as", input("gw_inv", GW.inv, 'placeholder="Same as the name"'))}</div>` +
    `<label class="f"><span>How's the money split?</span></label><div class="seg" id="gw_seg"><button class="${GW.even !== false ? "on" : ""}" onclick="gwRead();GW.even=true;gwRender()">Evenly</button><button class="${GW.even === false ? "on" : ""}" onclick="gwRead();GW.even=false;gwRender()">By percent</button></div>` +
    (GW.even === false ? `<div class="card" style="margin-top:8px">${GW.members.map(m => `<div class="row" style="min-height:52px"><div class="grow t1">${esc(nm(m))}</div><input class="gw_p num" data-m="${m}" value="${(GW.pct || {})[m] ?? Math.round(100 / GW.members.length)}" type="number" inputmode="decimal" style="width:80px"> %</div>`).join("")}</div>` : "") +
    `<p class="hint" style="margin:6px 4px 0">Sound fees or flat rates for certain gigs? Add rules later on the band's page in People › Bands.</p>` +
    `<button class="btn sbtn" onclick="gwSave()">Save band</button>`);
}
// Adding a person opens its own sheet on top, so the group form underneath keeps everything you typed.
function gwAddPerson() {
  gwRead();
  pushSheet(shead("New person", `<button class="back" onclick="closeTop()">Cancel</button>`) +
    `<p class="hint" style="margin:0 4px">They'll go in this band, and in People › Musicians.</p>` +
    field("Name", input("gw_pname", "", 'placeholder="First name is fine"')) + `<label class="f"><span>Plays (tap all that apply)</span></label><input type="hidden" id="gw_pinst" value=""><div class="ichips" id="gw_pichips"></div>` +
    `<div class="f2">${field("Phone", input("gw_pphone", "", 'type="tel" autocomplete="off"'))}${field("Email", input("gw_pemail", "", 'type="email" autocomplete="off"'))}</div>` +
    `<button class="btn sbtn" onclick="gwSavePerson()">Add to band</button>`);
  instChips("gw_pinst", "gw_pichips");
}
function gwSavePerson() {
  const raw = val("gw_pname"); if (!raw) return toast("Add a name");
  const name = nameCase(raw);
  const m = { id: "m_" + uid(), name, roles: ["player"], inst: val("gw_pinst").split(",").map(x => x.trim()).filter(Boolean), note: "", phone: val("gw_pphone"), email: val("gw_pemail") };
  D.musicians.push(m); store(JSON.stringify(D)); schedulePush();
  closeTop(); gwRead(); GW.members.push(m.id); gwRender(); toast(name + " added");
}
function gwSave() {
  gwRead(); if (!GW.name) return toast("Name the band");
  let rest = "even";
  if (GW.even === false) { rest = {}; GW.members.forEach(m => rest[m] = GW.pct[m] ?? 0); const sum = Object.values(rest).reduce((a, p) => a + p, 0); if (Math.round(sum) !== 100) return toast(`The percents add up to ${sum}%. Make them 100%.`); }
  const b = { id: "b_" + uid(), name: GW.name, invoiceAs: GW.inv || GW.name, rules: [{ id: "r_" + uid(), min: "", max: "", top: [], rest }], lineups: [{ id: "l_" + uid(), name: GW.lu || LU_NAMES[GW.members.length] || GW.members.length + "-piece", members: GW.members }], backups: [] };
  D.bands.push(b); store(JSON.stringify(D)); schedulePush();
  const id = GW.selId; GW = null; toast(b.name + " saved");
  sheetPop({ [id]: b.id });
}
function gwCancel() { closeTop(); }
