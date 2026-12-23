// Home: the next gig on the dark, readable from the music stand (A's card, with the start time labelled), then only what's yours
// (B's parts: just played, who owes you, coming up, needs you, the month, been a while). The order is fixed and every part is short.
const fk_cl = () => rb_simple() ? "Booked by" : "Client";
// The gig on the dark. top = the first row (Home's buttons, or nothing on a gig's own page). edit = taps change it instead of opening it.
function fk_stage(g, top, edit) {
  const pay = rb_on("pay"), th = takeHome(g), split = payoutTotal(g) > 0, bd = rb_on("bands") && band(g.act), off = g.status === "cancelled", done = ra_played(g), dm = done || off || !(g.loadIn || g.start) ? null : driveKnown(g), w = ra_where(g), a0 = addressOf(g) || "", a = w && a0.toLowerCase().startsWith(w.toLowerCase()) ? a0.slice(w.length).replace(/^[\s,]+/, "") : a0;
  // When to leave and when to be there, earliest first. Each piece stays whole when the line wraps.
  const pre = [g.call && [g.call, `Be there ${ftime(g.call)}`], g.loadIn && [g.loadIn, `Load-in ${ftime(g.loadIn)}`]].filter(Boolean).sort((x, y) => x[0].localeCompare(y[0])).map(x => x[1]);
  const low = done ? [] : [dm != null && `Leave by ${ftime(minus(g.loadIn || g.start, Math.ceil((dm + 10) / 5) * 5))}`, ...pre, g.end && `Done by ${ftime(g.end)}`].filter(Boolean), go = k => edit ? `gigEdit('${g.id}','${k}')` : `openGig('${g.id}')`;
  const lab = off ? "Cancelled" : done || g.date === today() && g.start <= ra_now() ? "Started" : "Starts";
  /* Which band, and which lineup: on the gig's own page, and on Home when you have more than one band to tell apart. */
  const lu = bd && lineup(g), who = bd && (edit || D.bands.filter(b => D.gigs.some(x => x.act === b.id)).length > 1) && plain(bd.name) !== plain(g.title) && plain(bd.name) !== plain(w || "") ? bd.name + (lu && lu.name ? " · " + lu.name : "") : "";
  return `${top}<button type="button" class="ra-big" onclick="${go("when")}"><span class="ra-date">${ra_date(g)}</span>
    <span class="ra-time num">${g.start ? `<em class="fk-lab">${lab}</em>${ra_t(g.start)}` : off ? "Cancelled" : done ? "No time" : "No time yet"}</span>
    <span class="ra-place">${esc(w || g.title)}</span>${w && plain(w) !== plain(g.title) ? `<span class="ra-sub">${esc(g.title)}</span>` : ""}${who ? `<span class="ra-sub fk-who">${esc(who)}</span>` : ""}${a && !done && plain(a) !== plain(w) ? `<span class="ra-sub">${esc(a)}</span>` : ""}${low.length ? `<span class="ra-low"><span class="fk-lps">${low.map(x => `<span class="fk-lp"><i></i>${x}</span>`).join("")}</span></span>` : ""}</button>
    <div class="ra-foot fk-foot">${off ? "" : (pay && (+g.pay || th) ? `<button type="button" class="ra-pay" onclick="${go("pay")}"><b class="num">${money(th)}</b><span>${split ? `your take-home${+g.pay && +g.pay !== th ? ` of ${money(g.pay)}` : ""}` : bd && +g.pay ? "band pay" : "for you"}</span></button>` : pay && edit && !(g.skip && g.skip.pay) ? `<button type="button" class="ra-pay fk-nopay" onclick="gigEdit('${g.id}','pay')">+ Add the pay</button>` : "<span></span>") + (done ? "" : ra_dir(g))}</div>`;
}
// The one question a gig asks. Cash, Venmo or Check is one tap (with an Undo); anything else is behind "Not yet".
function fk_ask(g, bare) {
  const k = ra_step(g), id = g.id; if (!k || k === "paid" && !rb_on("pay")) return "";
  if (k !== "paid") return ra_ask(g);
  return `<div class="ra-q${bare ? " fk-bare" : ""}">${bare ? "" : "<b>Got paid?</b>"}<div>${["Cash", "Venmo", "Check"].map(m => ra_b(`ra_pay('${id}','${m}')`, m)).join("")}${ra_b(`fk_notyet('${id}')`, "Not yet", "lnk ra-no")}</div></div>`;
}
function fk_notyet(id) {
  const g = gig(id), c = client(g.clientId), row = (fn, t, s) => `<button class="row" onclick="${fn}"><div class="grow"><div class="t1">${t}</div>${s ? `<div class="t2">${s}</div>` : ""}</div>${ICON.chev}</button>`;
  pushSheet(shead(`${money(ra_left(g))} for ${esc(g.title)}`) + `<div class="card">` +
    row(`rb_nudge('${id}')`, `Nudge ${c && rb_on("clients") ? esc(c.name) : "them"}`, g.nudged ? `Last nudge ${fshort(g.nudged)}` : "The words are ready in Messages, you press send") +
    row(`closeSheet();rb_paid('${id}')`, "Paid another way", "Zelle, or something else") +
    row(`closeSheet();fk_partPay('${id}')`, "Only part of it came in", "") +
    (rb_on("invoices") ? row(`closeSheet();quickInvoice('${id}')`, g.invoice && g.invoice.sentAt ? "Send the invoice again" : "Send an invoice", "") : "") + `</div>`);
}
// Part of the money: the same pop-up as any payment, but the amount is yours to type.
function fk_partPay(id) { payForm(id); const e = $("#p_amt"); if (e) { e.placeholder = "0"; e.value = ""; } const o = topLayer(); if (o) o.was = undefined; }
function fk_dontAsk(id) { const g = gig(id), back = rb_back(g); skipNeed([g], "pay"); save(); rb_undo("Not asking about the pay for this gig", back); }
// Played in the last three nights (or earlier today) and not marked paid yet.
const fk_just = () => VG().filter(g => !g.needsInfo && ra_played(g) && diff(today(), g.date) < 4 && ["booked", "invoiced"].includes(g.status) && (rb_bal(g) > 0 || !+g.pay && !(g.skip && g.skip.pay))).sort((a, b) => (b.date + b.start).localeCompare(a.date + a.start));
// Someone who owes you, on one line: who, how much, since when, and the two things you can do about it.
function fk_oweRow(g) {
  const c = rb_on("clients") && client(g.clientId), inv = rb_on("invoices"), sent = !!(g.invoice && g.invoice.sentAt), late = inv && isLate(g) ? diff(today(), dueDate(g)) : 0, wait = inv && sent && !late;
  // An invoice that isn't due yet: nothing to nudge about. No invoice yet (and you send them): that's the next thing.
  const btn = wait ? "" : inv && !sent && !(g.invoice && (g.invoice.auto || g.invoice.manual)) ? `<button type="button" class="btn2 sm" onclick="quickInvoice('${g.id}')" aria-label="Invoice for ${esc(g.title)}">Invoice</button>` : `<button type="button" class="btn2 sm" onclick="rb_nudge('${g.id}')" aria-label="Nudge about ${esc(g.title)}">${g.nudged ? ICON.check + " Nudged" : "Nudge"}</button>`;
  return `<div class="row fk-owe"><button type="button" class="fk-in grow" onclick="openGig('${g.id}')"><span class="t1 ell">${esc(c ? c.name : g.title)}</span><span class="t2 ell"><b class="num">${money(owed(g))}</b> · ${late ? `<b class="rb-late">${plural(late, "day")} late</b>` : wait ? `due ${fshort(dueDate(g))}` : "played " + rb_ago(g.date) + (inv && !sent && !(g.invoice && (g.invoice.auto || g.invoice.manual)) && diff(today(), g.date) >= 7 ? " · no invoice yet" : "")}${g.nudged ? ` · nudged ${g.nudged === today() ? "today" : fshort(g.nudged)}` : ""}</span></button>${btn}<button type="button" class="btn sm" onclick="rb_paid('${g.id}')">Got paid</button></div>`;
}
// This month against last month in one sentence (C's), on top of the last 12 months counted the very same way: your take-home by the
// night you played, paid or not (or a count of gigs, when no pay is written down). What's still booked this month is the pale top of its bar.
function fk_monthNums(act) {
  const m = rc_monthNums(act || "all"); if (m.paid && !rb_on("pay")) { m.paid = false; m.a = m.played.length; m.b = m.was.length; m.c = m.next.length; m.blank = 0; }
  return m;
}
function fk_monthHead(m) {
  const gap = Math.abs(m.a - m.b), gs = n => n === 1 ? "gig" : "gigs";
  if (!m.a && !m.b) return `${plural(m.next.length, "gig")} booked in ${m.name}${m.paid ? `, ${money(m.c)}` : ""}`;
  if (!m.paid) {   /* nothing to add up: say plainly that it's gigs being counted */
    const sf = m.c ? ` so far, with ${m.c} more booked` : "", fewer = `${m.name} has ${gap} fewer ${gs(gap)} than ${m.last}`;
    return m.a === m.b ? `${m.name} has as many gigs as ${m.last}${sf}` : m.a > m.b ? `${m.name} has ${gap} more ${gs(gap)} than ${m.last}${sf}` : m.a + m.c > m.b ? `${fewer} so far. The ${m.c} still booked ${m.c === 1 ? "puts" : "put"} it ahead` : m.a + m.c === m.b ? `${fewer} so far. The ${m.c} still booked ${m.c === 1 ? "evens" : "even"} it up` : fewer + sf;
  }
  const sf = m.c ? ` so far, with ${money(m.c)} more booked` : "";
  return m.a === m.b ? `${m.name} is even with ${m.last}${sf}` : m.a > m.b ? `${m.name} is ahead of ${m.last} by ${money(gap)}${sf}` : m.a + m.c > m.b ? `${m.name} is ${money(gap)} behind ${m.last} so far. The ${money(m.c)} still booked puts it ahead` : m.a + m.c === m.b ? `${m.name} is ${money(gap)} behind ${m.last} so far. The ${money(m.c)} still booked evens it up` : `${m.name} is behind ${m.last} by ${money(gap)}${sf}`;
}
function fk_made(gs, act) {
  const m = fk_monthNums(act); if (!m.a && !m.b && !m.c) return "";
  const t = today(), months = [], d0 = pd(t); d0.setDate(1); for (let i = 11; i >= 0; i--) { const d = new Date(d0); d.setMonth(d.getMonth() - i); months.push(iso(d).slice(0, 7)); }
  const val = l => m.paid ? Math.round(l.reduce((a, g) => a + takeHome(g), 0)) : l.length, f = v => m.paid ? money(v) : plural(v, "gig");
  // A bar is what you played that month. This month's also carries what's still booked, paler, on top.
  const per = months.map(ym => ym === m.ym ? [m.a, m.c] : [val(gs.filter(g => counts(g) && g.date.slice(0, 7) === ym)), 0]), mx = Math.max(1, ...per.map(x => x[0] + x[1])), hi = v => `height:calc((100% - 27px) * ${(v / mx).toFixed(3)})`;
  const pick = months.includes(ui.moneyMonth) ? ui.moneyMonth : "", came = ym => paysIn(gs).filter(p => p.date.slice(0, 7) === ym).reduce((a, p) => a + +p.amount, 0);
  const note = (m.paid ? "Your take-home by the night you played, paid or not." : "No pay is written down, so this counts gigs.") + (m.c ? " The pale part is still booked." : "") + (m.blank ? ` ${plural(m.blank, "gig")} ${m.blank === 1 ? "has" : "have"} no pay written down.` : "");
  return `<div class="card pad fk-mon fk-made" id="m_year"><span class="fk-mon-t">${fk_monthHead(m)}</span><div class="bars${pick ? " has" : ""}">${months.map((ym, i) => `<button class="${ym === m.ym ? "now" : ""}${ym === pick ? " on" : ""}" aria-pressed="${ym === pick}" onclick="monthTap('${ym}')" aria-label="${MON[+ym.slice(5) - 1]} ${ym.slice(0, 4)}, ${f(per[i][0])}${per[i][1] ? `, ${f(per[i][1])} more booked` : ""}">${per[i][1] ? `<i class="nx" style="${hi(per[i][1])}"></i>` : ""}<i style="${hi(per[i][0])}"></i><span>${MON[+ym.slice(5) - 1][0]}</span></button>`).join("")}</div>${pick ? monthPeek(pick, gs, came(pick)) : ""}<span class="t2 fk-mon-n">${note}</span></div>`;
}
function fk_home() {
  const t = today(), s = D.settings, pay = rb_on("pay"), nx = ra_next(), g = nx[0], same = g ? nx.filter(x => x !== g && x.date === g.date) : [];
  const head = (ttl, sm) => `<div class="ra-top${sm ? " sm" : ""}"><h1>${ttl}</h1><span>${ra_btns()}</span></div>`;
  let h = g ? night(fk_stage(g, head(ra_day(g))) + same.map(x => `<button type="button" class="ra-then" onclick="openGig('${x.id}')">Then <b>${x.start ? ftime(x.start) : ""}</b> ${esc(ra_where(x) || x.title)} ›</button>`).join("")).replace('class="nh"', `class="nh ra-stage" style="--mc:${ra_mc(g)}"`)
    : night(head(D.gigs.length ? "Nothing booked" : `Hey ${esc(s.name || "there")}`, 1));
  if (s.sample) h += `<div class="ra-made"><span>These gigs are made up.</span><button type="button" class="btn2 sm" onclick="suFromSample()">Start my own</button></div>`;
  h += setupRow();
  if (D.gigs.length && D.gigs.length < 3 && !s.sample) h += `<div class="card pad rb-quietline fk-another"><span class="grow">More gigs on the books?</span><button class="btn sm" onclick="gigForm()">Add another</button></div>`;
  if (!D.gigs.length) { const W = needsYou(); rb_fillNeeds(W); return h + firstGig() + (W.length ? `<div id="needs">${rb_head("Needs you", "", "home", "", "home:needs")}</div><div class="card">${W.map(x => rb_needRow(x)).join("")}</div>` : ""); }
  if (!g) h += `<div class="card pad rb-quietline"><span class="grow">Nothing booked ahead.</span><button class="btn sm" onclick="gigForm()">Add a gig</button></div>`;
  // Just answered: it keeps its spot until you leave the page.
  const done = RA.at === ra_here() ? Object.keys(RA.settled).map(gig).filter(Boolean) : [], fj = fk_just(), just = pay && !rb_hid("home:just") ? [...fj, ...done.filter(x => !fj.includes(x))].sort((a, b) => (b.date + b.start).localeCompare(a.date + a.start)).slice(0, 2) : [], ji = new Set(just.map(x => x.id));
  const oweAll = pay ? rb_owing() : [], owe = oweAll.filter(x => !ji.has(x.id)), shown = new Set([g, ...same].filter(Boolean).map(x => x.id)), up = VG().filter(x => x.date >= t && x.status !== "cancelled" && !shown.has(x.id) && !ji.has(x.id) && !(x.date === t && ra_played(x))).sort((a, b) => (a.date + a.start).localeCompare(b.date + b.start));
  const N = allNeeds().filter(x => x.area !== "money" && !(x.key || "").startsWith("check:") && !just.some(j => (x.key || "").split(":").includes(j.id))); rb_fillNeeds(N);
  const P = {}, d = pd(t);
  if (just.length) P.just = rb_head(just[0].date === addD(t, -1) ? "Last night" : "Just played", "", "money", "pay", "home:just") + just.map(x => `<div class="card fk-just" data-id="${x.id}"><button type="button" class="fk-in" onclick="openGig('${x.id}')"><span class="t1 ell">${ra_step(x) === "paid" || !ra_step(x) ? `<b class="fk-qn">Got paid?</b> ` : ""}${esc(x.title)}</span><span class="t2 ell">${x.date === addD(t, -1) ? "Last night" : x.date === t ? "Today" : fdate(x.date)}${x.status === "paid" ? "" : rb_bal(x) ? ` · <b class="num">${money(rb_bal(x))}</b> not in yet` : " · no pay written down"}</span></button>${fk_ask(x, true) || `<div class="ra-q fk-bare"><div>${ra_b(`rb_paid('${x.id}')`, "Yes, put it in")}${ra_b(`fk_dontAsk('${x.id}')`, "Don't ask", "lnk ra-no")}</div></div>`}</div>`).join("");
  if (owe.length && !rb_hid("home:owed")) P.owed = `<div id="owes">${rb_head("Who owes you", `<b class="num">${money(oweAll.reduce((a, x) => a + owed(x), 0))}</b>`, "money", "pay", "home:owed")}</div><div class="card">${owe.slice(0, 2).map(fk_oweRow).join("")}${oweAll.length > Math.min(2, owe.length) ? `<button class="row more" onclick="markOrigin();tab2('money');rb_at('#owes')">${oweAll.length - Math.min(2, owe.length)} more · Go to Money ›</button>` : ""}</div>`;
  if (up.length && !rb_hid("home:up")) { const m = up.filter(x => x.date.slice(0, 7) === t.slice(0, 7)).length; P.up = rb_head("Coming up", m ? `${m} more in ${MONTHS[d.getMonth()]}` : "", "gigs", "", "home:up") + gigCards(up, { n: 3, more: ["Go to Gigs ›", "tab('gigs')"] }); }
  if (N.length && !rb_hid("home:needs")) P.needs = `<div id="needs">${rb_head("Needs you", allNeeds().length > Math.min(N.length, 3) ? `<button class="back seeall" onclick="needsGo()">See all ${allNeeds().length} ›</button>` : "", "home", "", "home:needs")}</div><div class="card">${N.sort((a, b) => b.pri - a.pri || b.urg - a.urg).slice(0, 3).map(x => rb_needRow(x)).join("")}</div>`;
  const order = ["just", ...(N.some(x => x.fresh) ? ["needs"] : []), ...(rb_simple() ? ["up", "owed", "needs"] : ["owed", "needs", "up"])].filter((k, i, a) => a.indexOf(k) === i);
  return h + order.map(k => P[k] ? `<div class="rb-s fk-s" data-s="${k}">${P[k]}</div>` : "").join("");
}
