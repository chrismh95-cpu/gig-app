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
  h += `<div class="tiles" id="m_tiles" style="margin-top:16px"><div class="tile gl-green"><div class="k">Earned in ${y}</div><div class="v num">${money(earnedY)}</div><div class="s">${yr.length} payments</div></div><div class="tile ${owedSum ? "gl-navy" : "gl-gray"}"><div class="k">Owed to you</div><div class="v num">${money(owedSum)}</div><div class="s">${owedSum ? owing.length + " gig" + (owing.length === 1 ? "" : "s") : "All paid up"}</div></div></div>`;
  h += `<div style="display:flex;gap:8px;margin-top:12px"><div class="stat" style="background:var(--surf,#fff);box-shadow:var(--sh)"><div class="k">Booked ahead</div><div class="v num">${money(ahead)}</div></div><div class="stat" style="background:var(--surf,#fff);box-shadow:var(--sh)"><div class="k">Your take-home, ${y}</div><div class="v num">${money(Math.round(gs.filter(g => counts(g) && g.date <= t && g.date.slice(0, 4) === y).reduce((a, g) => a + takeHome(g), 0)))}</div><div class="s">played gigs, after paying others</div></div></div>`;
  const toSend = moneyNeeds(gs).filter(x => x.key.startsWith("inv:")).length, wait = gs.filter(g => g.status === "invoiced" && owed(g) > 0).length;
  h += `<div class="card" style="margin-top:12px">${kindRow("Invoices", [toSend ? toSend + " to send" : "", wait ? wait + " waiting to be paid" : ""].filter(Boolean).join(", ") || "All sent, all paid", "", "go('invoices')", "m_inv")}</div>`;
  // last 12 months bars
  const months = []; const d0 = pd(t); d0.setDate(1);
  for (let i = 11; i >= 0; i--) { const d = new Date(d0); d.setMonth(d.getMonth() - i); months.push(iso(d).slice(0, 7)); }
  const per = months.map(m => pays.filter(p => p.date.slice(0, 7) === m).reduce((a, p) => a + +p.amount, 0)), mx = Math.max(1, ...per);
  h += `<div id="m_year">${sec("Last 12 months", "what came in")}</div>`; const pick = months.includes(ui.moneyMonth) ? ui.moneyMonth : "";
  h += `<div class="card pad"><div class="bars${pick ? " has" : ""}">${months.map((m, i) => `<button class="${m === t.slice(0, 7) ? "now" : ""}${m === pick ? " on" : ""}" aria-pressed="${m === pick}" onclick="monthTap('${m}')" aria-label="${MON[+m.slice(5) - 1]} ${m.slice(0, 4)}, ${money(per[i])}"><i style="height:${Math.round(per[i] / mx * 100)}%"></i><span>${MON[+m.slice(5) - 1][0]}</span></button>`).join("")}</div>${pick ? monthPeek(pick, gs, per[months.indexOf(pick)]) : `<p class="hint" style="margin:12px 0 0;text-align:center">Tap a month to see how it went.</p>`}</div>`;
  const MN = moneyNeeds(gs); NEEDS = {}; MN.forEach(x => NEEDS[x.key] = x);
  if (MN.length) {
    h += sec("Needs you", MN.length, "", "m_need");
    [[2, "Soon"], [1, "When you have time"]].forEach(([pri, l]) => { const it = MN.filter(x => x.pri === pri); if (it.length) h += `<div class="kicker" style="margin:12px 6px 6px">${l}</div><div class="card">${capList("mneed" + pri, it.map(needRow))}</div>`; });
  }
  // Who owes you: one tap (or a swipe) marks a gig paid, right here. What you just marked stays put, in green with Undo, until you leave.
  const list = gs.filter(g => owed(g) > 0 || PAIDNOW.has(g.id)).sort((a, b) => a.date.localeCompare(b.date));
  h += `<div id="owes">${sec("Who owes you", owing.length ? `<button class="back seeall" onclick="seeUnpaid('${act}')">${money(owedSum)}, see all ›</button>` : "")}</div>`;
  h += `<div class="card" id="owl">${capList("owe", list.map(oweRow), empty("Nobody owes you anything. Nice."))}</div>`;
  if (owing.length) h += `<button class="btn2 gomore" id="m_unpaid" onclick="seeUnpaid('${act}')">Go to unpaid gigs ›</button><p class="hint" style="margin:6px 6px 0">They open already ticked, to mark a whole batch paid at once.</p>`;
  h += sec("Recent payments", "", "", "m_pays");
  h += `<div class="card">${capList("pays", pays.sort((a, b) => b.date.localeCompare(a.date)).slice(0, 50).map(payRow), empty("No payments yet."))}</div>`;
  h += `<div class="btns" style="margin-top:16px"><button class="btn2" id="m_tax" onclick="exportAsk()">${ICON.doc} Payments for taxes (CSV)</button></div><p class="hint" style="margin:8px 6px">A list of every payment in a year, this one or last, for your accountant. Records, not tax advice.</p>`;
  return h + `</div></div>`;
}
// ---- Who owes you: a row with its own Mark paid ----
// PAIDNOW = marked paid on this visit: gig id → what it was before, for Undo. Cleared when you go somewhere else.
const PAIDNOW = new Map();
function oweRow(g) {
  const c = client(g.clientId), p = PAIDNOW.get(g.id), who = c ? esc(c.name) : esc(g.title);
  return `<div class="ow${p ? " paid" : ""}" data-id="${g.id}"><button class="row ow-in" onclick="openGig('${g.id}')">${cal(g.date)}<span class="grow"><span class="t1 ell">${who}</span><span class="ow-m"><b class="num">${money(p ? p.sum : owed(g))}</b>${p ? "" : stHTML(status(g))}</span><span class="t2 ell">${gno(g)}${esc(g.title)}</span></span></button>` +
    (p ? `<div class="ow-b done"><span>${ICON.check} Paid</span><button class="lnk" onclick="oweSet('${g.id}',0)" aria-label="Undo paid, ${who}">Undo</button></div>` : `<button class="ow-b" onclick="oweSet('${g.id}',1)" aria-label="Mark paid, ${who}, ${money(owed(g))}"><span>${ICON.check} Mark paid</span></button>`) + `</div>`;
}
// The page is redrawn (every number on it changes), then put back so the row you tapped hasn't moved.
function oweSet(id, on) {
  const g = gig(id), top = () => { const e = $(`#owl [data-id="${id}"]`); return e ? e.getBoundingClientRect().top : null; }, y = top();
  if (on) { const was = { status: g.status, sum: owed(g) }; if (!(was.sum > 0)) return; PAIDNOW.set(id, was); markPaid(id); was.pay = g.payments.at(-1); }
  else { const was = PAIDNOW.get(id); if (!was) return; g.payments = g.payments.filter(p => p !== was.pay); g.status = was.status; PAIDNOW.delete(id); save(); toast("Back to unpaid"); }
  const n = top(); if (y != null && n != null) scrollBy(0, n - y);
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
  h += `<div class="btns" id="mo_step" style="margin-top:12px">${jump(-1, "‹ " + MON[+step(-1).slice(5) - 1])}${jump(1, MON[+step(1).slice(5) - 1] + " ›")}</div>`;
  h += sec("Payments", money(sum), "", "mo_pays") + `<div class="card">${capList("mp:" + m, pays.map(payRow), empty("No payments came in."))}</div>`;
  h += sec("Gigs", played.length ? `${money(th)} take-home` : "", "gigs") + (played.length ? gigCards(played, { n: 31 }) : `<div class="card">${empty("No gigs this month.")}</div>`);
  h += sec("Expenses", costs.length ? money(costSum(costs)) : "") + `<div class="card">${capList("me:" + m, costs.map(costRow), empty("Nothing spent."))}</div>`;
  return h + `<p class="hint" style="margin:10px 6px 0">Payments count in the month they came in, which isn't always the month you played.</p>`;
};
// First tap picks the month and shows how it went under the chart; its button, or the same bar again, goes to its page.
function monthTap(m) { if (ui.moneyMonth === m) return go("month", m); ui.moneyMonth = m; render(); }
function monthPeek(m, gs, came) {
  const l = gs.filter(g => counts(g) && g.date.slice(0, 7) === m), costs = costRows(m + "-01", m + "-31").filter(x => ui.moneyAct === "all" || x.gigId && inAct(gig(x.gigId) || {})), nm = MONTHS[+m.slice(5) - 1], st = (k, v) => `<div class="stat"><div class="k">${k}</div><div class="v num">${v}</div></div>`;
  return `<div class="mpeek"><div class="mp-h"><b>${nm} ${m.slice(0, 4)}</b><span>${plural(l.length, "gig")}</span></div><div class="ng-s">${st("Came in", money(Math.round(came)))}${st("Take-home", money(Math.round(l.reduce((a, g) => a + takeHome(g), 0))))}${st("Spent", money(Math.round(costSum(costs))))}</div><button class="btn2" style="width:100%" id="m_go" onclick="go('month','${m}')">Go to ${nm} ›</button></div>`;
}
function monthStep(m) { nav.stack[nav.stack.length - 1] = { view: "month", id: m }; render(); scrollTo(0, 0); }
// Which year a tax file is for. Taxes get done in the new year, so until mid-April it starts on last year.
let TAXY = "";
const taxYears = () => { const y = +today().slice(0, 4); return [String(y), String(y - 1)]; };
const taxYear = () => TAXY && taxYears().includes(TAXY) ? TAXY : today().slice(5) < "04-16" ? taxYears()[1] : taxYears()[0];
const taxSeg = redo => `<div class="seg" id="tax_y" style="margin:0 0 12px">${taxYears().reverse().map(y => `<button type="button" class="${y === taxYear() ? "on" : ""}" onclick="TAXY='${y}';${redo}">${y}</button>`).join("")}</div>`;
// One cell of a spreadsheet file. Words that a spreadsheet would read as a formula get a ' in front, so they stay words.
const csvCell = x => `"${(typeof x === "number" ? String(x) : String(x ?? "").replace(/^([=+\-@\t\r])/, "'$1")).replace(/"/g, '""')}"`;
const csvText = rows => rows.map(r => r.map(csvCell).join(",")).join("\n");
function exportAsk() {
  const y = taxYear();
  openSheet(shead("For your taxes") + taxSeg("exportAsk()") + `<p class="hint" style="margin:0 4px 12px">Every payment in ${y}, as a spreadsheet. What about tips?</p>
    <button class="btn" style="width:100%" onclick="closeSheet();exportCSV('verified')">Include tips I verified</button>
    <button class="btn2" style="width:100%;margin-top:10px" onclick="closeSheet();exportCSV('all')">Include all tips, estimates too</button>
    <button class="btn2" style="width:100%;margin-top:10px" onclick="closeSheet();exportCSV('none')">Leave tips out</button>
    <p class="hint" style="margin:10px 4px 0;text-align:center">“My tax guy does this part.”</p>`);
}
function exportCSV(tips = "none", y = taxYear()) {
  const t = today(), rows = [];
  D.gigs.forEach(g => (g.payments || []).filter(p => String(p.date).slice(0, 4) === y).forEach(p => rows.push([p.date, +p.amount || 0, p.method, (client(g.clientId) || {}).name || "", g.title, g.date, actName(g), p.note || ""])));
  if (tips !== "none") D.gigs.filter(g => g.date.slice(0, 4) === y && g.date <= t && counts(g)).forEach(g => {
    const mine = tips === "all" ? tipsOf(g) : +g.tips || 0, amt = mine + jarShare(g); if (!amt) return;
    rows.push([g.date, amt, "Tips", (client(g.clientId) || {}).name || "", g.title, g.date, actName(g), g.tips == null && mine ? "Tips (estimate)" : "Tips"]);
  });
  rows.sort((a, b) => String(a[0]).localeCompare(String(b[0])));
  const file = new File([csvText([["Date", "Amount", "Method", "Client", "Gig", "Gig date", "Act", "Note"], ...rows])], `gig-app-payments-${y}.csv`, { type: "text/csv" });
  if (navigator.canShare && navigator.canShare({ files: [file] })) navigator.share({ files: [file] }).catch(() => {}); else download(file);
}
// Every invoice: to send, waiting, paid. The cog (top right) sets how they go out.
VIEWS.invoices = () => {
  const t = today(), gs = VG().filter(inAct), send = moneyNeeds(gs).filter(x => x.key.startsWith("inv:")); send.forEach(x => NEEDS[x.key] = x);
  const by = (a, b) => b.date.localeCompare(a.date), wait = gs.filter(g => g.status === "invoiced" && owed(g) > 0).sort((a, b) => a.date.localeCompare(b.date)), done = gs.filter(g => g.status === "paid" && g.invoice && g.invoice.sentAt).sort(by);
  const row = g => { const c = client(g.clientId); return `<button class="row" onclick="quickInvoice('${g.id}')"><div class="grow"><div class="t1 ell">${c ? cname(c) : esc(g.title)}</div><div class="t2">${gno(g)}${esc(g.title)}, ${fshort(g.date)}</div></div><div style="display:flex;flex-direction:column;align-items:flex-end;gap:4px"><b class="num">${money(owed(g) || g.pay)}</b>${stHTML(status(g))}</div></button>`; };
  let h = backBtn("Money", `<button class="back" id="i_cog" style="padding:8px 4px" aria-label="How your invoices go out" onclick="go('invset')">${ICON.cog}</button>`) + `<div class="chead"><h1>Invoices</h1>${ui.moneyAct === "all" ? "" : `<p class="t2">${ui.moneyAct === "solo" ? "Solo gigs" : esc((band(ui.moneyAct) || {}).name || "")}</p>`}</div>`;
  h += sec("To send", send.length || "", "", "in_send") + `<div class="card">${capList("is", send.map(needRow), empty("Nothing to send."))}</div>`;
  h += sec("Waiting to be paid", wait.length ? money(wait.reduce((a, g) => a + owed(g), 0)) : "", "", "in_wait") + `<div class="card">${capList("iw", wait.map(row), empty("Nobody owes you on an invoice."))}</div>`;
  if (done.length) h += sec("Paid", done.length) + `<div class="card">${capList("ip", done.map(row))}</div>`;
  return h;
};
// How invoices go out. Starts as a copy of your profile; what you change here is only for invoices (an LLC, say), and wins.
const IVF = [["business", "Business name", 'placeholder="Night Owl Music LLC"'], ["email", "Email", 'type="email"'], ["phone", "Phone", 'type="tel"'], ["venmo", "Venmo", 'placeholder="@you"'], ["zelle", "Zelle", 'placeholder="email or phone"'], ["checkTo", "Checks payable to", ""]];
VIEWS.invset = () => {
  const s = D.settings, o = s.inv || {}, own = IVF.filter(([k]) => o[k] !== undefined);
  return backBtn("Invoices") + `<div class="chead"><h1>How your invoices go out</h1>${savedMark("invset")}</div>${pickySays("This starts out the same as your profile. Change something here and only your invoices change. Handy if you have an LLC.", "wink")}
    <div class="card pad" style="margin-top:14px;padding-top:4px">${IVF.map(([k, l, at]) => field(l + (o[k] !== undefined ? " (only on invoices)" : ""), input("iv_" + k, invSet(k), at))).join("")}${field("Note on every invoice", `<textarea id="iv_note" rows="2" placeholder="Thanks for having us!">${esc(invSet("note"))}</textarea>`)}
    <div class="f2">${field("Usually due", select("iv_terms", TERMS, s.terms))}${field("Next gig #", input("iv_no", s.nextNo, 'type="number" inputmode="numeric"'))}</div><p class="hint" style="margin:6px 4px 0">These two are the same numbers as in <button class="lnk" style="padding:0" onclick="goSpot('profile','#p_usual')">your profile</button>. A client, a gig or an invoice can have its own.</p>
    <button class="btn" style="width:100%;margin-top:14px" data-save="invset" data-scope="iv_" onclick="invSetSave()">Save</button>${own.length ? `<button class="btn2" id="iv_same" style="width:100%;margin-top:10px" onclick="delete D.settings.inv;save();toast('Same as your profile again')">Go back to my profile's</button>` : ""}</div>
    <p class="hint" style="margin:10px 6px 0">Band gigs go out under the band's own invoice name (People › Bands), with the rest from here. Each invoice can still be changed before you send it.</p>`;
};
// Only what differs from the profile is kept, so everything else keeps following it.
function invSetSave(quiet) {
  const s = D.settings, o = {}; IVF.forEach(([k]) => { const v = val("iv_" + k); if (v !== (s[k] || "")) o[k] = v; }); const n = val("iv_note"); if (n) o.note = n;
  if (Object.keys(o).length) s.inv = o; else delete s.inv;
  s.terms = +val("iv_terms"); s.nextNo = +val("iv_no") || s.nextNo; kept("invset", quiet);
}
