// Who you pay out of a gig.
let PO = null;
function payoutForm(id) {
  const g = gig(id);
  PO = { gid: id, lines: (g.payouts || []).map(p => ({ name: p.name, v: p.pct ? p.pct + "%" : String(p.amount) })) };
  const lu = lineup(g);
  openSheet(shead("Pay out of this gig") + `<p class="hint" style="margin:0 4px">Gig pays <b>${money(g.pay)}</b>. Add who you pay: players, sound, an agent's cut. Dollars or a percent: tap $ or %.</p>
    <datalist id="mlist">${D.musicians.filter(m => !m.me).map(m => `<option value="${esc(m.name)}">`).join("")}</datalist>
    <div id="po_lines" style="margin-top:10px"></div>
    <div class="btns" style="margin-top:6px"><button class="btn2 sm" onclick="poRead();PO.lines.push({name:'',v:''});poLines()">+ Add someone</button>${band(g.act) ? `<button class="btn2 sm" onclick="poRules()">Use ${esc(band(g.act).name)}'s split</button>` : lu ? `<button class="btn2 sm" onclick="poSplit()">Split evenly with ${esc(lu.name)}</button>` : ""}</div>
    ${band(g.act) && !g.cx ? `<p class="hint" style="margin:10px 4px 0">${ICON.lock} ${g.splitLock ? `Locked: this gig has its own split. Tap <b>Use ${esc(band(g.act).name)}'s split</b> and Save to follow the band again.` : g.date < today() ? `This gig is played, so its split stays as it is, whatever ${esc(band(g.act).name)} changes later. Save a different one and it's locked to this gig.` : `Follows ${esc(band(g.act).name)}'s split. Save a different one and it's locked to this gig.`}</p>` : ""}
    <div class="card row" style="margin-top:14px"><div class="grow t1" style="font-weight:800">Your take-home</div><span id="po_th"></span></div>
    <button class="btn sbtn" onclick="poSave()">Save</button>`);
  poLines();
}
function poLines() {
  $("#po_lines").innerHTML = PO.lines.map((l, i) => { const pct = /%$/.test(l.v); return `<div class="card pad" style="margin-bottom:8px;padding:10px 12px"><div style="display:flex;gap:8px;align-items:center"><input class="po_n in" list="mlist" value="${esc(l.name)}" oninput="poRead()" placeholder="Who" autocapitalize="words" data-name style="flex:1;min-width:0"><button class="btn2 sm danger" style="flex:none" onclick="poRead();PO.lines.splice(${i},1);poLines()" aria-label="Remove">✕</button></div>
    <div style="display:flex;gap:8px;align-items:center;margin-top:8px"><span class="mi${pct ? " pc" : ""}" style="flex:1"><b id="po_sym_${i}">${pct ? "%" : "$"}</b><input class="po_v in num" value="${esc(String(l.v).replace(/%$/, ""))}" inputmode="decimal" oninput="poRead()" placeholder="0" aria-label="Amount"></span>${unitT("po_u_" + i, pct)}</div></div>`; }).join("") || `<p class="hint" style="margin:6px 4px">Nobody yet: it's all yours.</p>`;
  poRead();
}
const poParse = v => { v = String(v).trim(); if (/%$/.test(v)) return { pct: +v.slice(0, -1) || 0 }; return { amount: +v.replace(/[$,]/g, "") || 0 }; };
function poRead() {
  const n = [...document.querySelectorAll(".po_n")], v = [...document.querySelectorAll(".po_v")];
  if (n.length) PO.lines = n.map((e, i) => { const p = isPct("po_u_" + i), sym = $("#po_sym_" + i); if (sym) symSet(sym.parentNode, p); return { name: e.value, v: v[i].value + (p && v[i].value ? "%" : "") }; });
  const g = gig(PO.gid), th = Math.max(0, g.pay - PO.lines.reduce((a, l) => a + payoutAmt(g, poParse(l.v)), 0));
  const box = $("#po_th"); if (box) box.innerHTML = pill(th, gigTier(th));
}
function poSplit() {
  const g = gig(PO.gid), lu = lineup(g), each = Math.round(g.pay / lu.members.length * 100) / 100;
  PO.lines = lu.members.filter(m => m !== "me").map(m => ({ name: (mus(m) || {}).name || "", v: String(each) }));
  poLines();
}
function poRules() { const g = gig(PO.gid); PO.lines = (rulePayouts(g) || []).map(p => ({ name: p.name, v: String(p.amount) })); poLines(); }
function poSave() {
  poRead();
  const g = gig(PO.gid), sig = ps => JSON.stringify((ps || []).map(p => [p.name, Math.round(payoutAmt(g, p) * 100)]).sort()), was = sig(g.payouts), rows = PO.lines.filter(l => l.name.trim() || l.v).map(l => ({ name: l.name.trim() || "Someone", ...poParse(l.v) }));
  // Saved without changing anything: the gig stays as it was (a played gig's split can differ from the band's rules today; that's no lock).
  if (sig(rows) === was && !g.splitLock) return closeSheet();
  g.payouts = rows;
  // Same as the band's split = follows the band (no lock). Anything else is locked to this gig.
  if (band(g.act) && !g.cx) { g.splitLock = sig(g.payouts) !== sig(rulePayouts(g)); if (!g.splitLock) { delete g.splitLock; resplit(g); } }
  closeSheet(); save();
}
