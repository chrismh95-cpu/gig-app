// Money: did this month beat last, then who owes you with a nudge each, then today's page.
const ra_income0 = incomeView, ra_people0 = VIEWS.people;
function ra_beat(gs) {
  const m = ra_month(today().slice(0, 7), gs); if (!m.n && !m.last) return "";
  const v = ra_versus(m), mx = Math.max(1, m.so + m.come, m.last), bar = (l, a, b, c) => `<div class="ra-br"><span>${l}</span><div><i style="width:${Math.round(a / mx * 100)}%"></i>${b ? `<i class="to" style="width:${Math.round(b / mx * 100)}%"></i>` : ""}</div><b class="num">${money(a)}${b ? `<small>+${money(b)} to come</small>` : ""}</b></div>`;
  return `<div class="card pad ra-beat"><h2>${v || `${m.name} so far: ${money(m.so)}`}</h2>${bar(m.name, m.so, m.come)}${m.last ? bar(m.was, m.last) : ""}<p class="hint">Your take-home from gigs played.</p></div>`;
}
function ra_owed(gs) {
  const l = gs.filter(g => owed(g) > 0 && ra_played(g)).sort((a, b) => a.date.localeCompare(b.date)), sum = l.reduce((a, g) => a + owed(g), 0);
  const row = g => { const c = client(g.clientId); return `<div class="row"><button class="row-in" onclick="openGig('${g.id}')"><span class="grow"><span class="t1 ell">${esc(c ? c.name : g.title)}</span><span class="t2 ell">${money(owed(g))}, ${g.nudged ? "nudged " + fshort(g.nudged) : fshort(g.date)}</span></span></button><button type="button" class="btn2 sm" onclick="ra_nudge('${g.id}')">Nudge</button></div>`; };
  return `<div id="owes">${sec("Who owes you", l.length ? money(sum) : "", "money")}</div><div class="card">${capList("owe", l.map(row), empty("Nobody. Nice."), { n: 5 })}</div>${l.length > 1 ? `<button class="btn2 gomore" onclick="seeUnpaid('${ui.moneyAct}')">Mark several paid</button>` : ""}`;
}
function ra_income() {
  let h = ra_income0(); const gs = VG().filter(inAct), at = re => h.search(re), tiles = at(/<div class="tiles"/), owes = at(/<div id="owes">/), rec = at(/<div class="sec"[^>]*>Recent payments/), nd = at(/<div class="sec"[^>]*>Needs you/), yr = at(/<div id="m_year">/);
  if ([tiles, owes, rec, yr].some(i => i < 0)) return h;
  const end = nd > 0 ? nd : owes, simple = ra_simple();
  let mid = simple ? h.slice(yr, end) : h.slice(tiles, end), top = h.slice(0, tiles);
  if (!shows("invoices")) mid = mid.replace(/<div class="card" style="margin-top:12px"><button[^>]*id="m_inv"[\s\S]*?<\/button><\/div>/, "");
  if (!shows("expenses")) top = top.replace(/<div class="segbar[^>]*id="w-side"[\s\S]*?<\/div>/, "");
  return top + ra_beat(gs) + ra_owed(gs) + `<div style="height:16px"></div>` + mid + h.slice(rec);
}
function ra_money() {
  if (!shows("expenses")) ui.moneySide = "in"; if (ui.moneySide === "exp") return expensesView();
  const h = incomeView(), top = !D.gigs.length && h.match(/^<header[\s\S]*?<\/header>/);   // no gigs, no row of zeros
  return top ? top[0] + (shows("expenses") ? moneySide() : "") + firstGig() : h; }
piece("a", "money", { label: "Beat last month?", note: "This month against last, then who owes you with a nudge each. The rest is today's page.", views: { money: ra_money }, fns: { incomeView: ra_income, textReminder: id => ra_nudge(id) } });
// People: the ones you haven't played for in a while, on top, with a hello ready to send.
function ra_quiet() {
  const t = today(); return D.clients.map(c => ({ c, s: stats(c.id) })).filter(({ c, s }) => s.last && !s.next && diff(t, s.last) > 45 && !(c.reached && diff(t, c.reached) < 30)).sort((a, b) => b.s.earned - a.s.earned);
}
function ra_people() {
  const h = ra_people0(), l = ui.people === "clients" && shows("marketing") ? ra_quiet() : []; if (!l.length) return h;
  const box = `<div class="ra-while">${sec("Been a while", l.length > 3 ? `<button class="back seeall" onclick="ui.raQuiet=!ui.raQuiet;render()">${ui.raQuiet ? "Show less" : "Show all " + l.length}</button>` : "", "people")}<div class="card">${l.slice(0, ui.raQuiet ? 15 : 3).map(({ c, s }) => `<div class="row"><button class="row-in" onclick="go('client','${c.id}')">${ring(c.name, s.tier)}<span class="grow"><span class="t1 ell">${esc(c.name)}</span><span class="t2 ell">Last gig ${fshort(s.last)}${s.last.slice(0, 4) !== today().slice(0, 4) ? ", " + s.last.slice(0, 4) : ""}</span></span></button><button type="button" class="btn2 sm" onclick="ra_hello('${c.id}')">Say hi</button></div>`).join("")}</div></div>`;
  return h.replace('<div class="sclip" id="pw"', () => box + '<div class="sclip" id="pw"');
}
const ra_client0 = VIEWS.client;
// Without invoices, a client's page has no invoice rows and no Invoicing tags.
const ra_client = id => shows("invoices") ? ra_client0(id) : ra_client0(id).replace(/<label class="check"(?:(?!<\/label>)[\s\S])*setAutoInv[\s\S]*?<\/label>/, "").replace(/<button class="dl"[^>]*'terms'\)">[\s\S]*?<\/button>/, "").replace(/<span class="tag ap">\$ Invoicing<\/span>/g, "");
piece("a", "people", { label: "Been a while", note: "Clients who've gone quiet sit on top of People with a hello ready.", views: { people: ra_people, client: ra_client } });
