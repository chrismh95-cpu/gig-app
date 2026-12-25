// Importing a calendar file and the sort assistant (gig or not, the big ones first).
let IMP = null;
function importICS(f) {
  if (!f) return;
  const r = new FileReader();
  r.onload = () => {
    let evs; try { evs = parseICS(String(r.result)); } catch (e) { evs = []; }
    if (!evs.length) return ask("No events in that file", "Export it from Calendar on your Mac: File › Export › Export.", { no: "" });
    const linked = reconcile(evs);
    if (linked) save();
    const have = new Set(D.gigs.map(g => g.calKey).filter(Boolean));
    IMP = { evs: evs.map(e => ({ ...e, have: have.has(e.key), pay: guessPay(e) })), q: "", range: "year", filter: "all", qs: [] };
    IMP.sel = new Set(IMP.evs.filter(e => !e.have && looksLikeGig(e)).map(e => e.key)); // events with a place or a $ amount look like gigs
    impSheet();
  };
  r.readAsText(f);
}
function impShown() {
  const t = today(), from = IMP.range === "year" ? addD(t, -365) : IMP.range === "up" ? t : "0000", q = IMP.q.toLowerCase();
  return IMP.evs.filter(e => e.date >= from && (!q || (e.title + " " + e.location).toLowerCase().includes(q)));
}
// Top: one next step at a time (AI's questions). Below: the full checklist, filterable.
const gigWords = () => (D.cal.gigWords || []).map(w => w.toLowerCase()).filter(Boolean);
const hasGigWord = e => gigWords().some(w => (e.title + " " + (e.desc || "")).toLowerCase().includes(w));
// Naming a client, venue or band you already have counts too.
const looksLikeGig = e => { if (e.location || e.pay || hasGigWord(e)) return true; const m = guessGig(e); return !!(m.clientId || m.venueId || m.act); };
// One kind of event = same name at the same place (a weekly residency is one kind). The AI's answer is kept per kind.
const kindKey = e => normTitle(e.title) + "|" + (e.location || "").split("\n")[0].toLowerCase();
function kindsOf(evs) {
  const by = new Map();
  evs.forEach(e => { const k = kindKey(e); if (!by.has(k)) by.set(k, []); by.get(k).push(e); });
  return [...by.values()].map(l => l.sort((a, b) => a.date.localeCompare(b.date))).sort((a, b) => b.length - a.length);
}
const kindWhen = l => { const d = l.map(e => DOW[pd(e.date).getDay()]), day = mode(d); return l.length > 1 ? `${d.filter(x => x === day).length > l.length * .7 ? "Every " + day + " · " : ""}${l.length} times · ${fshort(l[0].date)} – ${fshort(l[l.length - 1].date)}` : `${fdate(l[0].date)}`; };
// The questions: one per kind of event the AI couldn't call and you haven't answered (now or in an earlier sort).
// Not sure first, then "probably not, double-check", then "probably a gig"; biggest first.
const impOpen = e => !e.have && (e.redo || !D.cal.seen[e.key]) && isUnsure(e);
// What the AI couldn't call is what needs you, so the list opens on it while there is any.
const impFirst = () => IMP.evs.some(impOpen) ? "unsure" : "all";
// Every kind the AI couldn't call, answered or not: the gig-or-not cards can be gone through again.
const impRedoable = () => IMP.evs.filter(e => !e.have && e.ai && (e.ai.gig === "maybe" || !e.ai.sure));
function impRedo() { impRedoable().forEach(e => { delete e.told; delete e.later; e.redo = true; }); IMP.qs = impQuestions(IMP.evs); IMP.qDone = true; IMP.filter = impFirst(); impList(); const s = $("#sheet .ov:last-child .sheet"); if (s) s.scrollTop = 0; }
const impRedoBtn = () => { const n = kindsOf(impRedoable()).length; return n ? `<button class="btn2" id="imp_redo" style="width:100%;margin-top:8px" onclick="impRedo()">Redo the gig-or-not cards · ${n}</button>` : ""; };
function impQuestions(evs) {
  const rank = l => { const a = l[0].ai; return a.gig === "maybe" ? 0 : a.gig === "no" ? 1 : 2; };
  return kindsOf(evs.filter(impOpen)).sort((a, b) => rank(a) - rank(b) || b.length - a.length).map(l => ({ evs: l, ask: l[0].ai.gig === "maybe" ? "maybe" : l[0].ai.gig }));
}
function impSheet() {
  REOPEN = () => impSheet();
  if (!IMP.filter) IMP.filter = impFirst();
  IMP.wide = IMP.wide || new Set();
  if (!IMP.qs.length) IMP.qs = impQuestions(IMP.evs);   // anything still open gets its card
  openSheet(shead(IMP.fromCal ? "Gig or not?" : "Import from calendar", `<button class="back" onclick="sortLeave()">Later</button>`) +
    `<div id="imp_next"></div>
    <div class="seg" style="margin-top:14px">${[["up", "Upcoming"], ["year", "Past year + upcoming"], ["all", "Everything"]].map(([k, l]) => `<button class="${IMP.range === k ? "on" : ""}" onclick="IMP.range='${k}';[...this.parentNode.children].forEach(b=>b.classList.toggle('on',b===this));impList()">${l}</button>`).join("")}</div>
    <div class="chips" id="imp_filters"></div><div id="imp_hid"></div>
    <label class="f"><input placeholder="Search events" oninput="IMP.q=this.value;impList()" value="${esc(IMP.q)}" aria-label="Search events"></label>
    <div class="chips"><button class="chip" onclick="impShown().forEach(e=>!e.have&&IMP.sel.add(e.key));impList()">Check all shown</button><button class="chip" onclick="impShown().forEach(e=>IMP.sel.delete(e.key));impList()">Uncheck all shown</button></div>
    <div id="imp_list" style="margin-top:10px"></div>
    <button class="btn impgo" id="imp_go" onclick="impDo()"></button>`);
  $("#imp_list").addEventListener("change", e => { const { i, g } = e.target.dataset; if (i != null) impTick(e.target, IMP.evs[+i]); else if (g != null) impTickKind(e.target); });
  $("#imp_list").addEventListener("click", e => { const b = e.target.closest("[data-w]"); if (!b) return; const k = kindKey(IMP.kinds[+b.dataset.w][0]), on = !IMP.wide.has(k); on ? IMP.wide.add(k) : IMP.wide.delete(k); b.setAttribute("aria-expanded", on); b.closest(".ig").querySelector(".ig-d").hidden = !on; });
  impList();
}
const impState = e => e.have ? "have" : e.later ? "later" : IMP.sel.has(e.key) ? "gig" : "no";
// "AI not sure" = the AI couldn't tell AND you haven't said yet. An answer (a question card, or ticking the box) takes it off that list.
const isUnsure = e => !!e.ai && (e.ai.gig === "maybe" || !e.ai.sure) && !e.told;
function impShown() {
  const t = today(), from = IMP.range === "year" ? addD(t, -365) : IMP.range === "up" ? t : "0000", q = IMP.q.toLowerCase(), f = IMP.filter;
  return IMP.evs.filter(e => e.date >= from && (!q || (e.title + " " + e.location).toLowerCase().includes(q)) &&
    (f === "all" || (f === "unsure" ? impOpen(e) : impState(e) === f)));
}
// The filter chips. "AI not sure" only shows while something is still waiting on you: first in line, in yellow.
function impFilters() {
  const all = IMP.evs.filter(e => !e.have), c = k => all.filter(e => (k === "unsure" ? impOpen(e) : impState(e) === k)).length, un = c("unsure");
  $("#imp_filters").innerHTML = [...(un || IMP.filter === "unsure" ? [["unsure", "AI not sure"]] : []), ["all", "All"], ["gig", "Gigs"], ["no", "Not gigs"], ["later", "Later"]]
    .map(([k, l]) => `<button class="chip ${k === "unsure" ? "ask " : ""}${IMP.filter === k ? "on" : ""}" data-f="${k}" onclick="IMP.filter='${k}';impList()">${k === "unsure" ? "● " : ""}${l}${k === "all" ? "" : " · " + c(k)}</button>`).join("");
}
function impTick(cb, e) {
  if (!e) return;
  cb.checked ? IMP.sel.add(e.key) : IMP.sel.delete(e.key); delete e.later; e.told = true;
  const box = cb.closest(".ig"); if (box) impHalf(box.querySelector("[data-g]"));
  impCount(); impFilters(); impHid();   // the list itself is left alone: nothing moves under your finger
}
// The box on a whole kind: ticks (or clears) every date in it. Some but not all = a dash.
function impTickKind(cb) { const on = cb.checked; cb.closest(".ig").querySelectorAll("[data-i]").forEach(x => { x.checked = on; const e = IMP.evs[+x.dataset.i]; on ? IMP.sel.add(e.key) : IMP.sel.delete(e.key); delete e.later; e.told = true; }); cb.indeterminate = false; impCount(); impFilters(); }
function impHalf(cb) { const l = [...cb.closest(".ig").querySelectorAll("[data-i]")], n = l.filter(x => x.checked).length; cb.checked = n === l.length; cb.indeterminate = n > 0 && n < l.length; }
// All-day events the list leaves out (birthdays, days off): said in so many words, with a way to see them. Shown, they start unticked.
// Under it, for a linked calendar: how many events going on will set aside as "not a gig" (they wait under Resume sorting).
function impHid() { const h = $("#imp_hid"), n = (IMP.hid || []).length, side = IMP.fromCal ? IMP.evs.filter(e => !e.have && !e.later && !IMP.sel.has(e.key) && !impOpen(e) && (IMP.resume ? !D.cal.seen[e.key] : true)).length : 0;
  if (h) h.innerHTML = (side ? `<p class="hint" id="imp_side" style="margin:8px 4px 0">${plural(side, "unticked event")} will be set aside as not ${side === 1 ? "a gig" : "gigs"} when you go on. “Resume sorting” brings them back.</p>` : "") + (n ? `<p class="hint" style="margin:8px 4px 0">${plural(n, "all-day event")} ${n === 1 ? "isn't" : "aren't"} on this list (birthdays, days off). <button type="button" class="lnk" id="imp_hidgo" onclick="impShowHid()">Show ${n === 1 ? "it" : "them"}</button></p>` : ""); }
function impShowHid() { IMP.evs.push(...(IMP.hid || [])); IMP.hid = []; IMP.evs.sort((a, b) => (a.date + a.start).localeCompare(b.date + b.start)); IMP.qs = impQuestions(IMP.evs); impList(); }
function impList() {
  if (IMP.filter === "unsure" && !IMP.evs.some(impOpen)) IMP.filter = "all";   // the last one answered: back to everything
  impFilters(); impHid();
  const shown = impShown(), at = new Map(IMP.evs.map((e, i) => [e, i]));   // rows carry their place in the list, never calendar text
  const row = e => `<label class="check" style="${e.have ? "opacity:.5" : ""}"><input type="checkbox" ${e.have ? "disabled" : IMP.sel.has(e.key) ? "checked" : ""} data-i="${at.get(e)}">${cal(e.date)}<div class="grow" style="min-width:0"><div class="t1 ell">${esc(e.title)}</div><div class="t2 ell">${e.have ? "Already in the app" : esc([relDays(e.date), e.start && ftime(e.start), e.location.split("\n")[0]].filter(Boolean).join(" · "))}</div>${e.later ? `<div class="t2" style="font-weight:700;color:var(--warn,#B07A00)">Revisit later</div>` : ""}${e.ai && e.ai.gig === "no" && e.ai.why && !e.have && !IMP.sel.has(e.key) ? `<div class="t2 ell">AI skipped it: ${esc(e.ai.why)}</div>` : ""}</div>${e.pay ? `<b class="num">${money(e.pay)}</b>` : ""}</label>`;
  // Not sure = one line per kind of event, the way the cards ask. The arrow opens the dates, each with its own box.
  IMP.kinds = IMP.filter === "unsure" ? kindsOf(shown) : [];
  const kind = (l, g) => { if (l.length === 1) return row(l[0]); const e = l[0], on = l.filter(x => IMP.sel.has(x.key)).length, wide = IMP.wide.has(kindKey(e));
    return `<div class="ig"><div class="check"><input type="checkbox" data-g="${g}" ${on === l.length ? "checked" : ""} aria-label="All ${l.length}: ${esc(e.title)}"><button class="ig-t" data-w="${g}" aria-expanded="${wide}"><span class="grow"><span class="t1 ell">${esc(e.title)}</span><span class="t2 ell">${esc([kindWhen(l), e.location.split("\n")[0]].filter(Boolean).join(" · "))}</span></span><b class="num">${l.length}</b>${ICON.chev}</button></div><div class="ig-d"${wide ? "" : " hidden"}>${l.map(row).join("")}</div></div>`; };
  $("#imp_list").innerHTML = `<div class="card">${(IMP.kinds.length ? IMP.kinds.map(kind) : shown.slice(0, 400).map(row)).join("") || empty("Nothing here.")}</div>${!IMP.kinds.length && shown.length > 400 ? `<p class="hint">Showing 400 of ${shown.length}. Search or filter to see the rest.</p>` : ""}`;
  document.querySelectorAll("#imp_list [data-g]").forEach(impHalf);
  impCount(); impNext();
}
function impCount() { const n = IMP.evs.filter(e => IMP.sel.has(e.key) && !e.have).length; const b = $("#imp_go"); if (b) { b.textContent = n ? `Step 2: import ${n} gig${n === 1 ? "" : "s"}, then the details ›` : "Nothing checked yet"; b.disabled = !n; }
  const b2 = $("#imp_go2"); if (b2) { b2.textContent = n ? `Step 2: the details ›` : "Nothing checked yet"; b2.disabled = !n; } }
// The next step card at the top.
function impNext() {
  const box = $("#imp_next"); if (!box) return;
  IMP.qs = IMP.qs.filter(q => q.evs.some(e => !e.told));   // ticked in the list = answered
  const nGig = IMP.evs.filter(e => !e.have && IMP.sel.has(e.key)).length, q = IMP.qs[0];
  const go2 = `<button class="btn" id="imp_go2" style="width:100%;margin-top:12px" onclick="impDo()"></button>`;
  if (q) { /* a question waits: it's the card, whatever else is going on */ }
  else if (IMP.resume) {
    const fresh = IMP.evs.filter(e => !e.have && !D.cal.seen[e.key]).length;
    box.innerHTML = `<div class="card pad"><div class="t1" style="font-weight:800">Your calendar, the past year</div>
      <p class="hint" style="margin:4px 0 0">Everything is here, skipped ones included. Tick anything that should be a gig, then go on to step 2. Nothing is scanned again${fresh ? `: ${fresh} new event${fresh === 1 ? "" : "s"} can go to the AI` : ""}.</p>${fresh ? aiButton() : ""}${go2}${impRedoBtn()}</div>`;
    return impCount();
  }
  else if (!IMP.ai) {
    box.innerHTML = `<div class="card pad"><div class="t1" style="font-weight:800">${IMP.evs.filter(e => !e.have).length} events to sort</div>
      <p class="hint" style="margin:4px 0 0">${SYNC.ai ? "Let AI take the first pass: it checks the gigs it's sure about and asks you about the ones it can't tell. Anything it skips stays under Not gigs, with its reason." : "Events with a place, a “$300”-style amount or one of your gig words are checked. Fix the rest, then import."}</p>${aiButton()}</div>`;
    return;
  }
  else {
    const later = IMP.evs.filter(e => e.later).length;
    box.innerHTML = `<div class="card pad"><div class="kicker" style="margin:0">Step 1 of 2 done</div><div class="t1" style="font-weight:800;font-size:18px">${nGig} gigs, ${IMP.evs.filter(e => !e.have && !IMP.sel.has(e.key) && !e.later).length} not gigs${later ? `, ${later} for later` : ""}</div>
      <p class="hint" style="margin:4px 0 0">Scroll the list if you want to double-check. Next: who played, the client and the pay, a group at a time.</p>${go2}${impRedoBtn()}</div>`;
    return impCount();
  }
  const l = q.evs, e = l[0], n = IMP.qs.length, sureN = IMP.evs.filter(x => !x.have && !isUnsure(x) && IMP.sel.has(x.key)).length;
  const lead = q.ask === "no" ? "I'm pretty sure this isn't a gig. Double-check?" : q.ask === "yes" ? "I think this is a gig, but I'm not sure." : "Is this a gig?";
  box.innerHTML = `<div class="card pad" style="box-shadow:0 0 0 2px var(--ink),var(--sh)"><div class="kicker" style="margin:0">${IMP.qDone ? "" : `I'm sure about ${sureN} gigs already. `}${n} question${n === 1 ? "" : "s"} left</div>
    <div class="t2" style="margin-top:6px">${lead}</div>
    <div class="t1" style="font-size:19px;font-weight:800;margin-top:2px">${esc(e.title)}</div>
    <div class="t2">${esc(kindWhen(l))}${e.start ? " · " + ftime(e.start) : ""}</div>
    ${e.location ? `<div class="t2">${esc(e.location.split("\n")[0])}</div>` : ""}
    ${e.ai && e.ai.why ? `<span class="tag primary" style="margin-top:8px">AI: ${esc(e.ai.why)}</span>` : ""}
    <div class="btns" style="margin-top:12px"><button class="btn2" onclick="impAnswer('no')">✕ Not a gig</button><button class="btn" onclick="impAnswer('gig')">✓ Gig${l.length > 1 ? "s" : ""}</button></div>
    <button class="btn2" style="width:100%;margin-top:8px" onclick="impAnswer('later')">Revisit later (it's complicated)</button></div>`;
}
function impAnswer(a) {
  const q = IMP.qs.shift(); IMP.qDone = true;
  q.evs.forEach(e => { e.told = true; delete e.later; if (a === "gig") IMP.sel.add(e.key); else { IMP.sel.delete(e.key); if (a === "later") e.later = true; } });
  impList();
}
function addCalGig(e, act) {
  // Real gigs never mix with the made-up ones: the sample goes first.
  if (D.settings.sample) { D = leaveSample(D) || D; D.settings.sample = false; if (D.setup) D.setup.put = 1; if (act !== "solo" && !band(act)) act = "solo"; }
  let venueId = "";
  if (e.location) {
    const L = splitLocation(e.location);
    let v = matchIn(L.name, D.venues);   // "Corner Tap, 12 Main St" is the Corner Tap you already have
    if (!v) { v = newVenue({ name: L.name, address: L.address }); D.venues.push(v); }
    venueId = v.id;
  }
  const g = { id: uid(), calKey: e.src === "read" ? undefined : e.key, calSrc: e.src || "file", aiGroup: (e.ai && e.ai.group) || undefined, title: e.title, clientId: "", date: e.date, start: e.start, end: e.end, loadIn: "", venueId, roomId: "", pay: e.pay || 0, status: "booked", act, lineupId: "", notes: (e.desc || "").slice(0, 1000), payments: [], payouts: [], invoice: null };
  // No place in the event: the title may name one. And a band in the title is who played.
  const m = guessGig({ title: e.title, location: e.location, venueId }); if (!venueId) g.venueId = m.venueId; if (m.act) g.act = m.act;
  const t = findTemplate(g);
  if (t) { applyTemplate(g, t); setPaid(g, g.date < addD(today(), -60)); } else g.needsInfo = true;
  D.gigs.push(g);
  return g;
}
function impDo() {
  let n = 0;
  // A second look at the clients you typed in: a "contact" with a row of gigs named after it is really a place.
  const fixed = placeFix(IMP.evs.filter(e => IMP.sel.has(e.key) && !e.have), qbVenue());
  IMP.evs.filter(e => IMP.sel.has(e.key) && !e.have).forEach(e => { addCalGig(e, D.cal.lastAct && band(D.cal.lastAct) ? D.cal.lastAct : "solo"); n++; });
  // What the AI couldn't call and you haven't answered stays in the queue (Home › When you have time), like "Revisit later". Never silently "not a gig".
  if (IMP.fromCal) { const wait = new Set(IMP.evs.filter(e => e.later || (impOpen(e) && !IMP.sel.has(e.key))).map(e => e.key));
    IMP.evs.forEach(e => { if (!wait.has(e.key) && !e.have) D.cal.seen[e.key] = IMP.sel.has(e.key) ? "gig" : "no"; }); seriesNo(IMP.evs, wait); CALQ = IMP.evs.filter(e => wait.has(e.key)); }
  save(); toast(n + " gigs added" + (fixed.length ? `. ${fixed[0].name} is now a venue, not a contact` : ""));
  BRUN = null;
  if (D.gigs.some(g => g.needsInfo)) batchFill(); else { closeSheet(); tab("gigs"); }
}
