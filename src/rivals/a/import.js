// A pile of imported gigs, tidied on one screen: a line per kind of gig, who it's for already guessed, one box for what each paid.
// The odd ones out open today's details for just that kind.
const ra_batchFill0 = batchFill; let RA_P = {};   // what's been typed so far, by the first gig of each line
function ra_batchFill() {
  const gr = batchGroups(); if (!gr.length) { RA_P = {}; return ra_batchFill0(); }
  REOPEN = ra_batchFill; const show = gr.slice(0, STEP), n = gr.reduce((a, l) => a + l.length, 0), t = today(), past = gr.flat().some(g => g.date < t);
  RA_P.gr = show;
  openSheet(shead(`${plural(n, "gig")} to tidy up`, `<button class="back" onclick="sortLeave()">Later</button>`) + `<p class="ra-lead">One line per kind of gig. Put in what each one paid. Blank is fine.</p>` +
    show.map((l, i) => { const f = l[0], x = ra_pileOf(l), sp = l.length > 1 ? `${l.length} gigs, ${fshort(f.date)} to ${fshort(l[l.length - 1].date)}` : fdate(f.date);
      return `<div class="card ra-pl" data-i="${i}"><div class="ra-pt"><div class="grow"><b>${esc(f.title)}</b><span>${sp}</span></div><button type="button" class="ra-x" aria-label="Not a gig: ${esc(f.title)}" onclick="ra_pileNot(${i})">✕</button></div>
        <div class="ra-pf"><select id="ra_pc_${i}" class="in" aria-label="Who it's for" onchange="ra_pileKeep(${i},'c',this.value)">${[["__title", nameCase(f.title)], ...D.clients.slice().sort((a, b) => a.name.localeCompare(b.name)).map(c => [c.id, c.name]), ["__none", "No client"]].filter(o => o[0] !== "__title" || !D.clients.some(c => plain(c.name) === plain(f.title))).map(([v, w]) => `<option value="${v}"${v === x.c ? " selected" : ""}>${esc(w)}</option>`).join("")}</select>${moneyIn("ra_pp_" + i, x.p || "", `placeholder="${l.length > 1 ? "Each" : "Pay"}" aria-label="What each paid" oninput="ra_pileKeep(${i},'p',this.value)"`)}</div>
        <button type="button" class="lnk ra-odd" onclick="ra_pileOdd(${i})">${l.length > 1 ? "Some were different" : "More details"}</button></div>`; }).join("") +
    (gr.length > show.length ? `<p class="hint" style="margin:10px 6px 0">${plural(gr.length - show.length, "more kind")} after these.</p>` : "") +
    (past ? `<div class="card ra-allp">${[["ra_pall", "The ones older than 60 days are paid", !RA_P.unpaid, "RA_P.unpaid=!this.checked"], ["ra_prec", "The newer ones are paid too", RA_P.recent, "RA_P.recent=this.checked"]].map(([id, w, on, fn]) => `<label class="check"><input type="checkbox" id="${id}" ${on ? "checked" : ""} onchange="${fn}"><span class="grow"><span class="t1">${w}</span></span></label>`).join("")}</div>` : "") +
    `<button type="button" class="btn sbtn" onclick="ra_pileSave()">Save ${show.length < gr.length ? "these" : "all " + n}</button>`);
}
// Where a line starts: what you typed, what you said last time, a match to your own people, or the gig's own name.
function ra_pileOf(l) {
  const f = l[0], had = RA_P[f.id]; if (had) return had; const own = guessGig(f), ai = (D.cal.aiGroups || {})[f.aiGroup] || {}, c = matchIn(ai.client, D.clients) || client(own.clientId);
  return (RA_P[f.id] = { c: c ? c.id : l.length > 1 && !D.clients.some(x => plain(x.name) === plain(f.title)) ? "__title" : "__none", p: mode(l.map(g => g.pay || "")) || ai.pay || "" });
}
function ra_pileKeep(i, k, v) { ra_pileOf(RA_P.gr[i])[k] = v; }
function ra_pileOdd(i) { BG = RA_P.gr[i]; BG.left = 1; BG.off = new Set(); BG.all = false; batchDetails(); const sh = $("#sheet .ov:last-child .sheet"); if (sh) sh.scrollTop = 0; }
async function ra_pileNot(i) { BG = RA_P.gr[i]; BG.off = new Set(); await bNotGig(); }
function ra_pileSave() {
  const t = today(), old = addD(t, -60), pOld = !!$("#ra_pall")?.checked, pNew = !!$("#ra_prec")?.checked; let n = 0;
  RA_P.gr.forEach(l => {
    const f = l[0], x = ra_pileOf(l), own = guessGig(f); let cid = x.c;
    if (cid === "__title") { const name = nameCase(f.title), had = D.clients.find(c => plain(c.name) === plain(name)); cid = had ? had.id : "c_" + uid(); if (!had) D.clients.push({ id: cid, name, kind: "", city: "", contacts: [], notes: "", autoInvoice: false }); }
    if (cid === "__none") cid = "";
    l.forEach(g => {
      g.clientId = cid; if (!g.venueId && own.venueId) g.venueId = own.venueId; if (own.act && own.act !== g.act) { g.act = own.act; g.lineupId = ""; }
      g.pay = num(x.p) || 0; g.payouts = rulePayouts(g) || []; delete g.needsInfo; delete g.bsplit; g.quick = true; markBlank(g);
      if (g.pay) setPaid(g, g.date < old ? pOld : g.date < t ? pNew : false); n++;
    });
  });
  RA_P = {}; clearTimeout(TIMER); save();
  if (batchGroups().length) return ra_batchFill();
  sortLeave(); toast(`${plural(n, "gig")} tidied up`);
}
piece("a", "import", { label: "One screen", note: "Every kind of imported gig on one screen, already matched, with one box for the pay.", fns: { batchFill: ra_batchFill } });
