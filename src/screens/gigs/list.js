// Gigs tab: the reel, sorts and filters, the calendar jump, Select mode.
VIEWS.gigs = () => {
  const t = today();
  const f = ui.gf;
  let list = VG().filter(g => ui.gigSeg === "all" ? true : ui.gigSeg === "upcoming" ? g.date >= t : g.date < t)
    .filter(g => (!f.client || g.clientId === f.client) && (!f.venue || g.venueId === f.venue) && (!f.act || g.act === f.act) && (f.min === "" || takeHome(g) >= +f.min) && (f.max === "" || takeHome(g) <= +f.max) && (!f.link || g.linkId === f.link) && (!f.sub || subKey(g) === f.sub));
  if (f.link && !link(f.link)) { f.link = ""; f.sub = ""; }
  const nf = ["client", "venue", "act", "link"].filter(k => f[k]).length + (f.min !== "" || f.max !== "" ? 1 : 0);
  let h = `<div class="top">${ui.origin && originPill() ? `<div style="min-width:0;flex:1">${originPill()}</div>` : "<h1>Gigs</h1>"}<div style="display:flex;gap:8px;align-items:center"><button class="plus alt" aria-label="Jump to a date" onclick="calJump()">${ICON.calendar}</button><button class="plus" aria-label="Add gig" onclick="gigForm()">${ICON.plus}</button></div></div>`;
  h += segBar("w-gigs", [["past", "Past"], ["all", "All"], ["upcoming", "Upcoming"]], ui.gigSeg, k => `ui.gigSeg='${k}';ui.gigRev=false;ui.center=true;render()`);
  // Tap the active sort again to flip it (newest first ⇄ oldest first, highest ⇄ lowest).
  const flip = (k, l, down) => `<button class="chip ${ui.gigSort === k ? "on" : ""}" onclick="if(ui.gigSort==='${k}')ui.gigRev=!ui.gigRev;else{ui.gigSort='${k}';ui.gigRev=false}ui.center=true;render()" aria-label="Sort by ${l}${ui.gigSort === k ? (down ? ", newest or highest first" : ", oldest or lowest first") : ""}">${l}${ui.gigSort === k ? (down ? " ↓" : " ↑") : ""}</button>`;
  const base = ui.gigSeg === "upcoming" ? 1 : -1, dir = ui.gigRev ? -base : base;
  const fl = [f.link && ["link", "Linked: " + link(f.link).name], f.client && ["client", (client(f.client) || {}).name], f.venue && ["venue", (venue(f.venue) || {}).name], f.act && ["act", f.act === "solo" ? "Solo" : (band(f.act) || {}).name], (f.min !== "" || f.max !== "") && ["pay", (f.min !== "" ? money(f.min) : "$0") + (f.max !== "" ? "–" + money(f.max) : "+")]].filter(Boolean);
  h += `<div class="chips gchips">${nf ? `<button class="chip clr" onclick="clearFilter('all')">✕ Clear${nf > 1 ? " all" : ""}</button>${fl.map(([k, l]) => `<button class="chip on" onclick="clearFilter('${k}')" aria-label="Remove filter ${esc(l)}">${esc(l)} ✕</button>`).join("")}<span class="cdiv"></span>` : ""}${flip("date", "Date", dir < 0)}${flip("pay", "Pay", !ui.gigRev)}${flip("tier", "Tier", !ui.gigRev)}<span style="flex:1"></span><button class="chip ${SEL.for === "gigs" ? "on" : ""}" onclick="SEL.for==='gigs'?selEnd():selStart('gigs')">${SEL.for === "gigs" ? "Done" : "Select"}</button><button class="chip" onclick="filterForm()">Filter${nf ? " ›" : ""}</button></div>`;
  // Filtered to linked gigs: switch between its busy-season segments (a quick report), and edit them all in one place.
  if (f.link) { const l = link(f.link);
    if ((l.rules || []).length) h += `<div style="margin-top:10px">${segBar("w-sub", [["", "All"], ["default", "Default"], ...l.rules.map(r => [r.id, r.name])], f.sub || "", k => `ui.gf.sub='${k}';ui.center=true;render()`)}</div>`;
    const tot = list.filter(g => counts(g) && g.date <= t).reduce((a, g) => a + takeHome(g), 0);
    h += `<div class="lbar"><span class="t2">${list.length} gig${list.length === 1 ? "" : "s"} · ${money(Math.round(tot))} take-home so far</span><button class="back" style="padding:0" onclick="linkSheet('${l.id}')">Edit all ›</button></div>`; }
  if (!list.length) return h + `<div class="card" style="margin-top:16px;min-height:200px" data-sw="seg" data-seg="w-gigs">${empty(nf ? "No gigs match these filters." : ui.gigSeg === "upcoming" ? "No upcoming gigs. Tap + to add one." : "No gigs here yet.")}</div>`;
  const key = g => g.date + (g.start || "");
  const live = g => g.status !== "cancelled";
  const next = list.filter(g => g.date >= t && live(g)).sort((a, b) => key(a).localeCompare(key(b)))[0];
  const last = list.filter(g => g.date < t && live(g) && g.status !== "inquiry").sort((a, b) => key(b).localeCompare(key(a)))[0];
  const call = g => next && g.id === next.id ? ` data-next data-call="Up next · ${esc(relDays(g.date))}" class="card tl-i call-next tb-${gigTier(takeHome(g))}"`
    : last && g.id === last.id ? ` data-last data-call="Last played" class="card tl-i call-last tb-${gigTier(takeHome(g))}"` : ` class="card tl-i tb-${gigTier(takeHome(g))}"`;
  const picking = SEL.for === "gigs";
  const item = g => `<div data-id="${g.id}" data-d="${g.date}"${call(g)}>${gigRow(g, picking ? { sel: true } : { reel: true })}</div>`;
  let out = "";
  if (ui.gigSort === "date") {
    // A flat list in date order. A "Today" line splits coming from played; a thin colored line marks where each month starts.
    list.sort((a, b) => dir * key(a).localeCompare(key(b)));
    const now = `<div class="nowline" role="separator">Today · ${MON[pd(t).getMonth()]} ${pd(t).getDate()}</div>`;
    let placed = false, prevM = "";
    list.forEach(g => {
      if (!placed && (dir < 0 ? g.date < t : g.date >= t) && ui.gigSeg === "all") { out += now; placed = true; }
      const m = g.date.slice(0, 7);
      if (prevM && m !== prevM) { const d = pd(g.date); out += `<div class="mline" style="--mc:${MTXT[d.getMonth()]}">${MON[d.getMonth()]} ${d.getFullYear()}</div>`; }
      prevM = m; out += item(g);
    });
    if (!placed && ui.gigSeg === "all") out = dir < 0 ? out + now : now + out;
  } else if (ui.gigSort === "pay") {
    list.sort((a, b) => (ui.gigRev ? -1 : 1) * (takeHome(b) - takeHome(a)));
    out = list.map(item).join("");
  } else {
    for (const tr of ui.gigRev ? ["bronze", "silver", "gold"] : ["gold", "silver", "bronze"]) {
      const gs = list.filter(g => gigTier(takeHome(g)) === tr).sort((a, b) => dir * a.date.localeCompare(b.date));
      if (!gs.length) continue;
      out += `<div class="nowline"><span class="c-${tr}">${TNAME[tr]} · ${gs.length}</span></div>` + gs.map(item).join("");
    }
  }
  // The whole list lives in one tile that scrolls on its own; it opens centered on your next gig.
  h += `<div class="tlbox" id="tlbox" data-sw="seg" data-seg="w-gigs" data-swc=".tl" onscroll="ui.tlY=this.scrollTop"><div class="tl">${out}</div></div>`;
  // Batch changes live here: filter to a client (or band, venue…), tap Select, pick gigs, act on all of them.
  if (picking) h += selBar("selfix");
  const nUp = list.filter(g => g.date >= t && g.status !== "cancelled").length;
  h += `<div class="pageend">${list.length} gig${list.length === 1 ? "" : "s"}${nf ? " (filtered)" : ""} · ${nUp} coming up</div>`;
  return h;
};
// Calendar jump: a month grid with your gigs on it. Tap a day and the gigs tile rolls there.
let CJ = null;
function calJump(ym) {
  if (!ym) { const box = $("#tlbox"), mid = box && [...box.querySelectorAll("[data-d]")].find(e => e.offsetTop + e.offsetHeight / 2 >= box.scrollTop + box.clientHeight / 2); ym = (mid ? mid.dataset.d : today()).slice(0, 7); }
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
  if (ui.gigSort !== "date" || ui.gigSeg !== "all" || ui.gf.client || ui.gf.venue || ui.gf.act || ui.gf.min !== "" || ui.gf.max !== "") { ui.gigSort = "date"; ui.gigSeg = "all"; ui.gigRev = false; clearFilter("all"); }
  const box = $("#tlbox"); if (!box) return;
  const els = [...box.querySelectorAll("[data-d]")]; if (!els.length) return;
  // The gig on that day, or the closest one to it.
  const el = els.reduce((a, e) => Math.abs(diff(e.dataset.d, ds)) < Math.abs(diff(a.dataset.d, ds)) ? e : a, els[0]);
  box.scrollTo({ top: el.offsetTop - box.clientHeight / 2 + el.offsetHeight / 2, behavior: matchMedia("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth" });
  if (el.dataset.d !== ds) toast(`Nothing on ${fshort(ds)}: here's the closest, ${fshort(el.dataset.d)}`);
}
// A reel card, opened up: when, where, the notes (this gig's own first in weight), and how to go on.
function gigMore(g) {
  const l = linkOf(g), ln = l && (l.notes || "").trim(), n = (g.notes || "").trim(), v = venueLabel(g);
  const time = g.start ? ftime(g.start) + (g.end ? "–" + ftime(g.end) : "") + (g.loadIn ? " · load-in " + ftime(g.loadIn) : "") + (g.call ? " · call " + ftime(g.call) : "") : "";
  const line = (k, v, cls = "") => `<div class="tx-r"><span class="tx-k">${k}</span><span class="tx-v ${cls}">${v}</span></div>`;
  return (time ? line("When", esc(time)) : "") + (v ? line("Where", esc(v)) : "") + (ln ? line("Linked notes", esc(ln), "tx-n") : "") +
    line("Notes", n ? esc(n) : `<span class="t2">None for this gig</span>`, n ? "tx-n tx-own" : "") + `<div class="tx-go">Tap again to open ›</div>`;
}
// First tap on a reel card opens it up (and closes any other); a tap on an opened card goes to the gig.
function reelTap(btn, id) {
  const card = btn.closest(".tl-i"), g = gig(id); if (!card || !g) return;
  if (card.classList.contains("open")) return openGig(id);
  card.closest(".tl").querySelectorAll(".tl-i.open").forEach(c => { c.classList.remove("open"); c.querySelector(".row").setAttribute("aria-expanded", "false"); });
  card.querySelector(".tl-x>div").innerHTML = gigMore(g);
  card.offsetHeight; card.classList.add("open"); btn.setAttribute("aria-expanded", "true");
  // Opened near the bottom of the reel: once it has grown, nudge the reel up just enough to show all of it.
  // (Your finger is already off the screen; a card that fits doesn't move at all.)
  const box = card.closest(".tlbox");
  setTimeout(() => {
    if (!card.isConnected || !card.classList.contains("open")) return;
    const over = card.offsetTop + card.offsetHeight + 34 - (box.scrollTop + box.clientHeight);
    if (over > 0) box.scrollBy({ top: Math.min(over, card.offsetTop - box.scrollTop - 30), behavior: matchMedia("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth" });
  }, 240);
}
// Fit the gigs tile to the screen (about 10 cards at most), then center it on the next gig, or put it back where you left it.
const REELH = () => (screen.height >= 740 ? 400 : 340);
function fitGigs() {
  const box = $("#tlbox"); if (!box) return;
  // A fixed height (about 4 cards, the 4th spilling over), the same on every visit: it never shrinks to fit what's above
  // it (a ↩ pill, a filter chip). The page scrolls past it, and its padding keeps the bottom clear of the tab bar.
  const tb = $("#tabs").offsetHeight + 28 + ($(".selfix") ? $(".selfix").offsetHeight + 10 : 0), y0 = box.getBoundingClientRect().top + scrollY;
  box.style.height = `clamp(300px, calc(100svh - ${Math.round(y0 + tb)}px), 440px)`;
  const fx = ui.focus && box.querySelector(`[data-id="${ui.focus}"]`); ui.focus = null;
  const el = fx || (ui.center && ui.gigSort === "date" ? box.querySelector("[data-next]") || box.querySelector("[data-last]") : null);
  if (el) box.scrollTop = el.offsetTop - box.clientHeight / 2 + el.offsetHeight / 2;
  else if (ui.center) box.scrollTop = 0;
  else if (ui.tlY != null) box.scrollTop = ui.tlY;
  ui.center = false; ui.tlY = box.scrollTop;
}
addEventListener("resize", () => { if ($("#tlbox")) { const y = $("#tlbox").scrollTop; ui.tlY = y; fitGigs(); } });
function filterForm() {
  const f = ui.gf;
  openSheet(shead("Filter gigs") +
    field("Client", select("f_client", [["", "Any client"], ...D.clients.filter(c => D.gigs.some(g => g.clientId === c.id)).sort((a, b) => a.name.localeCompare(b.name)).map(c => [c.id, c.name])], f.client)) +
    field("Venue", select("f_venue", [["", "Any venue"], ...D.venues.filter(v => D.gigs.some(g => g.venueId === v.id)).sort((a, b) => a.name.localeCompare(b.name)).map(v => [v.id, v.name])], f.venue)) +
    field("Band or solo", select("f_act", [["", "Anyone"], ...(D.gigs.some(g => g.act === "solo") ? [["solo", "Solo"]] : []), ...D.bands.filter(b => D.gigs.some(g => g.act === b.id)).map(b => [b.id, b.name])], f.act)) +
    `<div class="f2">${field("Your take-home from $", input("f_min", f.min, 'type="number" inputmode="numeric" placeholder="0"'))}${field("Pay up to $", input("f_max", f.max, 'type="number" inputmode="numeric" placeholder="any"'))}</div>` +
    `<button class="btn sbtn" onclick="ui.gf={client:val('f_client'),venue:val('f_venue'),act:val('f_act'),min:val('f_min'),max:val('f_max')};closeSheet();render()">Show gigs</button>
     <button class="btn2" style="width:100%;margin-top:10px" onclick="clearFilter('all');closeSheet()">Clear filters</button>`);
}
// Open the Gigs tab filtered to one band, client or venue: one list, never a second copy of it.
// Opens Gigs filtered. Coming from a page (a gig included), the ↩ pill goes back to it, and from a gig the reel opens on that gig.
function seeGigs(k, id) {
  const top = nav.stack[nav.stack.length - 1], back = nav.tab !== "gigs" || !!top; if (back) markOrigin(); const o = ui.origin;
  closeSheet(); clearFilter("all"); ui.gf[k] = id; ui.gigSort = "date"; ui.gigSeg = "all"; ui.gigRev = false;
  if (top && top.view === "gig") ui.focus = top.id;
  tab("gigs"); if (back) { ui.origin = o; render(); }
}
// The first active filter's name, shown in the Filter chip itself (no extra row above the reel).
function fname() { const f = ui.gf; return f.client ? (client(f.client) || {}).name : f.venue ? (venue(f.venue) || {}).name : f.act ? (f.act === "solo" ? "Solo" : (band(f.act) || {}).name) : (f.min !== "" ? money(f.min) : "$0") + (f.max !== "" ? "–" + money(f.max) : "+"); }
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
