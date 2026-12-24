// The three things people open the app for after a gig: got paid, nudge, say hi. Each is one or two taps from wherever the gig or client shows.
const RB_HOW = ["Cash", "Venmo", "Check", "Zelle", "Other"];
const rb_bal = g => Math.max(0, (+g.pay || 0) - paidTotal(g));
const rb_back = g => { const s = JSON.stringify(g), id = g.id; return () => { const i = D.gigs.findIndex(x => x.id === id); if (i >= 0) D.gigs[i] = JSON.parse(s); save(); }; };
// "How did they pay?" One tap on Cash and it's done. No pay written down yet: it asks how much first.
function rb_paid(id) {
  const g = gig(id); if (!g) return; const bal = rb_bal(g), blank = !bal;
  pushSheet(shead("How did they pay?") + `<p class="rb-mt">${blank ? "" : `<b class="num">${money(bal)}</b> for `}${esc(g.title)}, ${fdate(g.date)}</p>` +
    (blank ? rfield("How much", moneyIn("rb_amt", "", 'placeholder="300"'), "How much did you get?") : "") +
    `<div class="rb-how">${RB_HOW.map(m => `<button type="button" class="btn2" onclick="rb_paidBy('${id}','${m}')">${m}</button>`).join("")}</div>` +
    (blank ? "" : `<button class="lnk rb-mid" onclick="closeTop();payForm('${id}')">Only part of it, or another day</button>`));
}
function rb_paidBy(id, m) {
  const g = gig(id); let bal = rb_bal(g); const back = rb_back(g);
  if (!bal) { if (!checkReq()) return; bal = num(val("rb_amt")); if (!(bal > 0)) return reqSay("rb_amt", "That needs to be a number"); g.pay = paidTotal(g) + bal; }
  g.payments = g.payments || []; g.payments.push({ amount: bal, method: m, date: today(), note: "" }); g.status = "paid"; delete g.nudged;
  closeSheet(); save(); rb_undo(`${money(bal)} paid${m === "Other" ? "" : m === "Check" ? " by check" : m === "Cash" ? " in cash" : " on " + m}`, back);
}
// A friendly nudge, in the phone's own Messages (or Mail). The gig remembers when.
function rb_nudge(id) {
  const g = gig(id); if (!g) return; const c = client(g.clientId), k = c && billTo(c), tel = k && phonesOf(k)[0], em = k && emailsOf(k)[0], how = payHow(), first = k && k.name ? " " + k.name.split(" ")[0] : "";
  const msg = `Hi${first}! Friendly reminder about the ${money(owed(g) || rb_bal(g))} for ${g.title} on ${fshort(g.date)}.${how ? " " + how + " works great." : ""} Thanks so much!`;
  g.nudged = today(); closeSheet(); save();
  handOff(tel || !em ? "sms" : "mail", tel || em || "", msg, `${g.title}, ${fshort(g.date)}`); toast(tel || !em ? "Your message is ready in Messages" : "Your email is ready in Mail");
}
// Say hi to a client you haven't played for in a while. Counts as being in touch today.
function rb_hi(cid) {
  const c = client(cid); if (!c) return; const p = primary(c), was = c.reached, tel = p && phonesOf(p)[0], em = p && emailsOf(p)[0];
  const msg = p && p.name ? hiText(c, p, campOf(cid)) : hiText(c, { name: "there" }, campOf(cid)).replace("Hi there!", "Hi!");
  c.reached = today(); closeSheet(); save();
  handOff(tel || !em ? "sms" : "mail", tel || em || "", msg, "Some dates?");
  rb_undo("In touch with " + c.name + " today", () => { const x = client(cid); if (x) { was ? x.reached = was : delete x.reached; } save(); });
}
// Clients it's time to check in with: the same rule as Needs you and Follow-up (campDue), so every page names the same people. Best ones first.
function rb_quiet() {
  const t = today();
  return D.clients.map(c => ({ c, s: stats(c.id) })).filter(({ c, s }) => { const due = s.last && campDue(c.id, s, t); return due && !D.dismissed[due.key]; }).sort((a, b) => a.s.last.slice(0, 7).localeCompare(b.s.last.slice(0, 7)) || b.s.countAll - a.s.countAll);   // quiet the longest first (by month); among those, whoever booked you most
}
const rb_ago = d => { const n = diff(today(), d); return n < 1 ? "today" : n === 1 ? "yesterday" : n < 14 ? `${n} days ago` : n < 60 ? `${Math.round(n / 7)} weeks ago` : n < 700 ? `${Math.round(n / 30.4)} months ago` : `${Math.round(n / 365)} years ago`; };
const rb_quietRow = ({ c, s }) => `<div class="row rb-q"><button class="row-in grow" onclick="openPeople('client','${c.id}')"><span class="grow"><span class="t1 ell">${esc(c.name)}</span><span class="t2 ell">Last gig ${rb_ago(s.last)}${s.countAll > 1 ? ` · ${s.countAll} gigs so far` : ""}</span></span></button><button class="btn sm" onclick="rb_hi('${c.id}')">Say hi</button></div>`;
// Someone who owes you: who, how much, how long, and the two things you can do about it.
function rb_oweRow(g) {
  const c = rb_on("clients") && client(g.clientId), n = diff(today(), g.date), late = isLate(g) && rb_on("invoices") ? diff(today(), dueDate(g)) : 0;
  const when = n === 1 ? "Last night" : n < 7 ? fdate(g.date) : `${fshort(g.date)}, ${rb_ago(g.date)}`;
  return `<div class="rb-owe ow" data-id="${g.id}" data-ow="1"><button class="rb-owe-t" onclick="openGig('${g.id}')"><span class="grow"><span class="t1 ell">${esc(c ? c.name : g.title)}</span><span class="t2">${when}${late ? ` · <b class="rb-late">${plural(late, "day")} late</b>` : rb_stands(g)}</span></span><b class="num">${money(owed(g))}</b></button>
    <div class="btns"><button class="btn2" onclick="rb_nudge('${g.id}')">${g.nudged ? `${ICON.check} Nudged ${g.nudged === today() ? "today" : fshort(g.nudged)}` : `${ICON.msg} Nudge`}</button><button class="btn ow-go" onclick="rb_paid('${g.id}')">Got paid</button></div>${OWX}</div>`;
}
// Not late: say why not, so a two-month-old gig without "days late" isn't a puzzle. Only where invoices are tracked.
const rb_stands = g => !rb_on("invoices") || diff(today(), g.date) < 7 ? "" : g.invoice && g.invoice.sentAt ? ` · due ${fshort(dueDate(g))}` : g.invoice && (g.invoice.auto || g.invoice.manual) ? " · waiting on their payment" : " · no invoice sent yet";
// Late ones first, the longest overdue on top; then the newest gig.
const rb_owing = (gs = VG()) => gs.filter(g => owed(g) > 0).sort((a, b) => isLate(b) - isLate(a) || (isLate(a) ? dueDate(a).localeCompare(dueDate(b)) : b.date.localeCompare(a.date)));
// ---- Did this month beat last month? By what came in; with no pay written down, by how many gigs. ----
function rb_vs(gs = VG(), go = true) {
  const t = today(), m = t.slice(0, 7), d = pd(m + "-01"); d.setMonth(d.getMonth() - 1); const p = iso(d).slice(0, 7), nm = x => MONTHS[+x.slice(5) - 1];
  const came = x => Math.round(paysIn(gs).filter(y => y.date.slice(0, 7) === x).reduce((a, y) => a + +y.amount, 0)), n = x => gs.filter(g => counts(g) && g.date.slice(0, 7) === x).length;
  const cash = rb_on("pay") && !!(came(m) || came(p)), a = cash ? came(m) : n(m), b = cash ? came(p) : n(p), dif = Math.abs(a - b), top = Math.max(a, b, 1);
  if (!a && !b) return "";
  const say = a === b ? `${nm(m)} is even with ${nm(p)}` : cash ? `${nm(m)} is ${money(dif)} ${a > b ? "ahead of" : "behind"} ${nm(p)}` : `${nm(m)} has ${plural(dif, "gig").replace(/ /, a > b ? " more " : " fewer ")} than ${nm(p)}`;
  const bar = (x, v) => `<span class="rb-bar"><span class="t2">${x === m ? `${nm(x)} so far` : nm(x)}</span><i style="--w:${Math.max(3, Math.round(v / top * 100))}%;--mc:${MCOL[+x.slice(5) - 1]}"></i><b class="num">${cash ? money(v) : v}</b></span>`;
  return `<button class="card pad rb-vs" onclick="${go ? (cash ? `ui.moneyAct='all';openMoney('month','${m}')` : "tab('gigs')") : `go('month','${m}')`}"><span class="rb-vs-t">${say}</span>${bar(m, a)}${bar(p, b)}<span class="t2 rb-vs-n">${cash ? "What came in" : "Gigs on the calendar"}</span></button>`;
}
