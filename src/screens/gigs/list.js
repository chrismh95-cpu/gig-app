// Gigs tab: the list, sorts and filters, the calendar jump, Select mode.
// The Gigs tab is musician mode: what's next and what's coming up, soonest on top, in the page itself (no window
// inside the page to scroll). ui.gigWhen = "up" (the usual) | "past" (a filter, newest first, on its own: never tacked on
// under the upcoming ones) | "all" (a venue's, band's or link's gigs, and Unpaid). 15 cards at a time (ui.gigN).
const gigMatch = (g, f = ui.gf) => (!f.client || (f.client === "__none" ? !g.clientId : g.clientId === f.client)) && (!f.venue || g.venueId === f.venue) && (!f.act || g.act === f.act) && (f.min === "" || takeHome(g) >= +f.min) && (f.max === "" || takeHome(g) <= +f.max) && (!f.link || g.linkId === f.link) && (!f.sub || subKey(g) === f.sub) && (!f.owed || owed(g) > 0) && (!f.ref || g.clientId && (client(g.clientId) || {}).leadId === f.ref);
VIEWS.gigs = () => {
  const t = today(), f = ui.gf;
  if (ui.gigSort === "tier" && !tiersOn()) ui.gigSort = "date";
  if (f.link && !link(f.link)) { f.link = ""; f.sub = ""; }
  // Back from a gig that isn't on this side of today (you swiped from an upcoming one into the past): show its side.
  const fx = ui.focus && gig(ui.focus); if (fx && ui.gigWhen !== "all" && gigMatch(fx)) ui.gigWhen = fx.date < t ? "past" : "up";
  const all = VG().filter(g => gigMatch(g)), up = all.filter(g => g.date >= t), past = all.filter(g => g.date < t), when = ui.gigWhen, list = when === "all" ? all : when === "past" ? past : up;
  const nf = ["client", "venue", "act", "link", "owed", "ref"].filter(k => f[k]).length + (f.min !== "" || f.max !== "" ? 1 : 0);
  let h = `<div class="gtop"><header class="nh"><div class="top">${topTitle("Gigs")}<div style="display:flex;gap:8px;align-items:center"><button class="plus alt" aria-label="Search" onclick="searchSheet()">${ICON.search}</button><button class="plus alt" id="g_cal" aria-label="Jump to a date" onclick="calJump()">${ICON.calendar}</button><button class="plus" aria-label="Add gig" onclick="gigForm()">${ICON.plus}</button></div></div></header>`;
  // One small row: what you're looking at (filters: tap one to remove it), then Select and Sort & filter.
  const fl = [f.owed && ["owed", "Unpaid"], f.ref && ["ref", "Sent by " + (client(f.ref) || { name: "a client" }).name], f.link && ["link", "Linked: " + link(f.link).name], f.client && ["client", (client(f.client) || { name: "No client" }).name], f.venue && ["venue", (venue(f.venue) || {}).name], f.act && ["act", f.act === "solo" ? "Solo" : (band(f.act) || {}).name], (f.min !== "" || f.max !== "") && ["pay", (f.min !== "" ? money(f.min) : "$0") + (f.max !== "" ? "–" + money(f.max) : "+")]].filter(Boolean);
  // The sort: hidden until you use it. Then it sits up here: tap it to flip the direction, ✕ to go back to normal.
  const sorted = ui.sortChip || ui.gigSort !== "date" || ui.gigRev, sortL = { date: "Date", pay: "Pay", tier: "Tier" }[ui.gigSort];
  h += `<div class="chips gchips" style="margin-top:4px">${when === "past" ? `<button class="chip on" id="c_past" onclick="gigsWhen('up')" aria-label="Remove filter Past gigs">Past gigs ✕</button>` : ""}${fl.map(([k, l]) => `<button class="chip on" onclick="clearFilter('${k}')" aria-label="Remove filter ${esc(l)}">${esc(l)} ✕</button>`).join("")}${(!nf || list.length) && !(sorted && (nf || when !== "up")) ? `<span class="lbl" id="gsum">${nf || when !== "up" ? list.length : `${up.length} coming up`}</span>` : ""}${sorted ? `<span class="chip on two"><button id="c_sort" onclick="gFlip()" aria-label="Sorted by ${sortL}. Flip the direction">${sortL} <b>${ui.gigRev ? "↑" : "↓"}</b></button><button onclick="gSortOff()" aria-label="Back to the usual order">✕</button></span>` : ""}<span style="flex:1"></span><button class="chip ${SEL.for === "gigs" ? "on" : ""}" id="g_sel" onclick="SEL.for==='gigs'?selEnd():selStart('gigs')">${SEL.for === "gigs" ? "Done" : "Select"}</button><button class="chip" id="g_filt" onclick="filterForm()">Sort &amp; filter</button></div></div>`;
  // Filtered to linked gigs: switch between its busy-season segments (a quick report), and edit them all in one place.
  if (f.link) { const l = link(f.link);
    if ((l.rules || []).length) h += `<div style="margin-top:10px">${segBar("w-sub", [["", "All"], ["default", "Default"], ...l.rules.map(r => [r.id, r.name])], f.sub || "", k => `ui.gf.sub='${k}';render()`)}</div>`;
    const tot = all.filter(g => counts(g) && g.date <= t).reduce((a, g) => a + takeHome(g), 0);
    h += `<div class="lbar"><span class="t2">${all.length} gig${all.length === 1 ? "" : "s"} · ${money(Math.round(tot))} take-home so far</span><button class="back" style="padding:0" onclick="linkSheet('${l.id}')">Edit all ›</button></div>`; }
  const key = g => g.date + (g.start || ""), live = g => g.status !== "cancelled";
  // The whole list in order, then cut to the first ui.gigN (further if you're coming back to a gig past that).
  const d = ui.gigRev ? -1 : 1, asc = (a, b) => key(a).localeCompare(key(b)), rank = g => ["gold", "silver", "bronze"].indexOf(gigTier(takeHome(g)));
  const order = ui.gigSort === "pay" ? list.slice().sort((a, b) => d * (takeHome(b) - takeHome(a)))
    : ui.gigSort === "tier" ? list.slice().sort((a, b) => d * (rank(a) - rank(b)) || asc(a, b))
    : [...(when === "past" ? [] : up.slice().sort((a, b) => d * asc(a, b))), ...(when === "up" ? [] : past.slice().sort((a, b) => -d * asc(a, b)))];
  if (fx) { const i = order.findIndex(g => g.id === fx.id); if (i >= ui.gigN) ui.gigN = Math.ceil((i + 1) / STEP) * STEP; }
  const show = order.slice(0, ui.gigN), left = order.length - show.length;
  // Under the list, as real buttons: more of the same, or the other side of today (a filter, back at the top).
  const other = when === "up" && past.length ? `<button class="btn2" id="g_past" onclick="gigsWhen('past')">Show past gigs · ${past.length}</button>` : when === "past" ? `<button class="btn2" id="g_up" onclick="gigsWhen('up')">Show coming up · ${up.length}</button>` : "";
  const foot = (left || other) && !(f.owed) ? `<div class="btns gfoot">${left ? `<button class="btn2" id="g_more" onclick="ui.gigN+=${STEP};render()">Show more gigs · ${left}</button>` : ""}${other}</div>` : "";
  if (!D.gigs.length) return h.replace(/<div class="chips gchips"[\s\S]*$/, "</div>") + firstGig();   // no gigs at all: the way in, not an empty list with filters
  if (!list.length) return h + `<div class="card" style="margin-top:16px;min-height:160px">${empty(f.owed ? "Nobody owes you anything. Nice." : nf ? (when === "up" && past.length ? "Nothing coming up matches these filters." : "No gigs match these filters.") : when === "past" ? "No past gigs yet." : "No upcoming gigs. Tap + to add one.")}</div>` + foot;
  const next = up.filter(live).sort(asc)[0], last = past.filter(g => live(g) && g.status !== "inquiry").sort((a, b) => asc(b, a))[0];
  const call = g => next && g.id === next.id ? ` data-next data-call="Up next · ${esc(relDays(g.date))}" class="card tl-i call-next"`
    : last && g.id === last.id ? ` data-last data-call="Last played" class="card tl-i call-last"` : ` class="card tl-i"`;
  const picking = SEL.for === "gigs";
  const item = g => `<div data-id="${g.id}" data-d="${g.date}"${call(g)}>${gigRow(g, { sel: picking, owed: f.owed })}</div>`;
  // In date order, a thin colored line marks where each month starts.
  const run = gs => { let o = "", pm = ""; gs.forEach(g => { const m = g.date.slice(0, 7); if (pm && m !== pm) { const d = pd(g.date); o += `<div class="mline" style="--mc:${MTXT[d.getMonth()]}">${MON[d.getMonth()]} ${d.getFullYear()}</div>`; } pm = m; o += item(g); }); return o; };
  let out = "";
  if (ui.gigSort === "date") {
    const u = show.filter(g => g.date >= t), p = show.filter(g => g.date < t);
    out = run(u) + (u.length && p.length ? `<div class="nowline" role="separator" id="pastline">Past gigs</div>` : "") + run(p);
  } else if (ui.gigSort === "pay") out = show.map(item).join("");
  else { let pt = ""; show.forEach(g => { const tr = gigTier(takeHome(g)); if (tr !== pt) out += `<div class="nowline"><span class="c-${tr}">${TNAME[tr]} · ${order.filter(x => gigTier(takeHome(x)) === tr).length}</span></div>`; pt = tr; out += item(g); }); }
  h += `<div class="glist" id="glist"><div class="tl">${out}</div></div>`;
  // Batch changes live here: filter to a client (or band, venue, Unpaid…), tap Select, pick gigs, act on all of them.
  if (picking) h += selBar("selfix");
  return h + foot + (picking ? `<div style="height:130px"></div>` : "");
};
// Coming up ⇄ past: a filter, not a longer page. Back to the top, first 15.
function gigsWhen(w) { ui.gigWhen = w; ui.gigN = STEP; ui.center = true; if (SEL.for) { SEL.for = ""; SEL.ids = new Set(); } render(); }
function gFlip() { ui.gigRev = !ui.gigRev; ui.sortChip = true; ui.gigN = STEP; render(); }
function gSortOff() { ui.gigSort = "date"; ui.gigRev = false; ui.sortChip = false; ui.gigN = STEP; render(); }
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
  // The gig on that day, or the closest one to it, on its side of today (a day in the past = the Past gigs filter).
  const t = today(), side = ds < t ? "past" : "up", every = VG(), mine = every.filter(g => (g.date < t) === (side === "past")), pool = mine.length ? mine : every;
  gigsReset(); if (!pool.length) return render();
  const g = pool.reduce((a, x) => Math.abs(diff(x.date, ds)) < Math.abs(diff(a.date, ds)) ? x : a);
  ui.gigWhen = g.date < t ? "past" : "up"; ui.focus = g.id; render();
  if (g.date !== ds) toast(`Nothing on ${fshort(ds)}: here's the closest, ${fshort(g.date)}`);
}
// After a redraw of the Gigs tab: back from a gig, the page sits on that gig's card; a fresh visit starts at the top.
function fitGigs() {
  const box = $("#glist"); if (!box) return;
  const fx = ui.focus && box.querySelector(`[data-id="${ui.focus}"]`); ui.focus = null;
  if (fx) fx.scrollIntoView({ block: "center" }); else if (ui.center) scrollTo(0, 0);
  ui.center = false;
}
// A sort button in the sheet: the list behind re-sorts right away; the sheet itself isn't redrawn (your filter picks stay).
function gSort(b) {
  const k = b.dataset.k; if (ui.gigSort === k) ui.gigRev = !ui.gigRev; else { ui.gigSort = k; ui.gigRev = false; } ui.sortChip = true; ui.gigN = STEP;
  [...b.parentNode.children].forEach(x => { const on = x === b; x.classList.toggle("on", on); x.textContent = x.dataset.l + (on ? (ui.gigRev ? " ↑" : " ↓") : ""); });
  render();
}
function filterForm() {
  const f = ui.gf;
  // Sort lives here too: tap the one that's on to flip it (soonest ⇄ furthest, highest ⇄ lowest).
  const so = (k, l) => `<button data-k="${k}" data-l="${l}" class="${ui.gigSort === k ? "on" : ""}" onclick="gSort(this)">${l}${ui.gigSort === k ? (ui.gigRev ? " ↑" : " ↓") : ""}</button>`;
  openSheet(shead("Sort & filter") +
    `<label class="f"><span>Which gigs</span></label><div class="seg" id="f_when">${[["up", "Coming up"], ["past", "Past"], ["all", "Both"]].map(([k, l]) => `<button data-k="${k}" class="${ui.gigWhen === k ? "on" : ""}" onclick="[...this.parentNode.children].forEach(b=>b.classList.toggle('on',b===this))">${l}</button>`).join("")}</div>` +
    `<label class="f"><span>Sort by</span></label><div class="seg">${so("date", "Date")}${so("pay", "Pay")}${tiersOn() ? so("tier", "Tier") : ""}</div>` +
    field("Client", select("f_client", [["", "Any client"], ...D.clients.filter(c => D.gigs.some(g => g.clientId === c.id)).sort((a, b) => a.name.localeCompare(b.name)).map(c => [c.id, c.name])], f.client)) +
    field("Venue", select("f_venue", [["", "Any venue"], ...D.venues.filter(v => D.gigs.some(g => g.venueId === v.id)).sort((a, b) => a.name.localeCompare(b.name)).map(v => [v.id, v.name])], f.venue)) +
    field("Band or solo", select("f_act", [["", "Anyone"], ...(D.gigs.some(g => g.act === "solo") ? [["solo", "Solo"]] : []), ...D.bands.filter(b => D.gigs.some(g => g.act === b.id)).map(b => [b.id, b.name])], f.act)) +
    `<div class="f2">${field("Your take-home from $", input("f_min", f.min, 'type="number" inputmode="numeric" placeholder="0"'))}${field("Pay up to $", input("f_max", f.max, 'type="number" inputmode="numeric" placeholder="any"'))}</div>` +
    `<label class="check" style="padding:14px 0 0"><input type="checkbox" id="f_owed" ${f.owed ? "checked" : ""}><div class="grow"><div class="t1">Unpaid only</div><div class="t2">Played or invoiced, money still to come</div></div></label>` +
    `<button class="btn sbtn" onclick="filterSave()">Show gigs</button>
     <button class="btn2" style="width:100%;margin-top:10px" onclick="clearFilter('all');closeSheet()">Clear filters</button>`);
}
function filterSave() {
  const owedOnly = $("#f_owed").checked;
  ui.gf = { client: val("f_client"), venue: val("f_venue"), act: val("f_act"), min: val("f_min"), max: val("f_max"), link: ui.gf.link, sub: ui.gf.sub, ref: ui.gf.ref, owed: owedOnly };
  ui.gigWhen = owedOnly ? "all" : $("#f_when .on").dataset.k; ui.gigN = STEP; ui.center = true; closeSheet(); render();
}
// Open the Gigs tab filtered to one band, client or venue: one list, never a second copy of it.
const gigsReset = () => { ui.gf = { client: "", venue: "", act: "", min: "", max: "" }; ui.gigSort = "date"; ui.gigWhen = "up"; ui.gigRev = false; ui.sortChip = false; ui.gigN = STEP; };
// Opens Gigs filtered. Coming from a page (a gig included), the ↩ pill goes back to it, and from a gig the reel opens on that gig.
// when: "up", "past" or "all" (both, coming up first).
function seeGigs(k, id, when = "all") {
  const top = nav.stack[nav.stack.length - 1], back = nav.tab !== "gigs" || !!top; if (back) markOrigin(); const o = ui.origin;
  closeSheet(); tab("gigs");            // the usual view first, then this one filter on top of it
  ui.gf[k] = id; ui.center = true; ui.gigWhen = when; if (top && top.view === "gig") ui.focus = top.id; if (back) ui.origin = o;
  render();
}
// Everything unpaid, already ticked: untick what you're still waiting on, then "Mark paid" at the bottom does the rest.
// act = one band (or "solo"), from the Money tab. Shows all of them (no 15 at a time): nothing's ticked out of sight.
function seeUnpaid(act = "") {
  const back = nav.tab !== "gigs" || nav.stack.length; if (back) markOrigin(); const o = ui.origin;
  closeSheet(); tab("gigs"); if (back) ui.origin = o;
  ui.gf.owed = true; if (act && act !== "all") ui.gf.act = act; ui.gigWhen = "all"; ui.gigN = 1e6; ui.center = true;
  SEL.for = "gigs"; SEL.ids = new Set(VG().filter(g => gigMatch(g)).map(g => g.id)); render();
}
function clearFilter(k) { if (k === "link") ui.gf.sub = ""; if (k === "all") ui.gf = { client: "", venue: "", act: "", min: "", max: "" }; else if (k === "pay") { ui.gf.min = ""; ui.gf.max = ""; } else ui.gf[k] = ""; if (k === "owed" || k === "all") { ui.gigWhen = "up"; SEL.for = ""; SEL.ids = new Set(); } ui.gigN = STEP; render(); }
// Select several gigs, then act on them all at once.
const SEL = { for: "", ids: new Set() };
function selStart(k) { SEL.for = k; SEL.ids = new Set(); render(); }
function selEnd() { SEL.for = ""; SEL.ids = new Set(); render(); }
function selTog(id, on) { on ? SEL.ids.add(id) : SEL.ids.delete(id); selCount(); }
const selBal = g => g && g.status !== "cancelled" ? Math.max(0, (+g.pay || 0) - paidTotal(g)) : 0;   // what "Mark paid" would record
function selCount() {
  const n = SEL.ids.size, sum = [...SEL.ids].reduce((a, id) => a + selBal(gig(id)), 0); document.querySelectorAll(".selbar .btns button,.selbar .paidb").forEach(b => b.disabled = !n);
  const e = $("#selN"); if (e) e.textContent = n ? n + " selected" : "Pick gigs";
  const p = $("#selP"); if (p) p.innerHTML = `${ICON.check} Mark paid${n ? ` · <span class="num">${money(sum)}</span>` : ""}`;
}
function selAll(on) { document.querySelectorAll("input.gsel").forEach(i => { i.checked = on; selTog(i.value, on); }); }
function selBar(cls = "") {
  return `<div class="sbar selbar ${cls}"><div style="display:flex;justify-content:space-between;align-items:center;margin:0 4px 8px"><b id="selN" class="t2" style="color:var(--ink)">Pick gigs</b><span><button class="back" style="padding:0 8px" onclick="selAll(true)">All</button><button class="back" style="padding:0" onclick="selAll(false)">None</button></span></div>
   <button class="btn paidb" id="selP" disabled onclick="selPaid()">${ICON.check} Mark paid</button>
   <div class="btns" style="margin-top:8px"><button class="btn2 sm" disabled onclick="selInvoiced()">Invoiced</button><button class="btn2 sm" disabled onclick="selStatus()">Status…</button><button class="btn2 sm" disabled onclick="selLink()">Link</button></div></div>`;
}
async function selPaid() {
  const due = [...SEL.ids].map(gig).filter(g => selBal(g) > 0), sum = due.reduce((a, g) => a + selBal(g), 0);
  // Several at once: Picky says what's about to be written on them, and what's left alone.
  const all = SEL.ids.size, rest = all - due.length;
  if (due.length > 1 && !await manyAsk(`Mark ${due.length} gigs paid?`, `You're marking ${rest ? `${due.length} of the ${all}` : `all ${all}`} selected gigs paid: <b>${money(sum)}</b> in all, recorded with today's date.${rest ? ` ${rest} already paid or cancelled won't change.` : ""}`, { yes: `Mark ${due.length} paid` })) return;
  let n = 0; SEL.ids.forEach(id => { const g = gig(id), bal = Math.max(0, (+g.pay || 0) - paidTotal(g)); if (bal && g.status !== "cancelled") { g.payments = g.payments || []; g.payments.push({ amount: bal, method: "Other", date: today(), note: "Marked paid" }); g.status = "paid"; n++; } });
  SEL.for = ""; save(); toast(n ? `Marked ${n} gig${n === 1 ? "" : "s"} paid` : "Those were already paid");
}
async function selInvoiced() {
  const todo = [...SEL.ids].map(gig).filter(g => g && !(g.invoice && g.invoice.sentAt) && ["booked", "invoiced"].includes(g.status)), all = SEL.ids.size, rest = all - todo.length;
  if (todo.length > 1 && !await manyAsk(`Mark ${todo.length} gigs invoiced?`, `You're marking ${rest ? `${todo.length} of the ${all}` : `all ${all}`} selected gigs as invoiced, dated the day of the gig (today for one still to come).${rest ? ` ${rest} already invoiced, paid or not booked won't change.` : ""}`, { yes: `Mark ${todo.length} invoiced` })) return;
  let n = 0; SEL.ids.forEach(id => { const g = gig(id); if (!(g.invoice && g.invoice.sentAt) && ["booked", "invoiced"].includes(g.status)) { g.invoice = { ...(g.invoice || {}), sentAt: g.date < today() ? g.date : today(), terms: termsOf(g), manual: true }; g.status = "invoiced"; n++; } });
  SEL.for = ""; save(); toast(n ? `Marked ${n} invoiced` : "Nothing to mark (already invoiced or paid)");
}
async function selLink() {
  const gs = [...SEL.ids].map(gig).filter(Boolean), have = [...new Set(gs.map(g => g.linkId).filter(Boolean))], free = gs.filter(g => !g.linkId);
  if (!free.length) return toast("Those are already linked");
  if (have.length > 1) return toast("Those belong to different links. Pick gigs from one, or unlinked ones");
  if (have.length) {
    const l = link(have[0]), n = free.length, kp = free.filter(g => keepsOwn(g, "pay")).length, ka = free.filter(g => keepsOwn(g, "act")).length;
    if (!await manyAsk(`Add ${plural(n, "gig")} to “${l.name}”?`, `You're adding ${n === 1 ? "the selected gig" : `all ${n} selected gigs`} to “${esc(l.name)}”. ${n === 1 ? "It takes" : "They take"} on its name, client, venue, hours, pay and who's playing.${kp ? ` Except: ${kp} already played or paid keep${kp === 1 ? "s its" : " their"} pay${ka ? `, and ${ka} already played keep${ka === 1 ? "s" : ""} who played` : ""}.` : ""}`, { yes: "Add" })) return;
    free.forEach(g => joinLink(g, l));
  }
  else { if (free.length < 2) return toast("Pick two or more gigs to link"); free.sort((a, b) => b.date.localeCompare(a.date)); makeLink(free, free[0].title); }
  SEL.for = ""; save(); toast(`Linked ${free.length} gig${free.length === 1 ? "" : "s"}`);
}
function selStatus() {
  pushSheet(shead("Set status", `<button class="back" onclick="closeTop()">Cancel</button>`) + `<div style="margin:0 0 12px">${manySay(`You're changing the status of ${SEL.ids.size === 1 ? "the selected gig" : `all ${SEL.ids.size} selected gigs`}. <b>Inquiry</b> and <b>Cancelled</b> change every one, paid ones too. <b>Booked</b> leaves invoiced and paid gigs as they are.`)}</div><div class="card">${[["inquiry", "Inquiry"], ["booked", "Booked"], ["cancelled", "Cancelled"]].map(([k, l]) => `<button class="row" onclick="selSetStatus('${k}')"><div class="grow t1">${l}</div>${ICON.chev}</button>`).join("")}</div>`);
}
function selSetStatus(st) { SEL.ids.forEach(id => { const g = gig(id); if (st === "booked" && ["invoiced", "paid"].includes(g.status)) return; g.status = st; }); const n = SEL.ids.size; SEL.for = ""; closeSheet(); save(); toast(`Set ${n} to ${st[0].toUpperCase() + st.slice(1)}`); }
