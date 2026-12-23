// Search everything: gigs, clients, venues, musicians, bands. Forgiving on purpose: capitals, accents and punctuation
// don't matter, part of a word is enough, words can come in any order, and one wrong letter in a longer word still finds it.
const sNorm = s => String(s || "").toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "").replace(/[^a-z0-9#$@.]+/g, " ").trim();
// One letter off (a typo, a missing or extra letter)?
function near(a, b) {
  if (Math.abs(a.length - b.length) > 1) return false;
  let i = 0, j = 0, miss = 0;
  while (i < a.length && j < b.length) {
    if (a[i] === b[j]) { i++; j++; continue; }
    if (++miss > 1) return false;
    if (a.length > b.length) i++; else if (b.length > a.length) j++; else { i++; j++; }
  }
  return miss + (a.length - i) + (b.length - j) <= 1;
}
// Every word typed must be found: as part of the text, or (4+ letters) one letter off from the start of a word in it.
function sMatch(hay, words) { const ws = hay.split(" "); return words.every(w => hay.includes(w) || (w.length >= 4 && ws.some(x => near(w, x.slice(0, w.length)) || near(w, x.slice(0, w.length + 1))))); }
function searchAll(q) {
  const words = sNorm(q).split(" ").filter(Boolean); if (!words.length) return null;
  const t = today(), hit = s => sMatch(sNorm(s), words), kon = c => (c.contacts || []).map(k => [k.name, k.role, ...(k.phones || [k.phone]), ...(k.emails || [k.email])].join(" ")).join(" ");
  const gigs = VG().filter(g => { const c = client(g.clientId), d = pd(g.date), l = linkOf(g);
    return hit(["#" + (g.no || ""), g.title, c && c.name, venueLabel(g), actName(g), whoPlayed(g), g.notes, l && l.notes, MON[d.getMonth()], d.getFullYear(), fdate(g.date), g.date, "$" + (+g.pay || 0), g.status].join(" ")); })
    .sort((a, b) => (a.date >= t) !== (b.date >= t) ? (a.date >= t ? -1 : 1) : a.date >= t ? a.date.localeCompare(b.date) : b.date.localeCompare(a.date));
  const by = (a, b) => a.name.localeCompare(b.name);
  return { gigs,
    clients: D.clients.filter(c => hit([c.name, c.kind, leadName(c), c.notes, kon(c)].join(" "))).sort(by),
    venues: D.venues.filter(v => hit([v.name, v.address, v.city, (v.rooms || []).map(r => r.name).join(" "), v.notes, kon(v)].join(" "))).sort(by),
    musicians: D.musicians.filter(m => hit([m.name, (m.inst || []).join(" "), m.note, m.phone, m.email].join(" "))).sort(by),
    bands: D.bands.filter(b => hit([b.name, b.short, b.invoiceAs].join(" "))).sort(by) };
}
function searchSheet() {
  pushSheet(shead("Search") + `<label class="f srch"><input id="sq" type="search" enterkeyhint="search" autocomplete="off" autocorrect="off" autocapitalize="off" spellcheck="false" placeholder="Gigs, people, places…" aria-label="Search" oninput="searchDraw()"></label><div id="sr" style="margin-top:12px"></div>`);
  searchDraw(); setTimeout(() => $("#sq") && $("#sq").focus(), 320);
}
function searchDraw() {
  const box = $("#sr"); if (!box) return; const r = searchAll($("#sq").value);
  if (!r) { box.innerHTML = `<p class="hint" style="margin:0 4px">Finds gigs, clients, venues, musicians and bands, by name, note or number (#227). Part of a word is enough.</p>`; return; }
  const who = (view, x, sub, tier) => `<button class="row" onclick="openPeople('${view}','${x.id}')">${ring(x.name, tier)}<div class="grow" style="min-width:0"><div class="t1 ell">${view === "client" ? cname(x, false) : esc(x.name)}</div>${sub ? `<div class="t2 ell">${esc(sub)}</div>` : ""}</div>${ICON.chev}</button>`;
  const part = (title, rows, cap) => rows.length ? `<div class="kicker" style="margin:14px 6px 6px">${title} · ${rows.length}</div><div class="card">${rows.slice(0, cap).join("")}</div>${rows.length > cap ? `<p class="hint" style="margin:6px 4px 0">Showing ${cap} of ${rows.length}. Type more to narrow it down.</p>` : ""}` : "";
  const h = part("Gigs", r.gigs.map(g => gigRow(g)), STEP) +
    part("Clients", r.clients.map(c => who("client", c, c.kind, tierOf(c.id))), 10) + part("Venues", r.venues.map(v => who("venue", v, v.address, venueTier(v.id))), 10) +
    part("Musicians", r.musicians.map(m => who("musician", m, (m.inst || []).join(", "))), 10) + part("Bands", r.bands.map(b => who("band", b, "")), 10);
  box.innerHTML = h || `<div class="card">${empty("Nothing found. Try fewer letters.")}</div>`;
}
