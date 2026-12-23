// A pile of imported gigs: A's one screen (a line per kind of gig, one box for what each paid), and then it stays quiet.
// What the testers asked for: an honest "I don't remember" that isn't "Free gig", so a blank left here is never asked about again
// (the switch at the bottom, on by default); a client guessed without the gig's trimmings ("Crooked Barrel Patio Set" → Crooked Barrel);
// and no boxes for things you don't track.
let FK_P = {};   // what's been typed so far, by the first gig of each line
const FK_TRIM = /\s+(?:(?:patio|supper|dinner|brunch|lunch|happy hour|late|early|fireside|acoustic|solo|duo|trio|band|live|music|weekly|monthly|residency|night|nights|show|gig|set|sets|session|hour)\b\s*)+$/i;
const fk_cname = t => { const n = nameCase(String(t || "").replace(FK_TRIM, "").trim()); return n.length > 2 ? n : nameCase(t); };
function fk_pileOf(l) {
  const f = l[0], had = FK_P[f.id]; if (had) return had; const own = guessGig(f), ai = (D.cal.aiGroups || {})[f.aiGroup] || {}, name = fk_cname(f.title), c = matchIn(ai.client, D.clients) || client(own.clientId) || D.clients.find(x => plain(x.name) === plain(name));
  return (FK_P[f.id] = { c: c ? c.id : l.length > 1 ? "__title" : "__none", p: mode(l.map(g => g.pay || "")) || ai.pay || "" });
}
function fk_batchFill() {
  const gr = batchGroups(); if (!gr.length) { FK_P = {}; return ra_batchFill0(); }
  REOPEN = fk_batchFill; const show = gr.slice(0, STEP), n = gr.reduce((a, l) => a + l.length, 0), t = today(), past = gr.flat().some(g => g.date < t), cl = rb_on("clients"), pay = rb_on("pay");
  FK_P.gr = show; if (FK_P.quiet === undefined) FK_P.quiet = true;
  openSheet(shead(`${plural(n, "gig")} to tidy up`, `<button class="back" onclick="sortLeave()">Later</button>`) + `<p class="ra-lead">One line per kind of gig.${pay ? " Put in what each one paid, if you remember." : ""} Blank is fine.</p>` +
    show.map((l, i) => { const f = l[0], x = fk_pileOf(l), sp = l.length > 1 ? `${l.length} gigs, ${fshort(f.date)} to ${fshort(l[l.length - 1].date)}` : fdate(f.date), name = fk_cname(f.title);
      return `<div class="card ra-pl" data-i="${i}"><div class="ra-pt"><div class="grow"><b>${esc(f.title)}</b><span>${sp}</span></div><button type="button" class="ra-x" aria-label="Not a gig: ${esc(f.title)}" onclick="fk_pileNot(${i})">✕</button></div>
        ${cl || pay ? `<div class="ra-pf">${cl ? `<select id="fk_pc_${i}" class="in" aria-label="Who booked it" onchange="fk_pileKeep(${i},'c',this.value)">${[["__title", name], ...D.clients.slice().sort((a, b) => a.name.localeCompare(b.name)).map(c => [c.id, c.name]), ["__none", "No client"]].filter(o => o[0] !== "__title" || !D.clients.some(c => plain(c.name) === plain(name))).map(([v, w]) => `<option value="${v}"${v === x.c ? " selected" : ""}>${esc(w)}</option>`).join("")}</select>` : ""}${pay ? moneyIn("fk_pp_" + i, x.p || "", `placeholder="${l.length > 1 ? "Each" : "Pay"}" aria-label="What each paid" oninput="fk_pileKeep(${i},'p',this.value)"`) : ""}</div>` : ""}
        <button type="button" class="lnk ra-odd" onclick="fk_pileOdd(${i})">${l.length > 1 ? "Some were different" : "More details"}</button></div>`; }).join("") +
    (gr.length > show.length ? `<p class="hint" style="margin:10px 6px 0">${plural(gr.length - show.length, "more kind")} after these.</p>` : "") +
    `<div class="card ra-allp">${[...(past && pay ? [["fk_pall", "The ones older than 60 days are paid", !FK_P.unpaid, "FK_P.unpaid=!this.checked"], ["fk_prec", "The newer ones are paid too", FK_P.recent, "FK_P.recent=this.checked"]] : []), ["fk_quiet", "Don't ask me again about what I leave blank", FK_P.quiet, "FK_P.quiet=this.checked", "You can still fill it in on the gig."]].map(([id, w, on, fn, sub]) => `<label class="check"><input type="checkbox" id="${id}" ${on ? "checked" : ""} onchange="${fn}"><span class="grow"><span class="t1">${w}</span>${sub ? `<span class="t2">${sub}</span>` : ""}</span></label>`).join("")}</div>` +
    `<button type="button" class="btn sbtn" data-nokeep onclick="fk_pileSave()">Save ${show.length < gr.length ? "these" : "all " + n}</button>`);
}
function fk_pileKeep(i, k, v) { fk_pileOf(FK_P.gr[i])[k] = v; }
function fk_pileOdd(i) { BG = FK_P.gr[i]; BG.left = 1; BG.off = new Set(); BG.all = false; batchDetails(); const sh = $("#sheet .ov:last-child .sheet"); if (sh) sh.scrollTop = 0; }
async function fk_pileNot(i) { BG = FK_P.gr[i]; BG.off = new Set(); await bNotGig(); }
function fk_pileSave() {
  const t = today(), old = addD(t, -60), pOld = !!$("#fk_pall")?.checked, pNew = !!$("#fk_prec")?.checked, quiet = !!$("#fk_quiet")?.checked, cl = rb_on("clients"); let n = 0;
  FK_P.gr.forEach(l => {
    const f = l[0], x = fk_pileOf(l), own = guessGig(f); let cid = cl ? x.c : "__none";
    if (cid === "__title") { const name = fk_cname(f.title), had = D.clients.find(c => plain(c.name) === plain(name)); cid = had ? had.id : "c_" + uid(); if (!had) D.clients.push({ id: cid, name, kind: "", city: "", contacts: [], notes: "", autoInvoice: false, noContact: true }); }   // made from a gig's name: nobody is nagged for its phone number
    if (cid === "__none") cid = "";
    l.forEach(g => {
      g.clientId = cid; if (!g.venueId && own.venueId) g.venueId = own.venueId; if (own.act && own.act !== g.act) { g.act = own.act; g.lineupId = ""; }
      g.pay = num(x.p) || 0; g.payouts = rulePayouts(g) || []; delete g.needsInfo; delete g.bsplit; g.quick = true; markBlank(g);
      if (g.pay) setPaid(g, g.date < old ? pOld : g.date < t ? pNew : false);
      if (quiet) NEED_SKIPS.forEach(k => { if (k === "client" ? !g.clientId : k === "pay" ? !g.pay : !g.venueId) skipNeed([g], k); });
      n++;
    });
  });
  const keep = FK_P.quiet; FK_P = {}; clearTimeout(TIMER); save();
  if (batchGroups().length) { FK_P.quiet = keep; return fk_batchFill(); }
  sortLeave(); toast(`${plural(n, "gig")} tidied up`);
}
