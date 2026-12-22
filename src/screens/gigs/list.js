// Gigs tab: the reel, sorts and filters, the calendar jump, Select mode.
// The Gigs tab is musician mode: what's next and what's coming up, soonest on top, in the page itself (no window
// inside the page to scroll). Past gigs are tucked away like an archive: "Show past gigs" at the end of the list, or in
// Sort & filter. History is really a client and money thing.
VIEWS.gigs = () => {
  const t = today(), f = ui.gf;
  if (ui.gigSort === "tier" && !tiersOn()) ui.gigSort = "date";
  if (f.link && !link(f.link)) { f.link = ""; f.sub = ""; }
  const match = g => (!f.client || (f.client === "__none" ? !g.clientId : g.clientId === f.client)) && (!f.venue || g.venueId === f.venue) && (!f.act || g.act === f.act) && (f.min === "" || takeHome(g) >= +f.min) && (f.max === "" || takeHome(g) <= +f.max) && (!f.link || g.linkId === f.link) && (!f.sub || subKey(g) === f.sub);
  const all = VG().filter(match), up = all.filter(g => g.date >= t), past = all.filter(g => g.date < t), list = ui.gigPast ? all : up;
  const nf = ["client", "venue", "act", "link"].filter(k => f[k]).length + (f.min !== "" || f.max !== "" ? 1 : 0);
  let h = `<div class="gtop"><div class="top">${ui.origin && originPill() ? `<div style="min-width:0;flex:1">${originPill()}</div>` : "<h1>Gigs</h1>"}<div style="display:flex;gap:8px;align-items:center"><button class="plus alt" aria-label="Search" onclick="searchSheet()">${ICON.search}</button><button class="plus alt" aria-label="Jump to a date" onclick="calJump()">${ICON.calendar}</button><button class="plus" aria-label="Add gig" onclick="gigForm()">${ICON.plus}</button></div></div>`;
  // One small row: what you're looking at (and any filters, tap to remove), then Select and Sort & filter.
  const fl = [f.link && ["link", "Linked: " + link(f.link).name], f.client && ["client", (client(f.client) || { name: "No client" }).name], f.venue && ["venue", (venue(f.venue) || {}).name], f.act && ["act", f.act === "solo" ? "Solo" : (band(f.act) || {}).name], (f.min !== "" || f.max !== "") && ["pay", (f.min !== "" ? money(f.min) : "$0") + (f.max !== "" ? "–" + money(f.max) : "+")]].filter(Boolean);
  const sorted = ui.gigSort !== "date" || ui.gigRev, sortL = { date: "Date", pay: "Pay", tier: "Tier" }[ui.gigSort] + (ui.gigRev ? " ↑" : "");
  h += `<div class="chips gchips" style="margin-top:4px">${nf ? fl.map(([k, l]) => `<button class="chip on" onclick="clearFilter('${k}')" aria-label="Remove filter ${esc(l)}">${esc(l)} ✕</button>`).join("") : `<span class="lbl" id="gsum">${up.length} coming up${ui.gigPast ? ` · ${past.length} past` : ""}</span>`}${ui.gigPast && nf ? `<button class="chip on" onclick="ui.gigPast=false;render()" aria-label="Hide past gigs">Past ✕</button>` : ""}${sorted ? `<button class="chip on" onclick="ui.gigSort='date';ui.gigRev=false;render()" aria-label="Back to date order">${sortL} ✕</button>` : ""}<span style="flex:1"></span><button class="chip ${SEL.for === "gigs" ? "on" : ""}" onclick="SEL.for==='gigs'?selEnd():selStart('gigs')">${SEL.for === "gigs" ? "Done" : "Select"}</button><button class="chip" onclick="filterForm()">Sort &amp; filter</button></div></div>`;
  // Filtered to linked gigs: switch between its busy-season segments (a quick report), and edit them all in one place.
  if (f.link) { const l = link(f.link);
    if ((l.rules || []).length) h += `<div style="margin-top:10px">${segBar("w-sub", [["", "All"], ["default", "Default"], ...l.rules.map(r => [r.id, r.name])], f.sub || "", k => `ui.gf.sub='${k}';render()`)}</div>`;
    const tot = all.filter(g => counts(g) && g.date <= t).reduce((a, g) => a + takeHome(g), 0);
    h += `<div class="lbar"><span class="t2">${all.length} gig${all.length === 1 ? "" : "s"} · ${money(Math.round(tot))} take-home so far</span><button class="back" style="padding:0" onclick="linkSheet('${l.id}')">Edit all ›</button></div>`; }
  const pastBtn = past.length ? `<button class="pageend pastbtn" onclick="ui.gigPast=!ui.gigPast;render()">${ui.gigPast ? "Hide past gigs" : `Show past gigs · ${past.length}`}</button>` : "";
  if (!list.length) return h + `<div class="card" style="margin-top:16px;min-height:160px">${empty(nf ? (past.length ? "Nothing coming up matches these filters." : "No gigs match these filters.") : "No upcoming gigs. Tap + to add one.")}</div>` + pastBtn;
  const key = g => g.date + (g.start || ""), live = g => g.status !== "cancelled";
  const next = up.filter(live).sort((a, b) => key(a).localeCompare(key(b)))[0];
  const last = past.filter(g => live(g) && g.status !== "inquiry").sort((a, b) => key(b).localeCompare(key(a)))[0];
  const call = g => next && g.id === next.id ? ` data-next data-call="Up next · ${esc(relDays(g.date))}" class="card tl-i call-next tb-${gigTier(takeHome(g))}"`
    : last && g.id === last.id ? ` data-last data-call="Last played" class="card tl-i call-last tb-${gigTier(takeHome(g))}"` : ` class="card tl-i tb-${gigTier(takeHome(g))}"`;
  const picking = SEL.for === "gigs";
  const item = g => `<div data-id="${g.id}" data-d="${g.date}"${call(g)}>${gigRow(g, picking ? { sel: true } : { reel: true })}</div>`;
  // In date order, a thin colored line marks where each month starts.
  const run = gs => { let o = "", pm = ""; gs.forEach(g => { const m = g.date.slice(0, 7); if (pm && m !== pm) { const d = pd(g.date); o += `<div class="mline" style="--mc:${MTXT[d.getMonth()]}">${MON[d.getMonth()]} ${d.getFullYear()}</div>`; } pm = m; o += item(g); }); return o; };
  let out = "";
  if (ui.gigSort === "date") {
    // Coming up: soonest on top, further out going down (tap Date in Sort & filter to flip). Past gigs, when shown,
    // follow under their own line, most recent first: either way, the closer to today, the closer to the top.
    const d = ui.gigRev ? -1 : 1;
    out = run(up.slice().sort((a, b) => d * key(a).localeCompare(key(b))));
    if (ui.gigPast && past.length) out += `<div class="nowline" role="separator" id="pastline">Past gigs · ${ui.gigRev ? "oldest" : "most recent"} first</div>` + run(past.slice().sort((a, b) => -d * key(a).localeCompare(key(b))));
  } else if (ui.gigSort === "pay") {
    out = list.slice().sort((a, b) => (ui.gigRev ? -1 : 1) * (takeHome(b) - takeHome(a))).map(item).join("");
  } else {
    for (const tr of ui.gigRev ? ["bronze", "silver", "gold"] : ["gold", "silver", "bronze"]) {
      const gs = list.filter(g => gigTier(takeHome(g)) === tr).sort((a, b) => key(a).localeCompare(key(b)));
      if (!gs.length) continue;
      out += `<div class="nowline"><span class="c-${tr}">${TNAME[tr]} · ${gs.length}</span></div>` + gs.map(item).join("");
    }
  }
  h += `<div class="glist" id="glist"><div class="tl">${out}</div></div>`;
  // Batch changes live here: filter to a client (or band, venue…), tap Select, pick gigs, act on all of them.
  if (picking) h += selBar("selfix");
  return h + (pastBtn || `<div class="pageend">${up.length} coming up</div>`);
};
// Calendar jump: a month grid with your gigs on it. Tap a day and the gigs tile rolls there.
let CJ = null;
function calJump(ym) {
  if (!ym) { const mid = [...document.querySelectorAll("#glist [data-d]")].find(e => e.getBoundingClientRect().bottom > innerHeight / 2); ym = (mid ? mid.dataset.d : today()).slice(0, 7); }
  CJ = ym;
  const [y, m] = ym.split("-").map(Number), first = new Date(y, m - 1, 1, 12), days = new Date(y, m, 0).getDate(), pal = MPAL[m - 1], t = today();
  const by = {}; VG().filter(g => g.date.slice(0, 7) === ym && g.status !== "cancelled").forEach(g => (by[g.date] = by[g.date] || []).push(g));
  const shift = n => { const d = new Date(y, m - 1 + n, 1, 12); return iso(d).slice(0, 7); };
  let cells = "";
  for (let i = 0; i < first.getDay(); i++) cells += `<span></span>`;
  for (let d = 1; d <= days; d++) {
    const ds = ym + "-" + String(d).padStart(2, "0"), gs = by[ds] || [];
    cells += `<button class="cj-d${ds === t ? " now" : ""}${gs.length ? " has" : ""}" onclick="calGo('${ds}')" aria-label="${fdate(ds)}${gs.length ? ", " + gs.length + " gig" + (gs.length > 1 ? "s" : "") : ""}"><span>${d}</span>${gs.length ? `<i>${gs.slice(0, 3).map(g => `<b class="dt-${gigTier(takeHome(g))}"></b>`).join("")}</i>` : ""}</button>`;
  }
  const n = Object.values(by).flat().length;
  const html = shead("Jump to a date") + `<div class="cj-h" style="--mc:${pal[0]};color:${pal[1]}"><button onclick="calJump('${shift(-1)}')" aria-label="Previous month">‹</button><div><b>${["January", "February", "March", "April", "May", "June", "July", "August", "September", "October", "November", "December"][m - 1]}</b> ${y}</div><button onclick="calJump('${shift(1)}')" aria-label="Next month">›</button></div>
    <div class="card pad"><div class="cj-g">${DOW.map(d => `<span class="cj-w">${d[0]}</span>`).join("")}${cells}</div></div>
    <p class="hint" style="margin:10px 4px 0">${n ? n + " gig" + (n === 1 ? "" : "s") + " this month. " : "No gigs this month. "}Tap a day to jump there.</p>
    <div class="btns" style="margin-top:12px"><button class="btn2" onclick="calJump('${shift(-12)}')">‹ ${y - 1}</button><button class="btn2" onclick="calGo('${t}')">Today</button><button class="btn2" onclick="calJump('${shift(12)}')">${y + 1} ›</button></div>`;
  if ($(".ov:last-child h2") && $(".ov:last-child h2").textContent === "Jump to a date") openSheet(html); else pushSheet(html);
}
function calGo(ds) {
  closeSheet();
  // Every gig, in date order; a day in the past brings the past gigs out.
  ui.gf = { client: "", venue: "", act: "", min: "", max: "" }; ui.gigSort = "date"; ui.gigRev = false; if (ds < today()) ui.gigPast = true;
  render();
  const els = [...document.querySelectorAll("#glist [data-d]")]; if (!els.length) return;
  // The gig on that day, or the closest one to it.
  const el = els.reduce((a, e) => Math.abs(diff(e.dataset.d, ds)) < Math.abs(diff(a.dataset.d, ds)) ? e : a, els[0]);
  el.scrollIntoView({ block: "center", behavior: matchMedia("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth" });
  if (el.dataset.d !== ds) toast(`Nothing on ${fshort(ds)}: here's the closest, ${fshort(el.dataset.d)}`);
}
// Reel windows (Home's Coming up, a client's gigs, a venue's) are this tall.
const REELH = () => (screen.height >= 740 ? 400 : 340);
// After a redraw of the Gigs tab: back from a gig, the page sits on that gig's card; a fresh visit starts at the top.
function fitGigs() {
  const box = $("#glist"); if (!box) return;
  const fx = ui.focus && box.querySelector(`[data-id="${ui.focus}"]`); ui.focus = null;
  if (fx) fx.scrollIntoView({ block: "center" }); else if (ui.center) scrollTo(0, 0);
  ui.center = false;
}
// A sort button in the sheet: the list behind re-sorts right away; the sheet itself isn't redrawn (your filter picks stay).
function gSort(b) {
  const k = b.dataset.k; if (ui.gigSort === k) ui.gigRev = !ui.gigRev; else { ui.gigSort = k; ui.gigRev = false; }
  [...b.parentNode.children].forEach(x => { const on = x === b; x.classList.toggle("on", on); x.textContent = x.dataset.l + (on ? (ui.gigRev ? " ↑" : " ↓") : ""); });
  render();
}
function filterForm() {
  const f = ui.gf;
  // Sort lives here too: tap the one that's on to flip it (soonest ⇄ furthest, highest ⇄ lowest).
  const so = (k, l) => `<button data-k="${k}" data-l="${l}" class="${ui.gigSort === k ? "on" : ""}" onclick="gSort(this)">${l}${ui.gigSort === k ? (ui.gigRev ? " ↑" : " ↓") : ""}</button>`;
  openSheet(shead("Sort & filter") +
    `<label class="f"><span>Sort by</span></label><div class="seg">${so("date", "Date")}${so("pay", "Pay")}${tiersOn() ? so("tier", "Tier") : ""}</div>` +
    field("Client", select("f_client", [["", "Any client"], ...D.clients.filter(c => D.gigs.some(g => g.clientId === c.id)).sort((a, b) => a.name.localeCompare(b.name)).map(c => [c.id, c.name])], f.client)) +
    field("Venue", select("f_venue", [["", "Any venue"], ...D.venues.filter(v => D.gigs.some(g => g.venueId === v.id)).sort((a, b) => a.name.localeCompare(b.name)).map(v => [v.id, v.name])], f.venue)) +
    field("Band or solo", select("f_act", [["", "Anyone"], ...(D.gigs.some(g => g.act === "solo") ? [["solo", "Solo"]] : []), ...D.bands.filter(b => D.gigs.some(g => g.act === b.id)).map(b => [b.id, b.name])], f.act)) +
    `<div class="f2">${field("Your take-home from $", input("f_min", f.min, 'type="number" inputmode="numeric" placeholder="0"'))}${field("Pay up to $", input("f_max", f.max, 'type="number" inputmode="numeric" placeholder="any"'))}</div>` +
    `<label class="check" style="padding:14px 0 0"><input type="checkbox" id="f_past" ${ui.gigPast ? "checked" : ""}><div class="grow"><div class="t1">Include past gigs</div><div class="t2">They follow the upcoming ones, most recent first</div></div></label>` +
    `<button class="btn sbtn" onclick="ui.gf={client:val('f_client'),venue:val('f_venue'),act:val('f_act'),min:val('f_min'),max:val('f_max'),link:ui.gf.link,sub:ui.gf.sub};ui.gigPast=$('#f_past').checked;closeSheet();render()">Show gigs</button>
     <button class="btn2" style="width:100%;margin-top:10px" onclick="clearFilter('all');closeSheet()">Clear filters</button>`);
}
// Open the Gigs tab filtered to one band, client or venue: one list, never a second copy of it.
const gigsReset = () => { ui.gf = { client: "", venue: "", act: "", min: "", max: "" }; ui.gigSort = "date"; ui.gigPast = false; ui.gigRev = false; };
// Opens Gigs filtered. Coming from a page (a gig included), the ↩ pill goes back to it, and from a gig the reel opens on that gig.
function seeGigs(k, id) {
  const top = nav.stack[nav.stack.length - 1], back = nav.tab !== "gigs" || !!top; if (back) markOrigin(); const o = ui.origin;
  closeSheet(); tab("gigs");            // the usual view first, then this one filter on top of it
  ui.gf[k] = id; ui.center = true; ui.gigPast = true; if (top && top.view === "gig") ui.focus = top.id; if (back) ui.origin = o;   // a client's, venue's or band's gigs: the history comes along
  render();
}
function clearFilter(k) { if (k === "link") ui.gf.sub = ""; if (k === "all") ui.gf = { client: "", venue: "", act: "", min: "", max: "" }; else if (k === "pay") { ui.gf.min = ""; ui.gf.max = ""; } else ui.gf[k] = ""; render(); }
// Select several gigs, then act on them all at once.
const SEL = { for: "", ids: new Set() };
function selStart(k) { SEL.for = k; SEL.ids = new Set(); render(); }
function selEnd() { SEL.for = ""; SEL.ids = new Set(); render(); }
function selTog(id, on) { on ? SEL.ids.add(id) : SEL.ids.delete(id); selCount(); }
function selCount() { const n = SEL.ids.size; document.querySelectorAll(".selbar button").forEach(b => b.disabled = !n); const e = $("#selN"); if (e) e.textContent = n ? n + " selected" : "Pick gigs"; }
function selAll(on) { document.querySelectorAll("input.gsel").forEach(i => { i.checked = on; selTog(i.value, on); }); }
function selBar(cls = "") {
  return `<div class="sbar selbar ${cls}"><div style="display:flex;justify-content:space-between;align-items:center;margin:0 4px 8px"><b id="selN" class="t2" style="color:var(--ink)">Pick gigs</b><span><button class="back" style="padding:0 8px" onclick="selAll(true)">All</button><button class="back" style="padding:0" onclick="selAll(false)">None</button></span></div>
   <div class="btns"><button class="btn sm" disabled onclick="selPaid()">${ICON.check} Mark paid</button><button class="btn2 sm" disabled onclick="selInvoiced()">Invoiced</button><button class="btn2 sm" disabled onclick="selStatus()">Status…</button><button class="btn2 sm" disabled onclick="selLink()">Link</button></div></div>`;
}
function selPaid() {
  let n = 0; SEL.ids.forEach(id => { const g = gig(id), bal = Math.max(0, (+g.pay || 0) - paidTotal(g)); if (bal && g.status !== "cancelled") { g.payments = g.payments || []; g.payments.push({ amount: bal, method: "Other", date: today(), note: "Marked paid" }); g.status = "paid"; n++; } });
  SEL.for = ""; save(); toast(n ? `Marked ${n} gig${n === 1 ? "" : "s"} paid` : "Those were already paid");
}
function selInvoiced() {
  let n = 0; SEL.ids.forEach(id => { const g = gig(id); if (!(g.invoice && g.invoice.sentAt) && ["booked", "invoiced"].includes(g.status)) { g.invoice = { ...(g.invoice || {}), sentAt: g.date < today() ? g.date : today(), terms: termsOf(g), manual: true }; g.status = "invoiced"; n++; } });
  SEL.for = ""; save(); toast(n ? `Marked ${n} invoiced` : "Nothing to mark (already invoiced or paid)");
}
function selLink() {
  const gs = [...SEL.ids].map(gig).filter(Boolean), have = [...new Set(gs.map(g => g.linkId).filter(Boolean))], free = gs.filter(g => !g.linkId);
  if (!free.length) return toast("Those are already linked");
  if (have.length > 1) return toast("Those belong to different links. Pick gigs from one, or unlinked ones");
  if (have.length) { const l = link(have[0]); if (!confirm(`Add ${free.length} gig${free.length === 1 ? "" : "s"} to “${l.name}”? They take on its client, venue, pay and hours.`)) return; free.forEach(g => joinLink(g, l)); }
  else { if (free.length < 2) return toast("Pick two or more gigs to link"); free.sort((a, b) => b.date.localeCompare(a.date)); makeLink(free, free[0].title); }
  SEL.for = ""; save(); toast(`Linked ${free.length} gig${free.length === 1 ? "" : "s"}`);
}
function selStatus() {
  pushSheet(shead("Set status", `<button class="back" onclick="closeTop()">Cancel</button>`) + `<p class="hint" style="margin:0 4px 10px">For the ${SEL.ids.size} gig${SEL.ids.size === 1 ? "" : "s"} you picked.</p><div class="card">${[["inquiry", "Inquiry"], ["hold", "On hold"], ["booked", "Booked"], ["cancelled", "Cancelled"]].map(([k, l]) => `<button class="row" onclick="selSetStatus('${k}')"><div class="grow t1">${l}</div>${ICON.chev}</button>`).join("")}</div>`);
}
function selSetStatus(st) { SEL.ids.forEach(id => { const g = gig(id); if (st === "booked" && ["invoiced", "paid"].includes(g.status)) return; g.status = st; }); const n = SEL.ids.size; SEL.for = ""; closeSheet(); save(); toast(`Set ${n} to ${st === "hold" ? "On hold" : st[0].toUpperCase() + st.slice(1)}`); }
