// Version C, the queue's cards about money and people (did they pay, who's late, who to check in with), and the Money page.
const rc_first = k => k && k.name ? k.name.split(" ")[0] : "";
// How to reach a client: the invoice contact for money, the main one for everything else.
function rc_reach(c, forMoney) {
  if (!c) return { name: "", phone: "", email: "" };
  const k = (forMoney ? billTo(c) : primary(c)) || {}, any = f => (c.contacts || []).map(f).find(x => x && x.length) || [];
  return { name: rc_first(k), phone: phonesOf(k)[0] || any(phonesOf)[0] || "", email: (forMoney ? invEmailsFor(c)[0] : "") || emailsOf(k)[0] || any(emailsOf)[0] || "" };
}
const rc_hi = r => r.name ? `Hi ${r.name}!` : "Hi!";
function rc_dueWords(gs, r) {
  const how = payHow(), sum = gs.reduce((a, g) => a + owed(g), 0), what = gs.length === 1 ? `the ${money(sum)} for ${gs[0].title} on ${fshort(gs[0].date)}` : `${money(sum)} for ${gs.length} gigs (${gs.slice(0, 5).map(g => fshort(g.date)).join(", ")}${gs.length > 5 ? "…" : ""})`;
  return `${rc_hi(r)} Friendly reminder about ${what}.${how ? ` ${how} works great.` : ""} Thanks so much!`;
}
const rc_bubble = t => `<p class="rc-bub">${esc(t)}</p>`;
// Text or email, with the words filled in. The app opens Messages or Mail and never sends anything itself.
function rc_sendOpts(r, words, subject, after) {
  return [{ l: "Text them", s: r.phone ? "" : "No number saved, so you pick who", main: 1, go: () => { after(); handOff("sms", r.phone, words); } }, { l: "Email them", s: r.email ? "" : "No email saved, so you pick who", go: () => { after(); handOff("mail", r.email, words, subject); } }];
}

// ---- Getting paid
const RC_HOW = ["Cash", "Venmo", "Check", "Zelle"];
function rc_pay(gs, method) {
  const t = today(); gs.forEach(g => { const n = owed(g) || Math.max(0, (+g.pay || 0) - paidTotal(g)); if (n > 0) (g.payments = g.payments || []).push({ amount: n, method, date: method === "Cash" && g.date <= t && diff(t, g.date) <= 7 ? g.date : t, note: "" }); g.status = "paid"; });
  RCQ.say = `Paid, ${method === "Other" ? "marked" : method.toLowerCase()}`;
}
const rc_howCard = (gs, q = "How did they pay?") => ({ ...(RCQ && RCQ.card || {}), q, sub: "", body: "", mid: "", quiet: [], opts: [...RC_HOW.map((m, i) => ({ l: m, main: !i, grid: 2, go: () => rc_pay(gs, m) })), { l: "Some other way", go: () => rc_pay(gs, "Other") }] });
// Unpaid gigs, one line per client (a gig with no client stands alone). late = days, the worst one.
function rc_owing(gs = VG()) {
  const by = {}, t = today();
  gs.filter(g => owed(g) > 0 && !g.needsInfo && !g.later && !(g.skip || {}).paid).sort((a, b) => a.date.localeCompare(b.date)).forEach(g => { const k = g.clientId && client(g.clientId) ? g.clientId : g.id; (by[k] = by[k] || []).push(g); });
  return Object.entries(by).map(([id, l]) => { const c = client(l[0].clientId), late = Math.max(0, ...l.filter(isLate).map(g => diff(t, dueDate(g)))), sent = l.filter(g => g.status === "invoiced"); return { id, c, l, sum: l.reduce((a, g) => a + owed(g), 0), late, asked: sent.length === l.length, due: sent.length ? sent.map(dueDate).sort()[0] : "", nudged: l.map(g => g.nudged || "").sort().pop() }; })
    .sort((a, b) => b.late - a.late || b.sum - a.sum);
}
const rc_oweKey = o => "owe:" + o.id;
function rc_oweCard(o) {
  const { l, c, sum } = o, n = l.length, r = rc_reach(c, true), who = c ? esc(c.name) : "They", words = rc_dueWords(l, r), last = l[n - 1];
  const nudged = () => { l.forEach(g => { g.nudged = today(); }); rc_wait(rc_oweKey(o), 7); RCQ.say = "I'll ask again in a week if it isn't paid"; };
  const send = rc_sendOpts(r, words, `Payment for ${n === 1 ? l[0].title : n + " gigs"}`, nudged), later = { l: "Ask me again in a week", go: () => rc_wait(rc_oweKey(o), 7) };
  const quiet = [rc_never(n, "getting paid", "askPaid", () => rc_skip(l, "paid")), rc_park(l)];
  const top = { k: rc_oweKey(o), live: () => rc_owing().some(x => x.id === o.id && x.asked === o.asked && x.sum === sum), area: "money", n: 1, name: n === 1 ? rc_t(l[0]) : `${n} gigs for ${who}`, line: n === 1 ? rc_when(l[0]) : `${fshort(l[0].date)} to ${fshort(last.date)}`, amt: money(sum) };
  if (o.asked) return { ...top, pri: 75 + Math.min(20, o.late) / 100, q: `${who} owe${c ? "s" : ""} you ${money(sum)}`, sub: o.late ? `<b class="rc-late">${o.late} day${o.late === 1 ? "" : "s"} late</b>${o.nudged ? `, reminded ${fshort(o.nudged)}` : ""}` : `Due ${fshort(o.due)}${o.nudged ? `, reminded ${fshort(o.nudged)}` : ""}`, body: rc_bubble(words),
    opts: [...send, { l: n === 1 ? "It's paid" : "They paid", go: () => n === 1 ? rc_howCard(l) : rc_whichPaid(l) }, later], quiet };
  const ago = diff(today(), last.date);
  return { ...top, pri: ago <= 45 ? 95 - ago / 10 : 55, q: c ? `Did ${who} pay you?` : "Did you get paid?", sub: "", body: n > 1 ? rc_few(l.slice().reverse()) : "", opts: [
    { l: n === 1 ? "Yes, in cash" : "Yes, all in cash", main: 1, go: () => rc_pay(l, "Cash") }, { l: "Yes, another way", go: () => { const h = rc_howCard(l); h.opts = h.opts.filter(x => x.l !== "Cash"); return h; } },
    { l: "Not yet", go: () => ({ ...RCQ.card, q: "What should happen now?", sub: "", body: "", quiet: [], opts: [...(shows("invoices") && n === 1 ? [{ l: "Send an invoice", main: 1, go: () => { quickInvoice(l[0].id); return false; } }] : []), ...send.map((x, i) => i || shows("invoices") && n === 1 ? { ...x, main: 0 } : x), later] }) },
    { l: n === 1 ? "Only part of it" : "Only some of them", go: () => n === 1 ? rc_partCard(l[0]) : rc_whichPaid(l) }], quiet: [{ l: "Don't know yet", go: () => rc_wait(rc_oweKey(o), 3) }, ...quiet] };
}
// Several gigs, some paid: tick them, then say how.
function rc_whichPaid(l) {
  const c = rc_tickCard(l.slice().reverse(), "Which ones are paid?", "Next", () => {});
  c.opts[0].go = () => { const gs = l.filter(g => RC_TICK.on.has(g.id)); if (!gs.length) { toast("Tick at least one, or tap Back"); return false; } return rc_howCard(gs); };
  return c;
}
function rc_partCard(g) {
  return { ...RCQ.card, q: "How much so far?", sub: `Out of ${money(owed(g))}`, body: "", quiet: [], mid: `<div class="f rc-type">${moneyIn("rc_part", "", 'placeholder="Amount" aria-label="How much they paid" enterkeyhint="done"')}</div>`,
    opts: [{ l: "Next", main: 1, go: () => { const v = num(val("rc_part")); if (!(v > 0)) { toast("Type an amount first"); return false; } if (v >= owed(g)) return rc_howCard([g]); const h = rc_howCard([g]); h.opts = [...RC_HOW, "Other"].map((m, i) => ({ l: m === "Other" ? "Some other way" : m, main: !i, grid: m === "Other" ? 0 : 2, go: () => { (g.payments = g.payments || []).push({ amount: v, method: m, date: today(), note: "" }); rc_wait("owe:" + (client(g.clientId) ? g.clientId : g.id), 7); RCQ.say = `${money(v)} written down`; } })); return h; } }] };
}
function rc_moneyCards() {
  if (trackOff("askPaid")) return [];
  return rc_owing().filter(o => (!o.asked || o.late) && !rc_waiting(rc_oweKey(o))).map(rc_oweCard);
}

// ---- Checking in with a client who has gone quiet. The rules for who and when are the campaigns' (logic/campaigns.ts).
const rc_quiet = () => D.clients.map(c => ({ c, s: stats(c.id) })).map(x => ({ ...x, due: campDue(x.c.id, x.s) })).filter(x => x.due && !D.dismissed[x.due.key]).sort((a, b) => a.due.since.localeCompare(b.due.since));
const rc_leaveAlone = () => (D.campaigns = D.campaigns || []).find(x => x.kind === "never") || (() => { const x = { id: "cp_" + uid(), name: "Leave Them Alone", kind: "never", days: 60, month: 0, off: [], clientIds: [], say: "", at: today() }; D.campaigns.push(x); return x; })();
function rc_hiCard({ c, s, due }) {
  const r = rc_reach(c), x = due && due.camp || campOf(c.id), last = s.last, words = `${rc_hi(r)} ${x && x.say || `Hope things are good at ${c.name}. Want to get some dates on the calendar?`}`;
  const done = () => { c.reached = today(); RCQ.say = "Noted. The clock starts over"; };
  return { k: "up:" + c.id, live: () => true, pri: 20, area: "people", n: 1, name: esc(c.name), line: `${plural(s.countAll, "gig")} together`, amt: "", q: last ? `You haven't played ${esc(c.name)} since ${rc_since(last)}` : `Check in with ${esc(c.name)}?`, sub: c.reached && c.reached > (last || "") ? `Last in touch ${fshort(c.reached)}` : "", body: rc_bubble(words),
    opts: [...rc_sendOpts(r, words, `Dates at ${c.name}`, done), { l: "Ask me again in a month", go: () => rc_wait("up:" + c.id, 30) }, { l: "Stop reminding me", s: `About ${esc(c.name)}`, go: () => { const l = rc_leaveAlone(); campPut(l, [...(l.clientIds || []), c.id]); RCQ.say = "Stopped. Options has it if you change your mind"; } }], quiet: [] };
}
const rc_since = d => `${MONTHS[+d.slice(5, 7) - 1]} ${+d.slice(8)}${d.slice(0, 4) !== today().slice(0, 4) ? ", " + d.slice(0, 4) : ""}`;
const rc_followUps = () => shows("marketing") && !trackOff("followups");
const rc_peopleCards = () => rc_followUps() ? rc_quiet().filter(x => !rc_waiting("up:" + x.c.id)).map(rc_hiCard) : [];

// ---- One card on its own, from a row on a page: answer it and you're back on the page.
function rcq_one(make) {
  rcq_layer("one");
  RCQ = { scope: "one", solo: true, done: 0, total: 1, hist: [], subs: [], did: 0, more: 1 }; rcq_draw(make());
}
function rc_oweOpen(id) { const o = rc_owing().find(x => x.id === id); if (o) rcq_one(() => rc_oweCard(o)); }
function rc_hiOpen(cid) { const c = client(cid), s = stats(cid); rcq_one(() => rc_hiCard({ c, s, due: campDue(cid, s) })); }
// "Paid" on a gig asks the one thing worth knowing: how.
function rc_markPaidAsk(id) {
  const g = gig(id); rcq_one(() => ({ ...rc_howCard([g]), k: "how", live: () => g.status !== "paid", area: "money", n: 1, name: rc_t(g), line: rc_when(g), amt: g.pay ? money(owed(g) || g.pay) : "" }));
}

// ---- This month against last month, in one sentence. By take-home; with no pay entered, by number of gigs, and it says so.
function rc_monthNums(act = "all") {
  const t = today(), ym = t.slice(0, 7), d = pd(ym + "-01"); d.setMonth(d.getMonth() - 1); const lm = iso(d).slice(0, 7);
  const of = m => VG().filter(g => counts(g) && g.date.slice(0, 7) === m && (act === "all" || g.act === act)), sum = l => Math.round(l.reduce((a, g) => a + takeHome(g), 0));
  const now = of(ym), was = of(lm), played = now.filter(g => g.date < t || g.date === t && g.status === "paid"), next = now.filter(g => !played.includes(g));
  const paid = (played.length + was.length ? [...played, ...was] : next).some(g => +g.pay > 0), v = l => paid ? sum(l) : l.length;
  return { ym, lm, name: MONTHS[+ym.slice(5) - 1], last: MONTHS[+lm.slice(5) - 1], a: v(played), b: v(was), c: v(next), played, was, next, paid, blank: paid ? [...now, ...was].filter(g => !+g.pay && !(g.skip || {}).pay).length : 0 };
}
function rc_monthHTML(act, fn, quiet) {
  const m = rc_monthNums(act); if (!m.a && !m.b && !m.c && quiet) return "";
  const f = v => m.paid ? money(v) : plural(v, "gig"), gap = Math.abs(m.a - m.b), mx = Math.max(m.a + m.c, m.b, 1), w = v => Math.max(v ? 3 : 0, Math.round(v / mx * 100));
  if (!m.a && !m.b) return `<button class="card rc-month" onclick="${fn}"><span class="t1" style="margin:0">${m.c ? `${plural(m.next.length, "gig")} booked in ${m.name}${m.paid ? `, ${money(m.c)}` : ""}` : `Nothing played in ${m.last} or ${m.name} yet`}</span></button>`;
  const head = m.a === m.b ? `${m.name} is even with ${m.last}` : m.a > m.b ? `${m.name} is ahead of ${m.last} by ${f(gap)}` : m.a + m.c > m.b ? `${m.name} is behind by ${f(gap)}, but what's booked puts you ahead` : `${m.name} is behind ${m.last} by ${f(gap)}`;
  const bar = (n, v, more, cls) => `<div class="rc-bar2 ${cls}"><span>${n}</span><i><b style="width:${w(v)}%"></b>${more ? `<b class="nx" style="width:${w(more)}%"></b>` : ""}</i><strong class="num">${m.paid ? money(v) : v}</strong></div>`;
  return `<button class="card rc-month${m.a >= m.b ? " up" : ""}" onclick="${fn}"><span class="t1">${head}</span>${bar(m.name, m.a, m.c, "now")}${bar(m.last, m.b, 0, "")}<span class="t2">${!m.paid ? "No pay is entered, so this counts gigs." : m.c ? `The light part, ${f(m.c)}, is booked and still to play.` : "Your take-home from gigs you've played."}${m.blank ? ` ${plural(m.blank, "gig")} ${m.blank === 1 ? "has" : "have"} no pay entered.` : ""}</span></button>`;
}

// ---- The Money page: this month, who owes you (tap one and it's a question), the year. Expenses keep their side.
const rc_oweRow = o => `<button class="row" onclick="rc_oweOpen('${o.id}')"><span class="grow" style="min-width:0"><span class="t1 ell">${o.c ? cname(o.c) : rc_t(o.l[0])}</span><span class="t2">${o.late ? `<b class="rc-late">${o.late} day${o.late === 1 ? "" : "s"} late</b>` : o.asked ? `Due ${fshort(o.due)}` : o.l.length === 1 ? `Played ${fshort(o.l[0].date)}` : `${o.l.length} gigs`}${o.nudged ? `, reminded ${fshort(o.nudged)}` : ""}</span></span><b class="num rc-amt">${money(o.sum)}</b>${ICON.chev}</button>`;
function rc_income() {
  const t = today(), y = t.slice(0, 4), simple = rc_simple(), act = simple ? "all" : ui.moneyAct, gs = VG().filter(g => act === "all" || g.act === act), pays = paysIn(gs);
  const yr = pays.filter(p => p.date.slice(0, 4) === y), earned = yr.reduce((a, p) => a + +p.amount, 0), ahead = gs.filter(g => g.date >= t && g.status === "booked").reduce((a, g) => a + (g.pay - paidTotal(g)), 0);
  const ask = gs.filter(g => rc_missing(g).includes("paid")).length;   // imported, and nobody has said yet: not the same as "nobody owes you"
  const owe = rc_owing(gs), sum = owe.reduce((a, o) => a + o.sum, 0), exp = !trackOff("expenses") && !simple;
  let h = night(`<div class="top"><h1>Money</h1></div>`) + (exp ? moneySide() : "");
  if (!simple && D.bands.some(b => D.gigs.some(g => g.act === b.id))) { const yb = b => D.gigs.filter(g => g.act === b.id && counts(g) && g.date.slice(0, 4) === y).length;
    h += segBar("w-money", [["all", "Everything"], ...(D.gigs.some(g => g.act === "solo") ? [["solo", "Solo"]] : []), ...D.bands.filter(b => D.gigs.some(g => g.act === b.id)).sort((a, b) => yb(b) - yb(a)).map((b, i, all) => [b.id, all.length > 1 ? bandShort(b) : b.name])], act, k => `ui.moneyAct='${k}';render()`); }
  h += `<div class="sclip" id="mw" data-sw="seg" data-seg="w-money" data-swc=".sin"><div class="sin">`;
  h += `<div id="m_month" style="margin-top:16px">${rc_monthHTML(act, `go('month','${t.slice(0, 7)}')`)}</div>`;
  h += `<div id="owes">${sec("Who owes you", sum ? money(sum) : "")}</div><div class="card">${capList("owe", [...owe.map(rc_oweRow), ...(ask ? [`<button class="row" id="m_ask" onclick="rcq_open('gigs')"><span class="grow"><span class="t1">${ask === 1 ? "One gig you've played" : `${ask} gigs you've played`}</span><span class="t2">Were you paid? Tap to sort it out</span></span>${ICON.chev}</button>`] : [])], empty("Nobody owes you anything."), { n: 5 })}</div>`;
  if (owe.reduce((a, o) => a + o.l.length, 0) > 1) h += `<button class="btn2 gomore" onclick="seeUnpaid('${act}')">Go to unpaid gigs</button>`;
  h += sec(y) + `<div class="tiles"><div class="tile gl-green"><div class="k">Came in</div><div class="v num">${money(earned)}</div><div class="s">${plural(yr.length, "payment")}</div></div><div class="tile gl-navy"><div class="k">Booked ahead</div><div class="v num">${money(ahead)}</div><div class="s">${plural(gs.filter(g => g.date >= t && g.status === "booked").length, "gig")}</div></div></div>`;
  const months = []; const d0 = pd(t); d0.setDate(1); for (let i = 11; i >= 0; i--) { const d = new Date(d0); d.setMonth(d.getMonth() - i); months.push(iso(d).slice(0, 7)); }
  const per = months.map(m => pays.filter(p => p.date.slice(0, 7) === m).reduce((a, p) => a + +p.amount, 0)), mx = Math.max(1, ...per), pick = months.includes(ui.moneyMonth) ? ui.moneyMonth : "";
  if (pays.length) h += `<div class="card pad" id="m_year" style="margin-top:12px"><div class="t1" style="margin-bottom:10px">What came in, by month</div><div class="bars${pick ? " has" : ""}">${months.map((m, i) => `<button class="${m === t.slice(0, 7) ? "now" : ""}${m === pick ? " on" : ""}" aria-pressed="${m === pick}" onclick="monthTap('${m}')" aria-label="${MON[+m.slice(5) - 1]} ${m.slice(0, 4)}, ${money(per[i])}"><i style="height:${Math.round(per[i] / mx * 100)}%"></i><span>${MON[+m.slice(5) - 1][0]}</span></button>`).join("")}</div>${pick ? monthPeek(pick, gs, per[months.indexOf(pick)]) : ""}</div>`;
  if (shows("invoices")) { const wait = gs.filter(g => g.status === "invoiced" && owed(g) > 0).length; h += `<div class="card" style="margin-top:12px">${kindRow("Invoices", wait ? wait + " waiting to be paid" : "Send one, or see the old ones", "", "go('invoices')", "m_inv")}</div>`; }
  h += sec("Recent payments") + `<div class="card">${capList("pays", pays.sort((a, b) => b.date.localeCompare(a.date)).slice(0, 50).map(payRow), empty("No payments yet."))}</div>`;
  h += `<button class="btn2 gomore" onclick="exportAsk()">Payments for taxes (a spreadsheet)</button>`;
  return h + `</div></div>`;
}
piece("c", "money", { label: "Tap who owes", note: "This month against last month, then who owes you: tap one to text them or mark it paid.", fns: { incomeView: rc_income, markPaid: rc_markPaidAsk } });
