// Money tab and the tax export.
// Money's own to-do list: invoices to send and payments that are late. Home only mentions the pressing ones.
// pri 2 = Soon (a gig in the last 45 days not invoiced, a payment 30+ days late), 1 = When you have time.
function moneyNeeds(gs) {
  const t = today(), N = [], add = (pri, urg, html, key, title) => { if (!D.dismissed[key]) N.push({ pri, urg, ease: 1, html, key, title }); };
  gs.filter(g => g.status === "booked" && g.date < t && owed(g) > 0 && !g.later && !g.needsInfo).forEach(g => {
    const c = client(g.clientId), ago = diff(t, g.date), fresh = ago <= 45;
    add(fresh ? 2 : 1, fresh ? ago : -ago, `<div class="row">${ring(c ? c.name : "?", tierOf(g.clientId))}<div class="grow"><div class="t1">Invoice ${gno(g)}${esc(g.title)}</div><div class="t2">${esc(c ? c.name + " · " : "")}${fshort(g.date)} · ${money(owed(g))}</div></div><button class="btn sm" onclick="quickInvoice('${g.id}')">Invoice</button></div>`, "inv:" + g.id, "Invoice " + (g.no ? "#" + g.no + " " : "") + g.title);
  });
  gs.filter(isLate).forEach(g => {
    const c = client(g.clientId), late = diff(t, dueDate(g));
    add(late >= 30 ? 2 : 1, late, `<div class="row">${ring(c ? c.name : "?", tierOf(g.clientId))}<div class="grow"><div class="t1">${esc(c ? c.name : g.title)} hasn't paid</div><div class="t2">${gno(g)}${money(owed(g))} · ${late} day${late === 1 ? "" : "s"} late</div></div><button class="btn2 sm" onclick="textReminder('${g.id}')">Text</button></div>`, "late:" + g.id, (c ? c.name : g.title) + " hasn't paid");
  });
  return N.sort((a, b) => b.pri - a.pri || b.urg - a.urg);
}
// Money has two sides, Income and Expenses (screens/money/expenses.js). The switch is at the very top.
const moneySide = () => segBar("w-side", [["in", "Income"], ["exp", "Expenses"]], ui.moneySide, k => `ui.moneySide='${k}';scrollTo(0,0);render()`);
VIEWS.money = () => ui.moneySide === "exp" ? expensesView() : incomeView();
const paysIn = gs => gs.flatMap(g => (g.payments || []).map(p => ({ ...p, g })));
const payRow = p => { const c = client(p.g.clientId); return `<button class="row" onclick="openGig('${p.g.id}')"><div class="grow"><div class="t1 ell">${c ? cname(c) : esc(p.g.title)}</div><div class="t2">${esc(p.method)} · ${fshort(p.date)}${p.note ? " · " + esc(p.note) : ""}</div></div><b class="num">${money(p.amount)}</b></button>`; };
const inAct = g => ui.moneyAct === "all" || g.act === ui.moneyAct;
function incomeView() {
  const t = today(), y = t.slice(0, 4), act = ui.moneyAct;
  const gs = VG().filter(inAct);
  const pays = paysIn(gs);
  const yr = pays.filter(p => p.date.slice(0, 4) === y), earnedY = yr.reduce((a, p) => a + +p.amount, 0);
  const owing = gs.filter(g => owed(g) > 0).sort((a, b) => a.date.localeCompare(b.date)), owedSum = owing.reduce((a, g) => a + owed(g), 0);
  const ahead = gs.filter(g => g.date >= t && g.status === "booked").reduce((a, g) => a + (g.pay - paidTotal(g)), 0);
  let h = night(`<div class="top"><h1>Money</h1></div>`) + moneySide();
  // Everything · Solo · your bands, biggest first (by gigs this year).
  const yb = b => D.gigs.filter(g => g.act === b.id && counts(g) && g.date.slice(0, 4) === y).length;
  h += segBar("w-money", [["all", "Everything"], ...(D.gigs.some(g => g.act === "solo") ? [["solo", "Solo"]] : []), ...D.bands.filter(b => D.gigs.some(g => g.act === b.id)).sort((a, b) => yb(b) - yb(a)).map((b, i, all) => [b.id, all.length > 1 ? bandShort(b) : b.name])], act, k => `ui.moneyAct='${k}';render()`);
  h += `<div class="sclip" id="mw" data-sw="seg" data-seg="w-money" data-swc=".sin"><div class="sin">`;
  h += `<div class="tiles" style="margin-top:16px"><div class="tile gl-green"><div class="k">Earned in ${y}</div><div class="v num">${money(earnedY)}</div><div class="s">${yr.length} payments</div></div><div class="tile ${owedSum ? "gl-red" : "gl-gray"}"><div class="k">Owed to you</div><div class="v num">${money(owedSum)}</div><div class="s">${owedSum ? owing.length + " gig" + (owing.length === 1 ? "" : "s") : "All paid up"}</div></div></div>`;
  h += `<div style="display:flex;gap:8px;margin-top:12px"><div class="stat" style="background:#fff;box-shadow:var(--sh)"><div class="k">Booked ahead</div><div class="v num">${money(ahead)}</div></div><div class="stat" style="background:#fff;box-shadow:var(--sh)"><div class="k">Your take-home, ${y}</div><div class="v num">${money(Math.round(gs.filter(g => counts(g) && g.date <= t && g.date.slice(0, 4) === y).reduce((a, g) => a + takeHome(g), 0)))}</div><div class="s">played gigs, after paying others</div></div></div>`;
  // last 12 months bars
  const months = []; const d0 = pd(t); d0.setDate(1);
  for (let i = 11; i >= 0; i--) { const d = new Date(d0); d.setMonth(d.getMonth() - i); months.push(iso(d).slice(0, 7)); }
  const per = months.map(m => pays.filter(p => p.date.slice(0, 7) === m).reduce((a, p) => a + +p.amount, 0)), mx = Math.max(1, ...per);
  h += sec("Last 12 months", "money in · tap a month");
  h += `<div class="card pad"><div class="bars">${months.map((m, i) => `<button class="${m === t.slice(0, 7) ? "now" : ""}" onclick="go('month','${m}')" aria-label="${MON[+m.slice(5) - 1]} ${m.slice(0, 4)}, ${money(per[i])}"><i style="height:${Math.round(per[i] / mx * 86)}%"></i>${MON[+m.slice(5) - 1][0]}</button>`).join("")}</div></div>`;
  const MN = moneyNeeds(gs); NEEDS = {}; MN.forEach(x => NEEDS[x.key] = x);
  if (MN.length) {
    h += sec("Needs you", MN.length);
    [[2, "Soon"], [1, "When you have time"]].forEach(([pri, l]) => { const it = MN.filter(x => x.pri === pri); if (it.length) h += `<div class="kicker" style="margin:12px 6px 6px">${l}</div><div class="card">${capList("mneed" + pri, it.map(needRow))}</div>`; });
    h += `<p class="hint" style="margin:8px 6px 0">Already got paid in cash that night? “Go to unpaid gigs” below marks a batch at once. Swipe a row left to dismiss it.</p>`;
  }
  h += `<div id="owes">${sec("Who owes you", money(owedSum))}</div>`;
  h += `<div class="card">${capList("owe", owing.map(g => { const c = client(g.clientId); return `<button class="row" onclick="openGig('${g.id}')">${cal(g.date)}<div class="grow"><div class="t1 ell">${c ? cname(c) : esc(g.title)}</div><div class="t2">${gno(g)}${esc(g.title)}</div></div><div style="display:flex;flex-direction:column;align-items:flex-end;gap:4px"><b class="num">${money(owed(g))}</b>${stHTML(status(g))}</div></button>`; }), empty("Nobody owes you anything. Nice."))}</div>`;
  if (owing.length) h += `<button class="btn2 gomore" onclick="seeUnpaid('${act}')">Go to unpaid gigs ›</button><p class="hint" style="margin:6px 6px 0">They open already ticked: untick any you're still waiting on and mark the rest paid in one go.</p>`;
  h += sec("Recent payments");
  h += `<div class="card">${capList("pays", pays.sort((a, b) => b.date.localeCompare(a.date)).slice(0, 50).map(payRow), empty("No payments yet."))}</div>`;
  h += `<div class="btns" style="margin-top:16px"><button class="btn2" onclick="exportAsk()">${ICON.doc} Payments for taxes (CSV)</button></div><p class="hint" style="margin:8px 6px">A list of every payment in ${y}, for your accountant. Records, not tax advice.</p>`;
  return h + `</div></div>`;
}
// One month, from its bar: what came in, what it cost, and the gigs. Follows the Everything / Solo / band switch it was opened from.
VIEWS.month = m => {
  const name = MON[+m.slice(5) - 1] + " " + m.slice(0, 4), step = d => { const x = pd(m + "-01"); x.setMonth(x.getMonth() + d); return iso(x).slice(0, 7); }, act = ui.moneyAct;
  const gs = D.gigs.filter(inAct), pays = paysIn(gs).filter(p => p.date.slice(0, 7) === m).sort((a, b) => b.date.localeCompare(a.date)), sum = pays.reduce((a, p) => a + +p.amount, 0);
  const played = VG().filter(g => inAct(g) && counts(g) && g.date.slice(0, 7) === m).sort((a, b) => a.date.localeCompare(b.date)), th = Math.round(played.reduce((a, g) => a + takeHome(g), 0));
  // A band's month only counts what those gigs cost; gear and marketing belong to everything.
  const costs = costRows(m + "-01", m + "-31").filter(x => act === "all" || x.gigId && inAct(gig(x.gigId) || {})), to = m < today().slice(0, 7);
  const jump = (d, l) => `<button class="btn2" ${d > 0 && !to ? "disabled" : ""} onclick="monthStep('${step(d)}')">${l}</button>`;
  let h = backBtn("Money") + `<div class="chead"><h1>${name}</h1>${act === "all" ? "" : `<p class="t2">${act === "solo" ? "Solo gigs" : esc((band(act) || {}).name || "")}</p>`}</div>`;
  h += `<div class="tiles"><div class="tile gl-green"><div class="k">Came in</div><div class="v num">${money(sum)}</div><div class="s">${pays.length} payment${pays.length === 1 ? "" : "s"}</div></div><div class="tile gl-gray"><div class="k">Spent</div><div class="v num">${money(Math.round(costSum(costs)))}</div><div class="s">${costs.length} expense${costs.length === 1 ? "" : "s"}</div></div></div>`;
  h += `<div class="btns" style="margin-top:12px">${jump(-1, "‹ " + MON[+step(-1).slice(5) - 1])}${jump(1, MON[+step(1).slice(5) - 1] + " ›")}</div>`;
  h += sec("Payments", money(sum)) + `<div class="card">${capList("mp:" + m, pays.map(payRow), empty("No payments came in."))}</div>`;
  h += sec("Gigs", played.length ? `${money(th)} take-home` : "", "gigs") + (played.length ? gigCards(played, { n: 31 }) : `<div class="card">${empty("No gigs this month.")}</div>`);
  h += sec("Expenses", costs.length ? money(costSum(costs)) : "") + `<div class="card">${capList("me:" + m, costs.map(costRow), empty("Nothing spent."))}</div>`;
  return h + `<p class="hint" style="margin:10px 6px 0">Payments count in the month they came in, which isn't always the month you played.</p>`;
};
function monthStep(m) { nav.stack[nav.stack.length - 1] = { view: "month", id: m }; render(); scrollTo(0, 0); }
function exportAsk() {
  pushSheet(shead("For your taxes") + `<p class="hint" style="margin:0 4px 12px">Every payment in ${today().slice(0, 4)}, as a spreadsheet. What about tips?</p>
    <button class="btn" style="width:100%" onclick="closeSheet();exportCSV('verified')">Include tips I verified</button>
    <button class="btn2" style="width:100%;margin-top:10px" onclick="closeSheet();exportCSV('all')">Include all tips, estimates too</button>
    <button class="btn2" style="width:100%;margin-top:10px" onclick="closeSheet();exportCSV('none')">Leave tips out</button>
    <p class="hint" style="margin:10px 4px 0;text-align:center">“My tax guy does this part.”</p>`);
}
function exportCSV(tips = "none") {
  const y = today().slice(0, 4), t = today(), rows = [["Date", "Amount", "Method", "Client", "Gig", "Gig date", "Act", "Note"]];
  D.gigs.forEach(g => (g.payments || []).filter(p => p.date.slice(0, 4) === y).forEach(p => rows.push([p.date, p.amount, p.method, (client(g.clientId) || {}).name || "", g.title, g.date, actName(g), p.note || ""])));
  if (tips !== "none") D.gigs.filter(g => g.date.slice(0, 4) === y && g.date <= t && counts(g)).forEach(g => {
    const mine = tips === "all" ? tipsOf(g) : +g.tips || 0, amt = mine + jarShare(g); if (!amt) return;
    rows.push([g.date, amt, "Tips", (client(g.clientId) || {}).name || "", g.title, g.date, actName(g), g.tips == null && mine ? "Tips (estimate)" : "Tips"]);
  });
  rows.sort((a, b) => String(a[0]).localeCompare(String(b[0])));
  const csv = rows.map(r => r.map(x => `"${String(x).replace(/"/g, '""')}"`).join(",")).join("\n");
  const file = new File([csv], `gig-app-payments-${y}.csv`, { type: "text/csv" });
  if (navigator.canShare && navigator.canShare({ files: [file] })) navigator.share({ files: [file] }).catch(() => {}); else download(file);
}
