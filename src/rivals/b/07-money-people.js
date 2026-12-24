// Money: is this month better than last, who owes you, then the rest. People: only the lists you keep.
// o (for a version built on this page): first(gs, act) = the month card, owe = the row for someone who owes you, oweN = how many
// before "Show all", owedFirst = who owes you above the month card, year = the chart's heading.
function rb_money(o) {
  o = o && typeof o === "object" ? o : {};
  const pay = rb_on("pay"), exp = rb_on("expenses");
  if (!pay && !exp) return night(`<div class="top">${topTitle("Money")}</div>`) + rb_offCard("pay");
  if (!pay || exp && ui.moneySide === "exp") return rb_dom(expensesView(), f => { if (!pay) { f.querySelectorAll(".segbar").forEach(e => e.remove()); } rb_dotSec(f, "Where it goes", "expenses", "", "Expenses"); });
  const t = today(), y = t.slice(0, 4), acts = rb_on("bands") ? [...(D.gigs.some(g => g.act === "solo") ? [["solo", "Solo"]] : []), ...D.bands.filter(b => D.gigs.some(g => g.act === b.id)).map((b, i, all) => [b.id, all.length > 1 ? bandShort(b) : b.name])] : [], sw = acts.length > 1;
  if (!sw || !acts.some(a => a[0] === ui.moneyAct)) ui.moneyAct = "all";
  const act = ui.moneyAct, gs = VG().filter(inAct), pays = paysIn(gs).sort((a, b) => b.date.localeCompare(a.date)), yr = pays.filter(p => p.date.slice(0, 4) === y), owing = rb_owing(gs), owedSum = owing.reduce((a, g) => a + owed(g), 0), ahead = gs.filter(g => g.date >= t && g.status === "booked").reduce((a, g) => a + Math.max(0, (+g.pay || 0) - paidTotal(g)), 0);
  let h = night(`<div class="top">${topTitle("Money")}</div>`) + (exp ? moneySide() : "") + (sw ? segBar("w-money", [["all", "Everything"], ...acts], act, k => `ui.moneyAct='${k}';render()`) : "");
  if (sw) h += `<div class="sclip" id="mw" data-sw="seg" data-seg="w-money" data-swc=".sin"><div class="sin">`;
  const first = `<div class="rb-first${o.owedFirst ? " rb-second" : ""}">${o.first ? o.first(gs, act) : rb_vs(gs)}</div>`;
  if (!o.owedFirst) h += first;
  if (owing.length) h += `<div id="owes">${rb_head("Who owes you", `<b class="num">${money(owedSum)}</b>` + (o.oweHead ? o.oweHead(owing) : ""), "", "pay", "")}</div><div class="card">${capList("rbowe", owing.map(o.owe || rb_oweRow), "", { n: o.oweN || 3 })}</div>${owing.length > 2 ? `<button class="lnk rb-mid" onclick="seeUnpaid('${act}')">Mark a few paid at once ›</button>` : ""}`;
  else if (pays.length) h += `<div class="card pad rb-quietline" id="owes">${ICON.check}<span class="grow">Nobody owes you anything.</span></div>`;
  if (o.owedFirst) h += first;
  const band = rb_on("splits") && gs.some(g => g.act !== "solo" && +g.pay && Math.round(takeHome(g)) !== Math.round(+g.pay));   /* the bars are your take-home; these two are the whole gig pay, so they say so */
  const tiles = pays.length || ahead ? `<div class="tiles" id="m_tiles" style="margin-top:16px"><div class="tile gl-green"><div class="k">Came in, ${y}</div><div class="v num">${money(yr.reduce((a, p) => a + +p.amount, 0))}</div><div class="s">${plural(yr.length, "payment")}${band ? " · gig pay" : ""}</div></div><div class="tile gl-gray"><div class="k">Booked ahead</div><div class="v num">${money(ahead)}</div><div class="s">${band ? "Gig pay · not in yet" : "Not in yet"}</div></div></div>` : "";
  if (!o.tilesLow) h += tiles;
  if (rb_on("invoices")) {
    const MN = moneyNeeds(gs), wait = gs.filter(g => g.status === "invoiced" && owed(g) > 0).length, send = MN.filter(x => x.key.startsWith("inv:")); rb_fillNeeds(MN);
    h += rb_head("Invoices", "", "", "invoices", "") + `<div class="card">${kindRow("All invoices", [send.length ? send.length + " to send" : "", wait ? wait + " waiting to be paid" : ""].filter(Boolean).join(", ") || "Nothing waiting", "", "go('invoices')", "m_inv")}${o.noSend ? "" : capList("rbinv", send.map(x => rb_needRow(x, false)), "", { n: 3 })}</div>`;
  }
  if (pays.length && !o.noYear && !rb_hid("money:year")) {
    const months = [], d0 = pd(t); d0.setDate(1); for (let i = 11; i >= 0; i--) { const d = new Date(d0); d.setMonth(d.getMonth() - i); months.push(iso(d).slice(0, 7)); }
    const per = months.map(m => pays.filter(p => p.date.slice(0, 7) === m).reduce((a, p) => a + +p.amount, 0)), mx = Math.max(1, ...per), pick = months.includes(ui.moneyMonth) ? ui.moneyMonth : "";
    h += `<div id="m_year">${rb_head(o.year || "Last 12 months", "", "", "", "money:year")}</div><div class="card pad"><div class="bars${pick ? " has" : ""}">${months.map((m, i) => `<button class="${m === t.slice(0, 7) ? "now" : ""}${m === pick ? " on" : ""}" aria-pressed="${m === pick}" onclick="monthTap('${m}')" aria-label="${MON[+m.slice(5) - 1]} ${m.slice(0, 4)}, ${money(per[i])}"><i style="height:${Math.round(per[i] / mx * 100)}%"></i><span>${MON[+m.slice(5) - 1][0]}</span></button>`).join("")}</div>${pick ? monthPeek(pick, gs, per[months.indexOf(pick)]) : ""}</div>`;
  }
  const blank = VG().filter(g => counts(g) && g.date < t && !+g.pay && !(g.skip && g.skip.pay)).length;
  if (blank) h += `<div class="card pad rb-quietline"><span class="grow">${plural(blank, "played gig")} with no pay written down.</span><button class="btn2 sm" onclick="${rb_freshGigs().length ? "batchFill()" : "needSheet('pay')"}">Fill in</button></div>`;
  if (o.tilesLow) h += tiles;
  if (pays.length) h += sec("Recent payments", "", "", "m_pays") + `<div class="card">${capList("pays", pays.slice(0, 50).map(payRow))}</div><div class="btns" style="margin-top:16px"><button class="btn2" id="m_tax" onclick="exportAsk()">${ICON.doc} Payments for taxes (CSV)</button></div>`;
  else if (!D.gigs.length) h += firstGig();
  else if (!owing.length && !blank) h += `<div class="card pad" style="margin-top:12px"><p style="margin:0">Mark a gig paid and it shows up here.</p></div>`;
  return h + (sw ? "</div></div>" : "");
}
const rb_month = m => rb_dom(rb_V.month(m), f => { if (!rb_on("expenses")) { rb_cut(f, "Expenses"); rb_cut(f, "Spent"); const t = [...f.querySelectorAll(".tile")].find(e => /^Spent/.test(e.textContent.trim())); if (t) t.remove(); } });
// ---- People ----
const rb_lists = () => [["clients", "Clients", "clients"], ["venues", "Venues", "venues"], ["musicians", "Musicians", "bands"], ["bands", "Bands", "bands"]].filter(x => rb_on(x[2]));
function rb_people() {
  const L = rb_lists(); if (!L.length) return night(`<div class="top">${topTitle("People")}</div>`) + rb_offCard("clients");
  if (!L.some(x => x[0] === ui.people)) ui.people = L[0][0];
  const cur = L.find(x => x[0] === ui.people), q = ui.people === "clients" && rb_on("marketing") && !rb_hid("home:quiet") ? rb_quiet() : [];
  let h = night(`<div class="top">${topTitle(L.length > 1 ? "People" : cur[1])}<div style="display:flex;gap:8px;align-items:center">${rb_dots(cur[2], "", cur[1], "rb-onnight")}<button class="plus alt" aria-label="Search" onclick="searchSheet()">${ICON.search}</button><button class="plus" aria-label="Add" onclick="${{ clients: "clientForm()", venues: "venueForm()", musicians: "musicianForm()", bands: "bandForm()" }[ui.people]}">${ICON.plus}</button></div></div>`);
  if (L.length > 1) h += segBar("w-people", L.map(x => x.slice(0, 2)), ui.people, k => `ui.people='${k}';render()`);
  let body = PEOPLE[ui.people](); if ((body.match(/class="row[ "]/g) || []).length < 6) body = body.replace(/<div class="chips"><span class="lbl">Sort<\/span>[\s\S]*?<\/div>/, "");   /* a handful of names needs no sorting */
  const quiet = q.length ? rb_head("Been a while", "", "", "marketing", "home:quiet") + `<div class="card">${capList("rbquiet", q.map(rb_quietRow), "", { n: 3 })}</div>` + sec(cur[1], "") : "";
  return h + (L.length > 1 ? `<div class="sclip" id="pw" data-sw="seg" data-seg="w-people" data-swc=".sin"><div class="sin">${quiet}${body}</div></div>` : quiet + body);
}
// A client's second line leaves out what you don't track.
function rb_clientLine(c, s) { const n = plural(s.countAll, "gig"), e = ui.clientSort === "earned" && rb_on("pay") ? `<b style="color:var(--ink)">${money(Math.round(s.earned))}</b>` : ""; return [e, esc(c.kind || ""), rb_on("contacts") && !reachable(c) ? "no number yet" : "", rb_on("venues") && s.venues > 1 ? plural(s.venues, "venue") : "", ui.clientSort === "gigs" ? `<b style="color:var(--ink)">${n}</b>` : n].filter(Boolean).join(" · "); }
function rb_client(id) {
  const c = client(id); if (!c) return rb_V.client(id);
  return rb_dom(rb_V.client(id), f => {
    const cut = (n, k, dots) => rb_on(k) ? rb_dotSec(f, n, dots || k, "", n) : rb_cut(f, n), hero = f.querySelector(".metal-card");
    if (!rb_on("invoices")) hero.querySelectorAll(`[onchange^="setAutoInv"],[onclick*="'terms'"]`).forEach(e => (e.closest("label") || e).remove());
    if (!rb_on("pay")) { const s = hero.querySelector("[onclick*=c30]"); if (s) s.parentNode.remove(); }
    cut("Contacts", "contacts"); if (!rb_on("contacts") || !rb_on("invoices")) { const m = f.querySelector("#c_mail"); if (m) m.remove(); }
    cut("Venues", "venues"); cut("Referrals", "marketing"); cut("Marketing & follow-up", "marketing"); cut("Fun stats", "stats");
    if (!rb_on("stats") || !rb_on("pay")) rb_cut(f, "Your take-home by month");
    if (rb_on("marketing")) { const s = stats(id); if (s.last && !s.next) { const b = hero.querySelector(".cbtns"); if (b) { b.querySelector(".btn").className = "btn2"; b.insertAdjacentHTML("beforebegin", `<div class="btns" style="margin-top:12px"><button class="btn" onclick="rb_hi('${id}')">${ICON.msg} Say hi</button></div><p class="t2 rb-c">Last gig ${rb_ago(s.last)}${c.reached ? `, in touch ${c.reached === today() ? "today" : fshort(c.reached)}` : ""}</p>`); } } }
  });
}
const rb_venue = id => !venue(id) ? rb_V.venue(id) : rb_dom(rb_V.venue(id), f => { if (!rb_on("clients")) rb_cut(f, "Clients who book here"); if (!rb_on("contacts")) rb_cut(f, "Contacts"); });
const rb_band = id => !band(id) ? rb_V.band(id) : rb_dom(rb_V.band(id), f => { if (!rb_on("splits")) rb_cut(f, "Pay split"); else rb_dotSec(f, "Pay split", "splits", "", "Pay split"); });
