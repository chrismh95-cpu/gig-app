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
  h += `<div class="chips" id="b_lus">${b.lineups.map(l => `<button class="chip ${l.id === lid ? "on" : ""}" onclick="ui.bandLineup['${id}']='${l.id}';render()">${esc(l.name)}</button>`).join("")}<button class="chip" onclick="lineupForm('${id}')">+ Lineup</button></div>`;
  if (lu) {
    h += sec("Starting lineup", `<button class="back" style="padding:0" onclick="lineupForm('${id}','${lu.id}')">Edit</button>`, "", "b_start");
    h += `<div class="card">${capList("bl:" + lu.id, lu.members.map(mid => { const m = mus(mid); return m ? `<button class="row" onclick="go('musician','${m.id}')">${ring(m.name, "ink")}<div class="grow"><div class="t1">${esc(m.name)}${m.me ? " (you)" : ""}</div><div class="t2">${instList(m.inst)}</div></div><span class="tag" style="margin:0;background:var(--fill,var(--ink));color:#fff">Starting</span></button>` : ""; }).filter(Boolean), empty("Nobody in this lineup yet."))}</div>`;
  }
  h += sec("Backups", `<button class="back" id="b_bkadd" style="padding:0" onclick="backupForm('${id}')">+ Add</button>`, "", "b_bk");
  h += `<div class="card">${capList("bb:" + id, b.backups.map((x, i) => `<button class="row" onclick="backupForm('${id}',${i})" style="align-items:flex-start"><span style="margin-top:2px">${instIcon(x.part)}</span><div class="grow"><div class="t1">${esc(x.part)}</div>${x.ids.map((mid, n) => { const m = mus(mid); return m ? `<div class="t2"><b style="color:var(--ink)">${["1st", "2nd", "3rd", "4th", "5th"][n] || n + 1 + "th"} call</b> · ${esc(m.name)}</div>` : ""; }).join("")}</div>${ICON.chev}</button>`), empty("No backups yet."))}</div>`;
  h += sec("Pay split", `<button class="back" id="b_rule" style="padding:0" onclick="ruleForm('${id}')">+ Rule</button>`, "", "b_split");
  const rules = b.rules && b.rules.length ? b.rules : [{ id: "", min: "", max: "", top: [], rest: "even" }];
  h += `<div class="card">${rules.map(r => { const t = ruleText(b, r); return `<button class="row" onclick="ruleForm('${id}'${r.id ? `,'${r.id}'` : ""})"><div class="grow"><div class="t1">${esc(t.range)}</div><div class="t2">${esc(t.text)}</div></div>${ICON.chev}</button>`; }).join("")}</div>
   <p class="hint" style="margin:8px 6px 0">Gigs still to come for ${esc(b.name)} get paid out this way. Gigs you've already played keep the split they had. You can still change any gig's split by hand.</p>`;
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
// A lineup or a split rule is about to change the split of gigs still to come: asked first, with the count (passAsk, gig-form.js).
const splitAsk = (n, b, how) => passAsk(n, plural(n, "upcoming gig"), [`${n === 1 ? "Its" : "Their"} split follows ${b.name}'s ${how}.`, "Gigs you've already played keep the split they had. Gigs with their own split (locked) don't change."]);
const keepsLine = (n, what) => n ? `${plural(n, "played gig")} keep${n === 1 ? "s" : ""} ${what}.` : "";
async function delBand(id) {
  const t = today(), gs = D.gigs.filter(g => g.act === id && g.status !== "cancelled"), pl = gs.filter(g => g.date < t).length, up = gs.length - pl;
  if (!await ask("Delete this band?", ["Its gigs stay, marked Solo.", keepsLine(pl, "what everyone was paid"), up ? `${plural(up, "upcoming gig")} keep${up === 1 ? "s" : ""} the split ${up === 1 ? "it has" : "they have"} now. Change it on the gig if it's not right any more.` : ""].filter(Boolean).join("\n"), { yes: "Delete", danger: true })) return;
  D.bands = D.bands.filter(b => b.id !== id);
  // Every gig keeps what it pays out as rows of its own (ownSplit), so editing the gig later can't wipe what the others got.
  D.gigs.forEach(g => { if (g.act === id) { g.act = "solo"; g.lineupId = ""; ownSplit(g); delete g.splitLock; } });
  (D.links || []).forEach(l => { if (l.d.act === id) { l.d.act = "solo"; l.d.lineupId = ""; } (l.rules || []).forEach(r => { if (r.set.act === id) delete r.set.act; }); l.rules = (l.rules || []).filter(r => Object.keys(r.set).length); });
  closeSheet(); save(); back();
}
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
async function saveLineup(bid, lid) {
  const b = band(bid), name = val("l_name"); if (!name) return toast("Name the lineup");
  const members = [...document.querySelectorAll("#pick input:checked")].map(i => i.value);
  // Gigs still to come follow the lineup. If their split would come out different, say so first, with the count.
  if (lid && !await splitAsk(splitMoves([{ ...b, lineups: b.lineups.map(x => x.id === lid ? { ...x, members } : x) }]).length, b, "new lineup")) return;
  if (lid) Object.assign(b.lineups.find(x => x.id === lid), { name, members });
  else { const id = "l_" + uid(); b.lineups.push({ id, name, members }); ui.bandLineup[bid] = id; }
  closeSheet(); save();
}
// Deleting a lineup: gigs still to come that use it move to another one (asked which, when there are several), and their
// split follows that one. Played gigs keep what everyone was paid: their rows become their own (ownSplit), since the lineup is gone.
async function delLineup(bid, lid, to) {
  const b = band(bid), lu = b.lineups.find(x => x.id === lid), others = b.lineups.filter(x => x.id !== lid), t = today(); if (!lu || !others.length) return;
  const uses = g => g.act === bid && (b.lineups.find(x => x.id === g.lineupId) || b.lineups[0]).id === lid, live = D.gigs.filter(g => uses(g) && g.status !== "cancelled"), up = live.filter(g => g.date >= t).length, pl = live.length - up;
  if (up && others.length > 1 && !to) return void pushSheet(shead("Delete this lineup") + `<p class="hint" style="margin:0 4px 10px">${plural(up, "upcoming gig")} use${up === 1 ? "s" : ""} ${esc(lu.name)}. Which lineup should ${up === 1 ? "it" : "they"} move to?</p><div class="card" id="dl_to">${others.map(x => `<button class="row" onclick="closeTop();delLineup('${bid}','${lid}','${x.id}')"><div class="grow"><div class="t1">${esc(x.name)}</div><div class="t2">${esc(listed(x.members.map(m => (mus(m) || {}).name).filter(Boolean)))}</div></div>${ICON.chev}</button>`).join("")}</div>`);
  const dest = others.find(x => x.id === to) || others[0];
  if (!await ask("Delete this lineup?", [up ? `${plural(up, "upcoming gig")} use${up === 1 ? "s" : ""} it. ${up === 1 ? "It moves" : "They move"} to ${dest.name}, and ${up === 1 ? "its" : "their"} split follows that lineup.` : "", keepsLine(pl, "what everyone was paid")].filter(Boolean).join("\n"), { yes: "Delete", danger: true })) return;
  D.gigs.forEach(g => { if (!uses(g)) return; if (g.date >= t) g.lineupId = dest.id; else if (follows(g)) ownSplit(g); });
  (D.links || []).forEach(l => { if (l.d.act === bid && l.d.lineupId === lid) l.d.lineupId = dest.id; });
  b.lineups = others; closeSheet(); save();
}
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
const topNm = t => t.who ? nm(t.who) : t.name || "Someone";
const listed = l => l.length < 3 ? l.join(" and ") : l.slice(0, -1).join(", ") + " and " + l[l.length - 1];
function ruleText(b, r) {
  const range = r.min && r.max ? `Gigs ${money(r.min)}–${money(r.max - 1)}` : r.max ? `Gigs below ${money(r.max)}` : r.min ? `Gigs ${money(r.min)} and above` : (b.rules || []).some(hasRange) ? "All other gigs" : "Every gig";
  const top = (r.top || []).map(t => `${t.pct ? t.pct + "%" : money(t.amount)} to ${topNm(t)}`), left = !r.rest || r.rest === "even" ? [] : Object.entries(r.rest).filter(([m, p]) => +p && mus(m));
  const rest = !r.rest || r.rest === "even" ? (r.top || []).some(t => t.whole) ? "the rest split evenly among the others" : "the rest split evenly" : left.length === 1 && +left[0][1] === 100 ? `the rest to ${nm(left[0][0])}` : "the rest: " + left.map(([m, p]) => `${nm(m)} ${p}%`).join(", ");
  return { range, text: top.length ? `${listed(top)} first, then ${rest}` : rest[0].toUpperCase() + rest.slice(1) };
}
// ---- A split rule, in the order the money goes out: sound and others · bandmates on a special rate · the rest ----
// Saved as { top: [{ who, amount | pct, whole? } or { who: "", name, amount | pct }], rest: "even" | { id: percent } }. Someone in `top` who's
// in the band has a special rate; anyone else is "sound guy or other". `whole` = their flat rate is their whole pay: they're left out
// of an even split of the rest (logic/money.ts, splitBy).
const bandMates = b => [...new Set(b.lineups.flatMap(l => l.members))].filter(mus);
let RF = null;   // { bid, rid, kind, oth: [], sp: [], rest, hand: ids whose percent was typed, all: show musicians too }
// Which percents of a saved rule somebody chose. The ones that are (about) the same as another were evened out, or are 0:
// those move when you type a new number, the rest stay. With two people the other one always follows.
function typed(rest) { const l = rest && rest !== "even" ? Object.entries(rest).map(([m, p]) => [m, +p || 0]) : []; return new Set(l.length < 3 ? [] : l.filter(([m, p]) => p && !l.some(([n, q]) => n !== m && Math.abs(p - q) <= 1.01)).map(x => x[0])); }
function ruleForm(bid, rid) {
  const b = band(bid), r = rid ? b.rules.find(x => x.id === rid) : { min: "", max: "", top: [], rest: "even" }, mates = bandMates(b), top = JSON.parse(JSON.stringify(r.top || []));
  const kind = r.min && r.max ? "between" : r.max ? "under" : r.min ? "over" : "any";
  RF = { bid, rid, kind, oth: top.filter(t => !mates.includes(t.who)), sp: top.filter(t => mates.includes(t.who)), rest: r.rest === "even" || !r.rest ? "even" : { ...r.rest }, hand: typed(r.rest), all: false };
  RF.pay = rfPay().join();
  openSheet(shead(rid ? "Edit split rule" : "New split rule") +
    `<label class="f" style="margin-top:0"><span>For gigs that pay</span></label><div class="seg" id="rf_kseg">${[["any", "Any amount"], ["over", "Above"], ["under", "Below"], ["between", "Between"]].map(([k, l]) => `<button data-k="${k}" class="${kind === k ? "on" : ""}" onclick="RF.kind='${k}';rfKind()">${l}</button>`).join("")}</div>` +
    `<div class="f2" id="rf_amts">${field("From", moneyIn("rf_min", r.min || "", 'placeholder="1,000"'))}${field("Up to (not including)", moneyIn("rf_max", r.max || "", 'placeholder="500"'))}</div>` +
    `<div id="rf_err"></div>` +
    `<section class="rf-s"><h3><b>1</b> Sound guy or other</h3><p class="hint">Not in the band. Paid first, before anyone splits anything.</p><div id="rf_oth"></div><button class="lnk" onclick="rfAdd('oth')">+ Add someone</button></section>` +
    `<section class="rf-s"><h3><b>2</b> Special rate</h3><p class="hint">A bandmate with a deal of their own.</p><div id="rf_sp"></div><button class="lnk" id="rf_addsp" onclick="rfAdd('sp')">+ Add a bandmate</button></section>` +
    `<section class="rf-s"><h3><b>3</b> The rest</h3><p class="hint" id="rf_why"></p><div class="seg" id="rf_seg"><button data-k="even" onclick="rfRest(this)">Split evenly</button><button data-k="pct" onclick="rfRest(this)">By percent</button></div><div id="rf_pct"></div></section>` +
    `<p class="rf-sum" id="rf_sum" role="status"></p>` +
    `<button class="btn sbtn" onclick="rfSave()">Save rule</button>` + (rid ? `<button class="btn2 danger" style="width:100%;margin-top:10px" onclick="rfDel()">Delete rule</button>` : ""));
  const s = $("#rf_oth").closest(".sheet"); s.addEventListener("input", rfLive);
  rfKind(); rfDraw();
}
function rfKind() {
  const k = RF.kind; [...$("#rf_kseg").children].forEach(x => x.classList.toggle("on", x.dataset.k === k));
  $("#rf_min").closest("label").style.display = k === "over" || k === "between" ? "" : "none";
  $("#rf_max").closest("label").style.display = k === "under" || k === "between" ? "" : "none";
  $("#rf_amts").style.display = k === "any" ? "none" : ""; $("#rf_err").innerHTML = "";
}
const rfPay = () => RF.sp.filter(isPay).map(t => t.who);   // whose special rate is their pay, so they're not in the rest
// Who shares the rest: the first lineup, anyone on a special rate, and anyone the rule already names.
const rfIds = () => { const b = band(RF.bid), lu = b.lineups[0]; return [...new Set([...(lu ? lu.members : []), ...RF.sp.map(t => t.who), ...(RF.rest === "even" ? [] : Object.keys(RF.rest))])].filter(mus); };
const rfOut = () => new Set(rfPay().filter(i => !RF.hand.has(i)));
// Does someone in the band only play in a lineup the percent list doesn't show (it shows the first lineup and anyone on a special rate)?
// Then a flat rate that's someone's pay leaves the rest on "Split evenly": whoever played that night shares it, minus that person.
// (Flipping to By percent would only name the first lineup's people. In a band with one lineup it still flips, as it always has.)
const rfWide = () => { const b = band(RF.bid), lu = b.lineups[0], shown = new Set([...(lu ? lu.members : []), ...RF.sp.map(t => t.who)]); return bandMates(b).some(m => !shown.has(m)); };
// Who can be picked outside the band: people who run sound, everyone else once you ask for them, someone new, or just a name.
function rfWhoOpts(t) {
  const mates = bandMates(band(RF.bid)), l = D.musicians.filter(m => !mates.includes(m.id) && (RF.all || (m.roles || []).includes("sound") || m.id === t.who)).sort((a, b) => a.name.localeCompare(b.name));
  return [["", "Pick someone"], ["__new", "+ New person…"], ...l.map(m => [m.id, m.name]), ["__name", "Other (just a name)"]];
}
function rfDraw() {
  const b = band(RF.bid), mates = bandMates(b);
  const amt = (k, t, i) => `<div class="rf-a"><span class="mi${t.pct != null ? " pc" : ""}"><b>${t.pct != null ? "%" : "$"}</b><input id="rf_${k}_a${i}" class="in num" value="${t.pct || t.amount || ""}" inputmode="decimal" placeholder="0" aria-label="Gets"></span>${unitT(`rf_${k}_u${i}`, t.pct != null).replace(/onclick="unitSet\(this\)"/g, 'onclick="unitSet(this);rfLive()"')}</div>`;
  const row = (k, t, i, who, more = "") => `<div class="card pad rf-r"><div class="rf-a">${who}<button class="btn2 sm danger" style="flex:none" onclick="rfRead();RF.${k}.splice(${i},1);rfAuto();rfDraw()" aria-label="Remove">✕</button></div>${amt(k, t, i)}${more}</div>`;
  $("#rf_oth").innerHTML = RF.oth.map((t, i) => row("oth", t, i, t.name != null && !t.who ? input("rf_oth_n" + i, t.name, 'class="in" placeholder="Who, or what for" aria-label="Name"') : select("rf_oth_w" + i, rfWhoOpts(t), t.who, `class="in" aria-label="Sound guy or other" onchange="rfWho(${i},this.value)"`))).join("") + (RF.oth.some(t => t.name == null || t.who) && !RF.all && D.musicians.some(m => !mates.includes(m.id) && !(m.roles || []).includes("sound")) ? `<button class="lnk" id="rf_all" style="margin-right:14px" onclick="rfRead();RF.all=true;rfDraw();toast('Everyone in Musicians is on the list now')">Show musicians too</button>` : "");
  const free = mates.filter(m => !RF.sp.some(t => t.who === m));
  $("#rf_sp").innerHTML = RF.sp.map((t, i) => row("sp", t, i, select("rf_sp_w" + i, mates.filter(m => m === t.who || free.includes(m)).map(m => [m, nm(m)]), t.who, 'class="in" aria-label="Bandmate" onchange="rfRead();rfAuto();rfDraw()"'), `<p class="hint rf-n" data-i="${i}"></p>`)).join("");
  $("#rf_addsp").hidden = !free.length;
  rfDrawRest();
}
function rfDrawRest() {
  [...$("#rf_seg").children].forEach(x => x.classList.toggle("on", x.dataset.k === (RF.rest === "even" ? "even" : "pct")));
  $("#rf_pct").innerHTML = RF.rest === "even" ? "" : (rfWide() ? `<p class="hint" id="rf_wide" style="margin:8px 4px 0">On a night someone else plays too (another lineup, a sub), they get an even share and these percents split what's left. Whoever didn't play isn't counted.</p>` : "") + `<div class="card" style="margin-top:8px">${rfIds().map(m => `<div class="row" style="min-height:58px"><div class="grow"><div class="t1 ell">${esc(nm(m))}</div><div class="t2" data-paid="${m}"></div></div>${pctIn("", RF.rest[m] ?? 0, `class="rf_p num in" data-m="${m}" aria-label="${esc(nm(m))}'s percent"`)}</div>`).join("")}</div><p class="hint" id="rf_left" role="status" style="margin:8px 4px 0"></p>`;
  rfSay();
}
function rfAdd(k) {
  rfRead(); if (k === "oth") RF.oth.push({ who: "", amount: 0 }); else { const m = bandMates(band(RF.bid)).find(m => !RF.sp.some(t => t.who === m)); if (m) RF.sp.push({ who: m, amount: 0 }); }
  rfDraw(); const e = $(`#rf_${k} .rf-r:last-of-type`) || [...document.querySelectorAll(`#rf_${k} .rf-r`)].pop(); if (e) centerOn(e);
}
function rfWho(i, v) {
  rfRead(); const t = RF.oth[i];
  if (v === "__name") { t.who = ""; t.name = ""; } else if (v === "__new") { t.who = ""; rfDraw(); return rfNew(i); } else { t.who = v; delete t.name; }
  rfDraw();
}
// Someone new, from inside the rule: they land in People › Musicians (as sound) and in the rule.
function rfNew(i) {
  pushSheet(shead("New person", `<button class="back" onclick="closeTop()">Cancel</button>`) + `<p class="hint" style="margin:0 4px">They'll be in People › Musicians too.</p>` + rfield("Name", input("rn_name", "", 'placeholder="First name is fine"'), "Who is it?") +
    field("What they do", select("rn_role", [["sound", "Runs sound"], ["player", "Plays"], ["other", "Something else"]], "sound")) + field("Phone", input("rn_phone", "", 'type="tel" autocomplete="off"')) + `<button class="btn sbtn" onclick="rfNewSave(${i})">Add them</button>`);
}
function rfNewSave(i) {
  if (!checkReq()) return; const m = { id: "m_" + uid(), name: val("rn_name"), roles: [val("rn_role")], inst: [], note: "", phone: val("rn_phone"), email: "" };
  D.musicians.push(m); store(JSON.stringify(D)); schedulePush(); closeTop(); rfRead(); RF.oth[i] = { ...RF.oth[i], who: m.id }; delete RF.oth[i].name; rfDraw(); toast(m.name + " added");
}
function rfRead() {
  const get = (k, t, i) => { const v = num(val(`rf_${k}_a${i}`)), o = isPct(`rf_${k}_u${i}`) ? { pct: v } : { amount: v }, w = $(`#rf_${k}_w${i}`), n = $(`#rf_${k}_n${i}`); return n ? { who: "", name: val(n.id), ...o } : { who: w && !w.value.startsWith("__") ? w.value : t.who, ...o, ...(t.whole ? { whole: true } : {}) }; };
  RF.oth = RF.oth.map((t, i) => get("oth", t, i)); RF.sp = RF.sp.map((t, i) => get("sp", t, i));
  if (RF.rest !== "even") document.querySelectorAll(".rf_p").forEach(e => RF.rest[e.dataset.m] = num(e.value));
}
// A flat rate that's really someone's pay. In a band with one lineup: the rest goes By percent on its own, with nothing more for them
// (in a duo: 100 and 0). In a band with more lineups (rfWide): the rest stays even and they're marked `whole`, left out of it.
// Only when who's on that kind of deal changes, so your own choice after that stands.
function rfAuto() {
  const p = rfPay().join(); if (p === RF.pay) return false; const had = RF.pay, was = had.split(","), stay = RF.rest === "even" && rfWide(); RF.pay = p; RF.hand = new Set([...RF.hand].filter(i => !p.split(",").includes(i)));
  RF.sp.forEach(t => { if (!isPay(t)) delete t.whole; else if (stay && !was.includes(t.who)) t.whole = true; });
  if (stay) return true;
  if (p) RF.rest = evenOut(rfIds(), RF.rest === "even" ? {} : RF.rest, RF.hand, rfOut()); else if (had && RF.rest !== "even" && !RF.hand.size) RF.rest = "even";
  return true;
}
// While you type: percents even themselves out, and the words under everything keep up. Nothing you're typing in is redrawn.
function rfLive(e) {
  if (!RF || !$("#rf_oth")) return; const x = e && e.target; rfRead();
  if (x && x.classList && x.classList.contains("rf_p")) {
    RF.hand.add(x.dataset.m); RF.rest = evenOut(rfIds(), RF.rest, RF.hand, rfOut());
    document.querySelectorAll(".rf_p").forEach(y => { if (y !== x) y.value = RF.rest[y.dataset.m]; });
  }
  if (rfAuto()) rfDrawRest(); else rfSay();
}
function rfSay() {
  const f = t => t.pct ? t.pct + "%" : money(+t.amount || 0), pay = rfPay(), even = RF.rest === "even", first = [...RF.oth, ...RF.sp].filter(t => t.amount || t.pct);
  document.querySelectorAll("#rf_sp .rf-n").forEach(p => { const t = RF.sp[+p.dataset.i], share = even ? !t.whole : +RF.rest[t.who] > 0; p.textContent = !(t.amount || t.pct) ? "Dollars or a percent of the whole gig." : share ? `${f(t)}, plus a share of the rest.` : `${f(t)} and that's it. The others split the rest.`; });
  $("#rf_why").textContent = first.length ? `What's left after ${listed(first.map(t => `${t.who || t.name ? topNm(t) : "someone"}'s ${f(t)}`))}.` : "The whole pay, since nobody's paid first.";
  document.querySelectorAll("[data-paid]").forEach(e => { const t = RF.sp.find(t => t.who === e.dataset.paid); e.textContent = t && pay.includes(t.who) ? `Already gets ${f(t)}` : ""; });
  if (!even) { const s = Math.round(rfIds().reduce((a, i) => a + (+RF.rest[i] || 0), 0) * 100) / 100, l = $("#rf_left"); l.textContent = s === 100 ? "Type one and the others even out." : s < 100 ? `${s}% so far. ${Math.round((100 - s) * 100) / 100}% left to give out.` : `That's ${s}%. Take off ${Math.round((s - 100) * 100) / 100}%.`; l.style.color = s === 100 ? "" : "var(--red)"; }
  $("#rf_sum").textContent = ruleText(band(RF.bid), { top: first, rest: RF.rest }).text + ".";
}
function rfRest(btn) { rfRead(); RF.hand = new Set(); const even = btn.dataset.k === "even", wide = rfWide(); RF.rest = even ? "even" : evenOut(rfIds(), {}, RF.hand, rfOut()); RF.sp.forEach(t => { if (even && wide && isPay(t)) t.whole = true; else delete t.whole; }); rfDraw(); }
// Two rules can't cover the same gig: a $500–$1,250 rule and a "$1,000 and up" rule would both claim a $1,100 gig.
const span = r => [r.min === "" || r.min == null ? 0 : +r.min, r.max === "" || r.max == null ? Infinity : +r.max];
const rangeWords = r => r.min && r.max ? `${money(r.min)} up to ${money(r.max)}` : r.max ? `below ${money(r.max)}` : r.min ? `${money(r.min)} and above` : "any amount";
function rfClash(b, r) {
  return (b.rules || []).find(x => x.id !== r.id && (hasRange(x) === hasRange(r)) && (() => { const [a1, a2] = span(x), [b1, b2] = span(r); return a1 < b2 && b1 < a2; })());
}
async function rfSave() {
  rfRead();
  const k = RF.kind, b = band(RF.bid);
  if (RF.rest !== "even") { const sum = Math.round(Object.values(RF.rest).reduce((a, p) => a + (+p || 0), 0) * 100) / 100; if (Math.round(sum) !== 100) return toast(`The percents add up to ${sum}%. Make them 100%.`); }
  const nobody = RF.oth.find(t => (t.amount || t.pct) && !t.who && !t.name); if (nobody) return toast("Say who gets the " + (nobody.pct ? nobody.pct + "%" : money(nobody.amount)));
  const r = { id: RF.rid || "r_" + uid(), min: k === "over" || k === "between" ? num(val("rf_min")) || "" : "", max: k === "under" || k === "between" ? num(val("rf_max")) || "" : "", top: [...RF.oth, ...RF.sp].filter(t => t.amount || t.pct).map(t => { const { whole, ...x } = t; return whole && RF.rest === "even" ? t : x; }), rest: RF.rest };
  if (k !== "any" && !hasRange(r)) return toast("Put in an amount");
  if (r.min && r.max && +r.min >= +r.max) return toast("The first amount has to be lower than the second");
  const clash = rfClash(b, r);
  if (clash) {
    $("#rf_err").innerHTML = `<div class="banner" style="margin:12px 0 0;background:var(--badbg,#FFECEA);box-shadow:0 0 0 1px var(--baded,#F6C4BF)"><b>That overlaps another rule.</b> ${hasRange(r) ? `You already have one for gigs ${rangeWords(clash)}. A gig in both ranges wouldn't know which split to use. Change the amounts here, or edit that rule first.` : "You already have a rule for any amount (the catch-all). Edit that one instead."}</div>`;
    $("#rf_err").scrollIntoView({ behavior: "smooth", block: "center" });
    return;
  }
  const rules = (b.rules || []).filter(x => x.id !== r.id).concat(r).sort((x, y) => hasRange(y) - hasRange(x)); // specific ranges before the catch-all
  // Gigs still to come follow the rules. If their split would come out different, say so first, with the count.
  if (!await splitAsk(splitMoves([{ ...b, rules }]).length, b, "new split rules")) return;
  b.rules = rules;
  closeSheet(); save(); toast("Split rule saved");
}
async function rfDel() { const b = band(RF.bid), rules = b.rules.filter(x => x.id !== RF.rid); if (!await splitAsk(splitMoves([{ ...b, rules }]).length, b, "split rules without this one")) return; b.rules = rules; closeSheet(); save(); }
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
function gwRead() { if (!$("#gw_name")) return; GW.name = val("gw_name"); GW.inv = val("gw_inv"); GW.lu = val("gw_lu"); GW.members = [...document.querySelectorAll("#gw_mem input:checked")].map(i => i.value); GW.pct = GW.pct || {}; document.querySelectorAll(".gw_p").forEach(e => GW.pct[e.dataset.m] = num(e.value)); }
// Same as on a split rule: the ones you typed stay, the others share what's left.
function gwPct(x) { GW.hand.add(x.dataset.m); gwRead(); GW.pct = evenOut(GW.members, GW.pct, GW.hand); document.querySelectorAll(".gw_p").forEach(y => { if (y !== x) y.value = GW.pct[y.dataset.m]; }); }
function gwRender() {
  GW.hand = GW.hand || new Set(); if (GW.even === false) GW.pct = evenOut(GW.members, GW.pct || {}, GW.hand);
  openSheet(shead("New band", `<button class="back" onclick="gwCancel()">Cancel</button>`) +
    `<p class="hint" style="margin:0 4px">Any band or act you play in. Change it any time in People › Bands.</p>` +
    field("Band name", input("gw_name", GW.name, 'placeholder="The Night Owls"')) +
    `<label class="f"><span>Who's in it</span></label><div class="card" id="gw_mem">${D.musicians.map(m => `<label class="check"><input type="checkbox" value="${m.id}" ${GW.members.includes(m.id) ? "checked" : ""}><div class="grow"><div class="t1">${esc(m.name)}${m.me ? " (you)" : ""}</div><div class="t2">${esc(m.inst.join(", "))}</div></div></label>`).join("")}</div>
    <div id="gw_add"><button class="back" onclick="gwAddPerson()">+ Add a person</button></div>` +
    `<div class="f2">${field("Lineup name", input("gw_lu", GW.lu, 'placeholder="Duo, Trio…"'))}${field("Invoices go out as", input("gw_inv", GW.inv, 'placeholder="Same as the name"'))}</div>` +
    `<label class="f"><span>How's the money split?</span></label><div class="seg" id="gw_seg"><button class="${GW.even !== false ? "on" : ""}" onclick="gwRead();GW.even=true;gwRender()">Evenly</button><button class="${GW.even === false ? "on" : ""}" onclick="gwRead();GW.even=false;gwRender()">By percent</button></div>` +
    (GW.even === false ? `<div class="card" style="margin-top:8px">${GW.members.map(m => `<div class="row" style="min-height:52px"><div class="grow t1">${esc(nm(m))}</div>${pctIn("", (GW.pct || {})[m] ?? 0, `class="gw_p num in" data-m="${m}" oninput="gwPct(this)" aria-label="${esc(nm(m))}'s percent"`)}</div>`).join("")}</div><p class="hint" style="margin:6px 4px 0">Type one and the others even out.</p>` : "") +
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
