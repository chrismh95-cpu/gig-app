// People tab: the Clients / Venues / Musicians / Bands lists.
VIEWS.people = () => {
  let h = night(`<div class="top"><h1>People</h1><div style="display:flex;gap:8px;align-items:center"><button class="plus alt" aria-label="Search" onclick="searchSheet()">${ICON.search}</button><button class="plus" aria-label="Add" onclick="${{ clients: "clientForm()", venues: "venueForm()", musicians: "musicianForm()", bands: "bandForm()" }[ui.people]}">${ICON.plus}</button></div></div>`);
  h += segBar("w-people", [["clients", "Clients"], ["venues", "Venues"], ["musicians", "Musicians"], ["bands", "Bands"]], ui.people, k => `ui.people='${k}';render()`);
  return h + `<div class="sclip" id="pw" data-sw="seg" data-seg="w-people" data-swc=".sin"><div class="sin">${PEOPLE[ui.people]()}</div></div>`;
};
const PEOPLE = {};
// A client's second line: kind · contacts · venues · gigs. Sorted by Gigs or Earned, that number leads.
function clientLine(c, s) {
  const n = (k, one, many) => k + " " + (k === 1 ? one : many);
  const bits = [c.kind, n(c.contacts.length, "contact", "contacts"), s.venues ? n(s.venues, "venue", "venues") : "", n(s.countAll, "gig", "gigs")].filter(Boolean);
  // Sorted by Gigs or Earned: that number leads, then contacts and venues (the kind drops off to make room).
  const rest = esc(bits.slice(1, -1).join(" · "));
  if (ui.clientSort === "gigs") return `<b style="color:var(--ink)">${n(s.countAll, "gig", "gigs")}</b>${rest ? " · " + rest : ""}`;
  if (ui.clientSort === "earned") return `<b style="color:var(--ink)">${money(Math.round(s.earned))}</b>${rest ? " · " + rest : ""}`;
  return esc(bits.join(" · "));
}
PEOPLE.clients = () => {
  const t = today();
  if (ui.clientSort === "tier" && !tiersOn() || ui.clientSort === "earned" && !rb_on("pay")) ui.clientSort = "az";
  let h = `<div class="chips"><span class="lbl">Sort</span>${[["az", "A–Z"], ["active", "Active"], ["gigs", "Gigs"], ...(rb_on("pay") ? [["earned", "Earned"]] : []), ...(tiersOn() ? [["tier", "Tier"]] : [])].map(([k, l]) => `<button class="chip ${ui.clientSort === k ? "on" : ""}" onclick="ui.clientSort='${k}';render()">${l}</button>`).join("")}</div>`;
  if (!D.clients.length) return h + `<div class="card" style="margin-top:16px">${empty("No clients yet. Tap + to add one.")}</div>`;
  const rows = D.clients.map(c => ({ c, s: stats(c.id) })), cap = capper("clients");   // 15 at a time
  const row = ({ c, s }) => {
    const when = s.next ? `<div class="t2" style="text-align:right">Next<br><b style="color:var(--ink)">${fshort(s.next)}</b></div>` : s.last ? `<div class="t2" style="text-align:right">Last<br><b style="color:var(--ink)">${fshort(s.last)}</b></div>` : "";
    return `<button class="row" onclick="go('client','${c.id}')">${ring(c.name, s.tier)}<div class="grow"><div class="t1 ell">${cname(c, false)}</div><div class="t2 ell">${clientLine(c, s)}</div></div>${when}</button>`;
  };
  if (ui.clientSort === "earned") {
    rows.sort((a, b) => b.s.earned - a.s.earned || a.c.name.localeCompare(b.c.name));
    h += `<div class="card" style="margin-top:16px">${cap.take(rows).map(row).join("")}</div><p class="hint" style="margin:8px 6px">Your take-home from each client, all time (gigs played, after paying others, plus tips).</p>`;
  } else if (ui.clientSort === "az") {
    rows.sort((a, b) => a.c.name.replace(/^The /, "").localeCompare(b.c.name.replace(/^The /, "")));
    if (rows.length <= 15) h += `<div class="card" style="margin-top:16px">${cap.take(rows).map(row).join("")}</div>`;
    else {
      const groups = {};
      cap.take(rows).forEach(r => { const L = r.c.name.replace(/^The /, "")[0].toUpperCase(); (groups[L] = groups[L] || []).push(r); });
      for (const [L, rs] of Object.entries(groups)) h += sec(L) + `<div class="card">${rs.map(row).join("")}</div>`;
    }
  } else if (ui.clientSort === "gigs") {
    rows.sort((a, b) => b.s.countAll - a.s.countAll || a.c.name.localeCompare(b.c.name));
    h += `<div class="card" style="margin-top:16px">${cap.take(rows).map(row).join("")}</div><p class="hint" style="margin:8px 6px">Most gigs first, all time.</p>`;
  } else if (ui.clientSort === "active") {
    const near = s => Math.min(s.next ? diff(s.next, t) : 1e9, s.last ? diff(t, s.last) : 1e9);
    rows.sort((a, b) => near(a.s) - near(b.s));
    h += `<div class="card" style="margin-top:16px">${cap.take(rows).map(row).join("")}</div><p class="hint" style="margin:8px 6px">Whoever's last or next gig is closest to today comes first.</p>`;
  } else {
    for (const tr of ["diamond", "gold", "silver", "bronze", null]) {
      const every = rows.filter(r => r.s.tier === tr), rs = cap.take(every);
      if (!rs.length) continue;
      h += tr ? `<div class="sec"><span class="c-${tr}" style="font-weight:800;letter-spacing:.06em;text-transform:uppercase">${TNAME[tr]}</span><span>${every.length}</span></div>` + tgroup(tr, rs.map(row).join("")) : sec("No gigs in 12 months", every.length) + `<div class="card">${rs.map(row).join("")}</div>`;
    }
  }
  h += cap.more();
  // Gigs with no client have a home too (and a way back from "stop asking": open one and give it a client).
  const nc = VG().filter(g => !g.clientId && g.status !== "cancelled").length;
  if (nc) h += `<div class="card" style="margin-top:16px"><button class="row" onclick="seeGigs('client','__none')"><span class="ring r-none"><span>–</span></span><div class="grow"><div class="t1">No client / not applicable</div><div class="t2">${nc} gig${nc === 1 ? "" : "s"}</div></div>${ICON.chev}</button></div>`;
  return h;
};
PEOPLE.musicians = () => {
  let h = `<label class="f" style="margin-top:12px"><input id="musq" placeholder="Search name, instrument, notes" value="${esc(ui.musQ)}" oninput="ui.musQ=this.value;renderMusList()" aria-label="Search musicians"></label>`;
  h += `<div class="chips"><span class="lbl">Sort</span>${[["role", "By role"], ["az", "A–Z"]].map(([k, l]) => `<button class="chip ${ui.musSort === k ? "on" : ""}" onclick="ui.musSort='${k}';render()">${l}</button>`).join("")}</div>`;
  return h + `<div id="muslist">${musList()}</div>`;
};
function renderMusList() { const e = $("#muslist"); if (e) e.innerHTML = musList(); }
function musList() {
  const q = ui.musQ.toLowerCase();
  const ms = D.musicians.filter(m => !q || [m.name, m.note, ...(m.inst || [])].join(" ").toLowerCase().includes(q));
  const row = m => `<button class="row" onclick="go('musician','${m.id}')">${ring(m.name, m.me ? "ink" : null)}<div class="grow"><div class="t1 ell">${esc(m.name)}${m.me ? " (you)" : ""}</div><div class="t2 ell">${instList(m.inst)}${m.inst.length && m.note ? " · " : ""}${esc(m.note)}</div></div>${ICON.chev}</button>`;
  if (!ms.length) return `<div class="card" style="margin-top:16px">${empty("Nobody matches.")}</div>`;
  const cap = capper("mus");
  if (ui.musSort === "az") return `<div class="card" style="margin-top:16px">${cap.take(ms.slice().sort((a, b) => a.name.localeCompare(b.name))).map(row).join("")}</div>` + cap.more();
  let h = "", rs;
  const solo = ms.filter(m => m.roles.includes("solo"));
  if ((rs = cap.take(solo)).length) h += sec("Solo", "can play a whole gig alone") + `<div class="card">${rs.map(row).join("")}</div>`;
  const players = ms.filter(m => m.roles.includes("player"));
  if (players.length) {
    const byI = {};
    players.forEach(m => (m.inst.length ? m.inst : ["Other"]).forEach(i => (byI[i] = byI[i] || []).push(m)));
    const order = ["Vocals", "Guitar", "Bass", "Drums", "Keys", "Piano"];
    const keys = Object.keys(byI).sort((a, b) => ((order.indexOf(a) + 1) || 99) - ((order.indexOf(b) + 1) || 99) || a.localeCompare(b));
    const by = keys.map(i => [i, cap.take(byI[i])]).filter(x => x[1].length);
    if (by.length) h += sec("Players", players.length) + `<div class="card">${by.map(([i, rs]) => `<div style="display:flex;align-items:center;gap:6px;padding:12px 16px 2px;font-size:13px;font-weight:700;color:var(--mute)">${instIcon(i)}${esc(i)} <span style="font-weight:500">${byI[i].length}</span></div>${rs.map(row).join("")}`).join("")}</div>`;
  }
  const snd = ms.filter(m => m.roles.includes("sound"));
  if ((rs = cap.take(snd)).length) h += sec("Sound", snd.length) + `<div class="card">${rs.map(row).join("")}</div>`;
  const oth = ms.filter(m => m.roles.includes("other") || !m.roles.length);
  if ((rs = cap.take(oth)).length) h += sec("Other", oth.length) + `<div class="card">${rs.map(row).join("")}</div>`;
  return h + cap.more();
}
PEOPLE.venues = () => {
  if (!D.venues.length) return `<div class="card" style="margin-top:16px">${empty("No venues yet. Tap + to add one.")}</div>`;
  const cap = capper("venues"), vs = D.venues.slice().sort((a, b) => a.name.replace(/^The /, "").localeCompare(b.name.replace(/^The /, "")));
  return `<div class="card" style="margin-top:16px">${cap.take(vs).map(v => { const n = VG().filter(g => g.venueId === v.id && g.status !== "cancelled").length; return `<button class="row" onclick="go('venue','${v.id}')"><span class="ring r-${venueTier(v.id) || "none"}"><span>${ICON.pin}</span></span><div class="grow"><div class="t1 ell">${esc(v.name)}</div><div class="t2 ell">${esc([v.address || v.city, v.rooms.length ? v.rooms.length + " rooms" : "", n + " gig" + (n === 1 ? "" : "s")].filter(Boolean).join(" · "))}</div></div>${ICON.chev}</button>`; }).join("")}</div>` + cap.more();
};
PEOPLE.bands = () => {
  if (!D.bands.length) return `<div class="card" style="margin-top:16px">${empty("No bands yet. Tap + to add one (a duo counts).")}</div>`;
  const y = today().slice(0, 4);
  return `<div style="margin-top:16px;display:flex;flex-direction:column;gap:12px">${D.bands.map(b => {
    const gs = D.gigs.filter(g => g.act === b.id && counts(g) && g.date.slice(0, 4) === y);
    return `<button class="card pad" style="text-align:left;width:100%" onclick="go('band','${b.id}')"><div style="display:flex;align-items:center;gap:10px"><div class="grow"><div style="font-family:var(--hf);font-size:22px;font-weight:800">${esc(b.name)}</div><div class="t2">${gs.length} gigs this year · ${money(gs.reduce((a, g) => a + +g.pay, 0))}</div></div>${ICON.chev}</div>
    <div style="margin-top:6px">${b.lineups.map(l => `<span class="tag">${esc(l.name)} · ${l.members.length}</span>`).join("")}</div></button>`;
  }).join("")}</div>`;
};
