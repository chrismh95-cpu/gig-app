// A pile of imported gigs: A's one screen (a line per kind of gig, one box for what each paid), and then it stays quiet.
// What the testers asked for: an honest "I don't remember" that isn't "Free gig", so a blank left here is never asked about again
// (the switch at the bottom, on by default); a client guessed without the gig's trimmings ("Crooked Barrel Patio Set" → Crooked Barrel);
// and no boxes for things you don't track.
let FK_P = {};   // what's been typed so far, by the first gig of each line
const FK_TRIM = /\s+(?:(?:patio|supper|dinner|brunch|lunch|happy hour|late|early|fireside|acoustic|solo|duo|trio|band|live|music|weekly|monthly|residency|night|nights|show|gig|set|sets|session|hour)\b\s*)+$/i;
// A name cut down to one word that says nothing ("Sunday Brunch" → Sunday, "Live Music" → Live) isn't a client: the whole name stays.
const FK_VAGUE = /^(sunday|monday|tuesday|wednesday|thursday|friday|saturday|live|happy|jazz|blues|rock|country|open|the|a|my|our|big|new|old|first|last|summer|winter|spring|fall|holiday|christmas|private|corporate|wedding|birthday|church|morning|evening|afternoon|weekly|monthly|music|acoustic)$/i;
const fk_cname = t => { const n = nameCase(String(t || "").replace(FK_TRIM, "").trim()); return n.length > 2 && !FK_VAGUE.test(n) ? n : nameCase(t); };
// Who a line's new client would be: what the AI read, then the place's own name, then the gig's name. sure = good enough to pick for you.
// A place only stands in as the client when you play there again and again (the bar books you). A one-off wedding or festival held somewhere isn't the venue's gig.
function fk_pname(l) { const f = l[0], ai = (D.cal.aiGroups || {})[f.aiGroup] || {}, v = l.length > 1 ? venue(f.venueId) || venue(guessGig(f).venueId) : null, t = fk_cname(f.title); return { name: nameCase(ai.client || "") || (v ? v.name : "") || t, sure: !!(ai.client || v) || !(RA_EVENT.test(f.title) || FK_VAGUE.test(t.split(" ")[0])) }; }
function fk_pileOf(l) {
  const f = l[0], had = FK_P[f.id]; if (had) return had; const own = guessGig(f), ai = (D.cal.aiGroups || {})[f.aiGroup] || {}, n = fk_pname(l);
  // The newest gig of this name you already filled in: a weekly gig's next date starts from what the last one said, pay included.
  const prev = D.gigs.filter(g => !g.needsInfo && g.status !== "cancelled" && groupKey(g) === groupKey(f)).sort((a, b) => b.date.localeCompare(a.date))[0];
  const c = prev && client(prev.clientId) || matchIn(ai.client, D.clients) || client(own.clientId) || D.clients.find(x => plain(x.name) === plain(n.name));
  return (FK_P[f.id] = { c: c ? c.id : !prev && l.length > 1 && n.sure ? "__title" : "__none", p: mode(l.map(g => g.pay || "")) || (prev && prev.pay) || ai.pay || "", a: prev && (prev.act === "solo" || band(prev.act)) ? prev.act : (matchIn(ai.band, D.bands) || {}).id || own.act || (band(f.act) ? f.act : "solo") });
}
// Done or "Later" in the tidy-up: back to where you opened it from. From Money (its "Fill in") that's Money, where the numbers you
// just typed now show; from anywhere else it's what today's app does (Home at Needs you, or the page you were on).
function fk_sortLeave() { if (nav.tab === "money" && !nav.stack.length) { closeSheet(); render(); return scrollTo(0, 0); } sortLeave(); }
function fk_batchFill() {
  const gr = batchGroups(); if (!gr.length) { FK_P = {}; return ra_batchFill0(); }
  REOPEN = fk_batchFill; const show = gr.slice(0, STEP), n = gr.reduce((a, l) => a + l.length, 0), t = today(), past = gr.flat().some(g => g.date < t), cl = rb_on("clients"), pay = rb_on("pay"), who = rb_on("bands") && D.bands.length, acts = who ? actOpts().filter(o => o[0] !== "__new") : [];
  FK_P.gr = show; if (FK_P.quiet === undefined) FK_P.quiet = true;
  const opt = (L, cur) => L.map(([v, w]) => `<option value="${v}"${v === cur ? " selected" : ""}>${esc(w)}</option>`).join("");
  openSheet(shead(`${plural(n, "gig")} to tidy up`, `<button class="back" onclick="fk_sortLeave()">Later</button>`) + `<p class="ra-lead">One line per kind of gig.${pay ? " Put in what each one paid, if you remember." : ""} Blank is fine.</p>${cl ? `<button type="button" class="lnk fk-noask" onclick="fk_noClients()">I don't keep track of who books me ›</button>` : ""}` +
    show.map((l, i) => { const f = l[0], x = fk_pileOf(l), sp = l.length > 1 ? `${l.length} gigs, ${fshort(f.date)} to ${fshort(l[l.length - 1].date)}` : fdate(f.date), name = fk_pname(l).name;
      return `<div class="card ra-pl" data-i="${i}"><div class="ra-pt"><div class="grow"><b>${esc(f.title)}</b><span>${sp}</span></div><button type="button" class="ra-x" aria-label="Not a gig: ${esc(f.title)}" onclick="fk_pileNot(${i})">✕</button></div>
        ${cl || pay || who ? `<div class="ra-pf">${cl ? `<select id="fk_pc_${i}" class="in" aria-label="Who booked it" onchange="this.value==='__off'?fk_noClients():fk_pileKeep(${i},'c',this.value)">${opt([["__title", name], ...D.clients.slice().sort((a, b) => a.name.localeCompare(b.name)).map(c => [c.id, c.name]), ["__none", "No client"], ["__off", "Stop asking who booked me"]].filter(o => o[0] !== "__title" || !D.clients.some(c => plain(c.name) === plain(name))), x.c)}</select>` : ""}${pay ? moneyIn("fk_pp_" + i, x.p || "", `placeholder="${l.length > 1 ? "Each" : "Pay"}" aria-label="What each paid" oninput="fk_pileKeep(${i},'p',this.value)"`) : ""}${who ? `<select id="fk_pa_${i}" class="in fk-pa" aria-label="Who played" onchange="fk_pileKeep(${i},'a',this.value)">${opt(acts, x.a)}</select>` : ""}</div>` : ""}
        <button type="button" class="lnk ra-odd" onclick="fk_pileOdd(${i})">${l.length > 1 ? "Some were different" : "More details"}</button></div>`; }).join("") +
    (gr.length > show.length ? `<p class="hint" style="margin:10px 6px 0">${plural(gr.length - show.length, "more kind")} after these.</p>` : "") +
    `<div class="card ra-allp">${[...(past && pay ? [["fk_pall", "The ones older than 60 days are paid", !FK_P.unpaid, "FK_P.unpaid=!this.checked"]] : []), ["fk_quiet", "Don't ask me again about what I leave blank", FK_P.quiet, "FK_P.quiet=this.checked", "You can still fill it in on the gig."]].map(([id, w, on, fn, sub]) => `<label class="check"><input type="checkbox" id="${id}" ${on ? "checked" : ""} onchange="${fn}"><span class="grow"><span class="t1">${w}</span>${sub ? `<span class="t2">${sub}</span>` : ""}</span></label>`).join("")}</div>` +
    `<button type="button" class="btn sbtn" data-nokeep onclick="fk_pileSave()">Save ${show.length < gr.length ? "these" : "all " + n}</button>`);
}
// "I don't keep track of who books me", said right where the app asks. The column goes, what was typed stays, and Undo brings it back.
function fk_noClients() {
  const back = rb_snap(), sh = () => $("#sheet .ov:last-child .sheet"), y = sh() ? sh().scrollTop : 0; rb_put("clients", false); fk_batchFill(); if (sh()) sh().scrollTop = y;
  rb_undo("OK, no more questions about who booked you", () => { back(); if ($("#sheet .ra-pl")) fk_batchFill(); }, 1, 1);
}
function fk_pileKeep(i, k, v) { const x = fk_pileOf(FK_P.gr[i]); x[k] = v; if (k === "c") x.ct = true; }
// The long way for one line. What was typed on the line comes along, and a line of several opens on "Some different".
function fk_pileOdd(i) {
  const l = FK_P.gr[i], x = fk_pileOf(l); BG = l; BG.left = 1; BG.off = new Set(); BG.all = false; batchDetails();
  const sh = $("#sheet .ov:last-child .sheet"), set = (id, v) => { const e = $("#" + id); if (e) e.value = v; }; if (sh) sh.scrollTop = 0;
  if (x.p) { set("b_pay", x.p); set("b_cxpay", x.p); }
  if (rb_on("clients")) { if (x.c === "__title") { set("b_client", "__new"); set("b_newname", fk_pname(l).name); const b = $("#b_newc"); if (b) b.style.display = "block"; } else if (x.c) set("b_client", x.c); }
  if (rb_on("bands") && D.bands.length && x.a) { set("b_act", x.a); bAct(); }
  const d = $("#b_seg [data-k=diff]"); if (l.length > 1 && d && d.offsetParent) bMode(d);
  const o = topLayer(); if (o) o.was = undefined;
}
async function fk_pileNot(i) { const sh = () => $("#sheet .ov:last-child .sheet"), y = sh() ? sh().scrollTop : 0; BG = FK_P.gr[i]; BG.off = new Set(); await bNotGig(); if (sh() && $("#sheet .ra-pl")) sh().scrollTop = y; }   // the list stays where it was
async function fk_pileSave() {
  const ts = (window.event || {}).timeStamp || 0; if (ts && FK_P.at && ts - FK_P.at < 700) return;   // a second tap that lands on the next page's button
  const t = today(), old = addD(t, -60), pOld = !!$("#fk_pall")?.checked, quiet = !!$("#fk_quiet")?.checked, cl = rb_on("clients"), pay = rb_on("pay"), who = rb_on("bands") && D.bands.length; let n = 0;
  // Old gigs with a pay are paid (the tick). The newer ones: asked once, here, instead of leaving a chore per gig.
  const newer = pay ? FK_P.gr.filter(l => num(fk_pileOf(l).p)).map(l => [l[0].title, l.filter(g => g.date >= old && g.date < t).length]).filter(x => x[1]) : [], fresh = newer.reduce((a, x) => a + x[1], 0);
  // Which ones, by name, so the question can be answered; and what "not sure" costs: nothing.
  if (fresh && FK_P.recent == null) FK_P.recent = await ask(fresh === 1 ? "Is the newest one paid too?" : "Are the newer ones paid too?", `${plural(fresh, "gig")} from the last 60 days: ${newer.slice(0, 4).map(([n, c]) => c > 1 ? `${n} (${c})` : n).join(", ")}${newer.length > 4 ? ` and ${newer.length - 4} more` : ""}.\nNot sure? Say some still owe you: they wait under Who owes you, and one tap marks each one paid.`, { yes: "All paid", no: "Some still owe me", must: true });
  const pNew = !!FK_P.recent;
  FK_P.gr.forEach(l => {
    const f = l[0], x = fk_pileOf(l), own = guessGig(f); let cid = cl ? x.c : "";
    if (cid === "__title") { const name = fk_pname(l).name, had = D.clients.find(c => plain(c.name) === plain(name)); cid = had ? had.id : "c_" + uid(); if (!had) D.clients.push({ id: cid, name, kind: "", city: "", contacts: [], notes: "", autoInvoice: false, noContact: true }); }   // made from a gig's name: nobody is nagged for its phone number
    const none = cid === "__none"; if (none) cid = "";
    l.forEach(g => {
      if (cl) g.clientId = cid; if (!g.venueId && own.venueId) g.venueId = own.venueId;
      const a = who ? x.a : own.act; if (a && a !== g.act) { g.act = a; g.lineupId = ""; }
      if (pay) g.pay = num(x.p) || 0; g.payouts = rulePayouts(g) || []; delete g.needsInfo; delete g.bsplit; g.quick = true;
      if (pay && +g.pay) setPaid(g, g.date < old ? pOld : g.date < t ? pNew : false);
      // Quiet (the switch): nothing left blank here is asked about again. Not quiet: only a "No client" you picked yourself is.
      if (quiet) { markBlank(g); if (pay && !+g.pay) skipNeed([g], "pay"); } else if (none && x.ct) skipNeed([g], "client");
      n++;
    });
  });
  const keep = { quiet: FK_P.quiet, unpaid: FK_P.unpaid, recent: FK_P.recent }, owe = fresh && !pNew; FK_P = {}; clearTimeout(TIMER); save();
  if (batchGroups().length) { Object.assign(FK_P, keep, { at: ts }); return fk_batchFill(); }
  const left = D.gigs.some(g => g.needsInfo); BSKIP = new Set(); BRUN = null; fk_sortLeave();
  toast(`${plural(n, "gig")} tidied up${left ? ". Skipped ones wait in Needs you" : owe ? ". The newer ones are under Who owes you" : ""}`);
}
