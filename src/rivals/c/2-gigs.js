// Version C, the queue's cards about gigs: what an imported pile still needs (who played, paid or not, the client, the pay),
// inquiries to answer, upcoming gigs with no time or place, and calendar events to sort. Alike gigs are asked about once.
// Kept on a gig while it's in the pile: g.got = { who, paid } (answered, though the answer leaves no other trace) and
// g.odd = { client, who, pay }: 1 = asked by name instead of all at once, 2 = asked on its own. Both go when the gig is done.
const rc_simple = () => D.settings.level === "simple";
// Which questions there are at all. Drummer Mode: when, where and the pay, nothing else.
const rc_asks = k => k === "client" ? !rc_simple() && !trackOff("askClient") : k === "who" ? !rc_simple() && !trackOff("askWho") : k === "paid" ? !trackOff("askPaid") : k === "pay" ? !trackOff("askPay") : true;
// What a gig still needs. raw = also what's put off to another day.
function rc_missing(g, raw) {
  if (g.later || !counts(g)) return [];
  const s = g.skip || {}, got = g.got || {}, past = g.date < today(), out = [];
  if (g.needsInfo && !got.who && !s.who) out.push("who");
  if (g.needsInfo && past && !got.paid && !s.paid) out.push("paid");
  if (!g.clientId && !s.client) out.push("client");
  if (!g.pay && !s.pay) out.push("pay");
  return out.filter(k => rc_asks(k) && (raw || !rc_waiting(k + ":" + g.id)));
}
// A gig with nothing left to ask is a normal gig. Runs after every answer.
function rc_settle() {
  D.gigs.forEach(g => {
    if (!g.needsInfo && !g.odd && !g.got || rc_missing(g, true).length) return;
    delete g.needsInfo; delete g.bsplit; delete g.odd; delete g.got;
  });
}
// Sets of gigs that look alike (same name and place, or close to it), biggest first. Asked by name once, compared by name once.
function rc_sets(gs) {
  const by = {}; gs.forEach(g => { const k = normTitle(g.title) + "|" + (g.venueId || "") + "|" + (g.aiGroup || "") + "|" + (g.bsplit || 0); (by[k] = by[k] || []).push(g); });
  const l = Object.values(by), tk = l.map(x => tokens(x[0])), par = l.map((_, i) => i), root = i => par[i] === i ? i : (par[i] = root(par[i]));
  if (l.length < 250) for (let i = 0; i < l.length; i++) for (let j = i + 1; j < l.length; j++) if (root(i) !== root(j) && alike(l[i][0], l[j][0], tk[i], tk[j])) par[root(i)] = root(j);
  const m = {}; l.forEach((x, i) => (m[root(i)] = m[root(i)] || []).push(...x));
  return Object.values(m).map(x => x.sort((a, b) => a.date.localeCompare(b.date))).sort((a, b) => b.length - a.length || a[0].date.localeCompare(b[0].date));
}
const rc_n = (n, one = "this gig", many = "gigs") => n === 1 ? one : `these ${n} ${many}`;
const rc_odd = (gs, k, v) => gs.forEach(g => { g.odd = { ...(g.odd || {}), [k]: v }; });
const rc_got = (gs, k) => gs.forEach(g => { g.got = { ...(g.got || {}), [k]: true }; });
// "Doesn't matter" for just these: g.skip as ever, and g.said so the list in Options knows you said so (old blanks aren't in it).
const rc_skip = (gs, k) => gs.forEach(g => { g.skip = { ...(g.skip || {}), [k]: true }; g.said = { ...(g.said || {}), [k]: true }; });
const rc_ids = gs => gs.map(g => g.id);
const rc_keys = (gs, k) => gs.map(g => k + ":" + g.id);
const rc_t = g => esc(g.title || "Untitled gig");

function rc_gigCards() {
  const all = VG().map(g => ({ g, m: rc_missing(g) })).filter(x => x.m.length), need = k => all.filter(x => x.m.includes(k)).map(x => x.g), C = [];
  const split = (k, l) => { const own = l.filter(g => g.odd && g.odd[k] === 2), rest = l.filter(g => !(g.odd && g.odd[k] === 2)); return [...rc_sets(rest), ...own.map(g => [g])]; };
  // Who played: once for the whole pile, unless it varied.
  const who = need("who"), w0 = who.filter(g => !(g.odd && g.odd.who));
  if (w0.length) C.push(rc_whoCard(w0, 49));
  split("who", who.filter(g => g.odd && g.odd.who)).forEach((l, i) => C.push(rc_whoCard(l, 48.5 - i / 1000)));
  const paid = need("paid"); if (paid.length) C.push(rc_paidCard(paid.sort((a, b) => b.date.localeCompare(a.date))));
  // Client and pay, a set at a time, so every two answers finish a set. The one-offs come last, in one go.
  const key = l => l[0].id, order = {}; rc_sets(all.map(x => x.g)).forEach((l, i) => l.forEach(g => order[g.id] = i));
  [["client", rc_clientCard, rc_clientsCard, .5], ["pay", rc_payCard, rc_paysCard, 0]].forEach(([k, one, many, up]) => {
    const l = split(k, need(k)), solo = l.filter(x => x.length === 1 && !(x[0].odd && x[0].odd[k] === 2)), bulk = solo.length >= 3 && !(k === "pay" && solo.length < 3);
    l.filter(x => !bulk || !solo.includes(x)).forEach(x => C.push(one(x, 40 + up / 100 - (order[key(x)] || 0) / 50)));
    if (bulk) C.push(many(solo.map(x => x[0]).sort((a, b) => b.date.localeCompare(a.date)), 12 + up));
  });
  return C;
}
const rc_about = l => ({ area: "gigs", ids: rc_ids(l), name: rc_t(l[0]), line: rc_span(l) });

// ---- Who played
function rc_whoCard(l, pri) {
  const all = !(l[0].odd && l[0].odd.who), n = l.length, sets = all ? rc_sets(l).length : 1, up = l.every(g => g.date >= today());
  const put = act => { l.forEach(g => { if (g.act !== act) g.lineupId = ""; g.act = act; g.payouts = rulePayouts(g) || []; }); rc_got(l, "who"); };
  const near = D.bands.slice().sort((a, b) => VG().filter(g => g.act === b.id).length - VG().filter(g => g.act === a.id).length), show = near.slice(0, 2);
  return { pick: { act: put }, k: "who:" + l[0].id, pri, ...(all && sets > 1 ? { area: "gigs", ids: rc_ids(l), name: `${n} gigs from your calendar`, line: `${fshort(l.slice().sort((a, b) => a.date.localeCompare(b.date))[0].date)} to ${fshort(l.slice().sort((a, b) => b.date.localeCompare(a.date))[0].date)}` } : rc_about(l)), q: up ? "Who's playing?" : all && n > 1 ? "Who played most of them?" : "Who played?",
    opts: [{ l: "Just me", main: 1, go: () => put("solo") }, ...show.map(b => ({ l: esc(b.name), go: () => put(b.id) })), { l: near.length > 2 ? "Another band" : "A band that isn't here yet", go: () => near.length > 2 ? rc_listCard("Which band?", near.map(b => [b.id, b.name]), put, { l: "+ New band", go: () => { groupWizard("rc_act"); return false; } }, put) : (groupWizard("rc_act"), false) },
      ...(n > 1 ? [{ l: "It varied", s: all && sets > 1 ? "Ask me by gig name" : "Ask me one by one", go: () => rc_odd(l, "who", all && sets > 1 ? 1 : 2) }] : [])],
    mid: RC_ACT,
    quiet: rc_q3(rc_keys(l, "who"), 5, rc_never(n, "who played", "askWho", () => rc_skip(l, "who")), rc_park(l)) };
}
// A pick that comes from a list or a pop-up instead of a button. The value is always one of our own ids.
const RC_ACT = `<select id="rc_act" hidden data-prev="__none" onchange="rc_picked('act',this.value)"><option value="__none"></option></select>`;
function rc_picked(k, v) {
  const f = rcq_on() && RCQ.card.pick && RCQ.card.pick[k]; if (!f || !v || v === "__none" || v === "solo" && k === "act") return;
  rcq_do(() => { f(v); });
}
// One more question with a list of names: the first few as buttons, the rest behind one box that opens the app's own list.
function rc_listCard(q, names, put, extra, act) {
  const few = names.length <= 6 ? names : names.slice(0, 4);
  return { ...RCQ.card, pick: { list: put, act }, q, sub: "", body: "", quiet: [], opts: [...few.map(([v, l]) => ({ l: esc(l), go: () => put(v) })), ...(extra ? [extra] : [])],
    mid: (names.length > few.length ? `<select class="in rc-sel" id="rc_list" aria-label="All of them" onchange="rc_picked('list',this.value)"><option value="">All ${names.length}, A to Z</option>${names.slice().sort((a, b) => a[1].localeCompare(b[1])).map(([v, l]) => `<option value="${v}">${esc(l)}</option>`).join("")}</select>` : "") + (act ? RC_ACT : "") };
}

// ---- Paid or not, once for everything that already happened
function rc_markPaid(g) {
  g.payments = (g.payments || []).filter(p => p.note !== "Imported"); const left = (+g.pay || 0) - paidTotal(g);
  if (left > 0) g.payments.push({ amount: left, method: "Unknown", date: g.date, note: "Imported" });
  g.status = "paid";
}
function rc_paidCard(l) {
  const n = l.length;
  const yes = () => { l.forEach(rc_markPaid); rc_got(l, "paid"); };
  return { k: "paid:" + l[0].id, pri: 48, area: "gigs", ids: rc_ids(l), name: n === 1 ? rc_t(l[0]) : `${n} gigs you've played`, line: n === 1 ? rc_span(l) : `Up to ${fshort(l[0].date)}`, q: n === 1 ? "Did you get paid?" : "Were you paid for them?",
    opts: n === 1 ? [{ l: "Yes", main: 1, go: yes }, { l: "Not yet", go: () => rc_got(l, "paid") }] : [{ l: "Yes, all of them", main: 1, go: yes }, { l: "Someone still owes me", s: "Tick which ones", go: () => rc_tickCard(l, "Which ones aren't paid yet?", "The rest are paid", ids => { l.forEach(g => ids.has(g.id) || rc_markPaid(g)); rc_got(l, "paid"); }) }, { l: "None of them yet", go: () => rc_got(l, "paid") }],
    quiet: rc_q3(rc_keys(l, "paid"), 5, rc_never(n, "who paid", "askPaid", () => rc_skip(l, "paid")), rc_park(l)) };
}
// Tick the odd ones out. 15 at a time, newest first; the ticks are kept either way.
let RC_TICK = null;   // { l, on: Set, lim }
function rc_tickCard(l, q, btn, done) {
  RC_TICK = { l, on: new Set(), lim: STEP, btn };
  return { ...RCQ.card, q, sub: "", quiet: [], mid: "", body: `<div class="rc-ticks" id="rc_ticks"></div>`, after: rc_ticks, opts: [{ l: `<span id="rc_tickl">${btn}</span>`, main: 1, go: () => { if (!RC_TICK.on.size) { toast("Tick at least one, or tap Back"); return false; } done(RC_TICK.on); } }] };
}
function rc_ticks() {
  const T = RC_TICK, show = T.l.slice(0, T.lim), left = T.l.length - show.length;
  $("#rc_ticks").innerHTML = show.map((g, i) => `<label class="check"><input type="checkbox" ${T.on.has(g.id) ? "checked" : ""} onchange="rc_tick(${i},this.checked)"><span class="grow"><span class="t1 ell">${rc_t(g)}</span><span class="t2">${rc_when(g)}</span></span>${g.pay ? `<b class="num">${money(g.pay)}</b>` : ""}</label>`).join("") + (left ? `<button type="button" class="btn2 gomore" onclick="RC_TICK.lim+=${STEP};rc_ticks()">Show ${Math.min(left, STEP)} more of ${left}</button>` : "");
}
function rc_tick(i, on) { RC_TICK.on[on ? "add" : "delete"](RC_TICK.l[i].id); }

// ---- The client
const rc_newClient = name => { const id = "c_" + uid(); D.clients.push({ id, name: nameCase(name), kind: "", city: "", contacts: [], notes: "" }); return id; };
const rc_clean = t => nameCase(String(t || "").replace(/\$\s?\d[\d,.]*/g, " ").replace(/\s+/g, " ").replace(/^[\s\-–,:]+|[\s\-–,:]+$/g, "").trim()) || "New Client";
const rc_byGigs = () => { const n = {}; D.gigs.forEach(g => n[g.clientId] = (n[g.clientId] || 0) + 1); return D.clients.slice().sort((a, b) => (n[b.id] || 0) - (n[a.id] || 0) || a.name.localeCompare(b.name)); };
const rc_setClient = (l, id) => l.forEach(g => { g.clientId = id; });
function rc_someone(l) {
  const put = id => rc_setClient(l, id), names = rc_byGigs().map(c => [c.id, c.name]);
  const c = rc_listCard(l.length === 1 ? "Who hired you?" : `Who hired you for these ${l.length}?`, names, put);
  c.mid = `<div class="f rc-type">${input("rc_newname", "", 'placeholder="Type a new name" aria-label="A new client\'s name" autocomplete="off" enterkeyhint="done" onkeydown="if(event.key===\'Enter\'&&!event.isComposing)this.blur()"')}</div>` + c.mid;
  c.opts.push({ l: "Save the new name", main: 1, go: () => { const v = val("rc_newname"); if (!v) { toast("Type a name first"); return false; } put(rc_newClient(v)); } });
  return c;
}
function rc_clientCard(l, pri) {
  const f = l[0], n = l.length, ai = (D.cal && D.cal.aiGroups || {})[f.aiGroup] || {}, m = guessGig(f), prev = D.gigs.filter(g => g.clientId && client(g.clientId) && normTitle(g.title) === normTitle(f.title)).sort((a, b) => b.date.localeCompare(a.date))[0];
  const known = prev ? client(prev.clientId) : matchIn(ai.client, D.clients) || client(m.clientId), v = venue(f.venueId), title = rc_clean(ai.client || f.title), place = v && normTitle(v.name) !== normTitle(title) ? v.name : "";
  const at = known ? null : matchIn(title, D.clients), opts = [];
  if (known) opts.push({ l: esc(known.name), main: 1, go: () => rc_setClient(l, known.id) });
  else opts.push({ l: esc(title), s: at ? "" : "New client", main: 1, go: () => rc_setClient(l, at ? at.id : rc_newClient(title)) });
  if (!known && place) { const pc = matchIn(place, D.clients); opts.push({ l: esc(place), s: pc ? "" : "New client", go: () => rc_setClient(l, pc ? pc.id : rc_newClient(place)) }); }
  opts.push({ l: "Someone else", go: () => rc_someone(l) });
  if (n > 1) opts.push({ l: "Some were different", s: "Tick the odd ones out", go: () => rc_tickCard(l, "Which ones were different?", "Next", ids => { rc_odd(l.filter(g => ids.has(g.id)), "client", 2); }) });
  return { k: "client:" + f.id, pri, ...rc_about(l), q: n === 1 ? "Who's the client?" : `Who's the client for all ${n}?`, opts,
    quiet: rc_q3(rc_keys(l, "client"), 5, rc_never(n, "clients", "askClient", () => rc_skip(l, "client")), rc_notGig(l)) };
}
const rc_notGig = l => ({ l: "Not a gig", go: () => { const ids = new Set(rc_ids(l)); l.forEach(g => { if (g.calKey) D.cal.seen[g.calKey] = "no"; }); D.gigs = D.gigs.filter(g => !ids.has(g.id)); toast(l.length === 1 ? "Taken out. Back undoes it" : `${l.length} taken out. Back undoes it`); } });
const rc_few = l => `<ul class="rc-few">${l.slice(0, 4).map(g => `<li><span class="ell">${rc_t(g)}</span><small>${fshort(g.date)}</small></li>`).join("")}${l.length > 4 ? `<li><span>and ${l.length - 4} more</span></li>` : ""}</ul>`;
function rc_clientsCard(l, pri) {
  const n = l.length;
  return { k: "clients:" + l[0].id, pri, area: "gigs", ids: rc_ids(l), secs: 12, name: `${n} one-off gigs`, line: "Different names, once each", q: "Was each one its own client?", body: rc_few(l), opts: [
    { l: "Yes, use the gig names", s: `Makes ${n} clients`, main: 1, go: () => l.forEach(g => { const k = matchIn(rc_clean(g.title), D.clients) || client(guessGig(g).clientId); g.clientId = k ? k.id : rc_newClient(rc_clean(g.title)); }) },
    { l: "One client for all of them", go: () => rc_someone(l) }, { l: "Ask me one by one", go: () => rc_odd(l, "client", 2) }],
    quiet: rc_q3(rc_keys(l, "client"), 5, rc_never(n, "clients", "askClient", () => rc_skip(l, "client"))) };
}

// ---- The pay. The amounts on the buttons are what these gigs, this client or you usually get.
function rc_setPay(g, amt) {
  g.pay = amt; delete g.cx; g.payouts = rulePayouts(g) || [];
  if (g.status === "paid" && paidTotal(g) < amt) rc_markPaid(g);
}
function rc_amounts(l) {
  const f = l[0], out = [], add = v => { v = Math.round(+v || 0); if (v > 0 && !out.includes(v)) out.push(v); }, top = gs => { const c = {}; gs.forEach(g => { if (g.pay) c[g.pay] = (c[g.pay] || 0) + 1; }); return Object.keys(c).sort((a, b) => c[b] - c[a]); };
  add(((D.cal && D.cal.aiGroups || {})[f.aiGroup] || {}).pay); top(D.gigs.filter(g => normTitle(g.title) === normTitle(f.title))).slice(0, 2).forEach(add); if (f.clientId) top(D.gigs.filter(g => g.clientId === f.clientId)).slice(0, 2).forEach(add);
  top(D.gigs.filter(g => g.act === f.act)).slice(0, 3).forEach(add); [150, 200, 300, 100, 250].forEach(add);
  return out.slice(0, 3).sort((a, b) => a - b);
}
const rc_payBox = (id, label) => `<div class="f rc-type">${moneyIn(id, "", `placeholder="Another amount" aria-label="${label}" enterkeyhint="done" onkeydown="if(event.key==='Enter'&&!event.isComposing){event.preventDefault();rcq_tap(RCQ.opts.findIndex(o=>o.save))}"`)}</div>`;
function rc_payCard(l, pri) {
  const n = l.length, up = l.every(g => g.date >= today()), b = band(l[0].act), put = v => l.forEach(g => rc_setPay(g, v));
  return { k: "pay:" + l[0].id, pri, ...rc_about(l), q: up ? n === 1 ? "What does it pay?" : "What does each one pay?" : n === 1 ? "What did it pay?" : "What did each one pay?", sub: b ? `The whole band's pay. ${esc(b.name)}'s usual split does the rest.` : "",
    opts: [...rc_amounts(l).map(v => ({ l: money(v), grid: 1, go: () => put(v) })), { l: "Save", save: 1, main: 1, go: () => { const v = num(val("rc_pay")); if (!(v > 0)) { toast("Type an amount first"); return false; } put(v); } },
      ...(n > 1 ? [{ l: "Some were different", s: "Tick the odd ones out", go: () => rc_oddPay(l) }] : [])],
    mid: rc_payBox("rc_pay", "Another amount"),
    quiet: rc_q3(rc_keys(l, "pay"), 5, rc_never(n, "the pay", "askPay", () => rc_skip(l, "pay")), rc_park(l)) };
}
// Mostly the same, a few different: the usual amount on top, then tick the odd ones and give just those their own.
function rc_oddPay(l) {
  return { ...RCQ.card, q: "What do they usually pay?", sub: "Then tick the ones that were different.", quiet: [], mid: "", body: `<div class="f rc-type">${moneyIn("rc_usual", "", 'placeholder="Usually" aria-label="The usual pay"')}</div><div class="rc-ticks">${l.map((g, i) => `<div class="rc-odd"><label><input type="checkbox" class="rc-od" data-i="${i}" onchange="rc_oddOn(${i},this.checked)" aria-label="${fshort(g.date)} was different"><span><b>${fshort(g.date)}</b><small>${g.date.slice(0, 4)}</small></span></label><span class="f rc-ob" id="rc_ob${i}">${moneyIn("rc_o" + i, "", `placeholder="Pay" aria-label="Pay on ${fshort(g.date)}"`)}</span></div>`).join("")}</div>`,
    opts: [{ l: "Save", main: 1, go: () => { const u = num(val("rc_usual")), odd = i => document.querySelector(`.rc-od[data-i="${i}"]`).checked; if (!(u > 0) && !l.every((_, i) => odd(i))) { toast("Put in the usual pay first"); return false; } l.forEach((g, i) => { const v = odd(i) ? num(val("rc_o" + i)) : u; if (v > 0) rc_setPay(g, v); else rc_skip([g], "pay"); }); } }] };
}
function rc_oddOn(i, on) { const b = $("#rc_ob" + i), e = $("#rc_o" + i); b.style.visibility = on ? "visible" : "hidden"; if (on && !e.value) e.value = val("rc_usual"); }
function rc_paysCard(l, pri) {
  const cut = l.slice(0, 8), n = cut.length;
  return { k: "pays:" + l[0].id, pri, area: "gigs", ids: rc_ids(cut), secs: 20, name: l.length > n ? `${n} of ${l.length} one-off gigs` : `${n} one-off gigs`, line: "Different names, once each", q: "What did these pay?", sub: "Fill in the ones you remember.",
    body: `<div class="rc-ticks">${cut.map((g, i) => `<label class="rc-odd"><span class="rc-on"><b class="ell">${rc_t(g)}</b><small>${rc_when(g)}</small></span><span class="f rc-ob" style="visibility:visible">${moneyIn("rc_p" + i, "", `placeholder="Pay" aria-label="Pay, ${fshort(g.date)}"`)}</span></label>`).join("")}</div>`,
    opts: [{ l: "Save", main: 1, go: () => { let k = 0; cut.forEach((g, i) => { const v = num(val("rc_p" + i)); if (v > 0) { rc_setPay(g, v); k++; } }); if (!k) { toast("Fill in at least one, or tap Don't know yet"); return false; } cut.forEach(g => { if (!g.pay) rc_wait("pay:" + g.id, 5); }); } },
      { l: "They all paid the same", go: () => { const c = rc_payCard(cut, 0); c.name = `${n} one-off gigs`; c.line = "All the same"; c.q = "What did they each pay?"; c.sub = ""; c.opts = c.opts.filter(o => o.grid || o.save); c.quiet = []; return c; } }],
    quiet: rc_q3(rc_keys(cut, "pay"), 5, rc_never(n, "the pay", "askPay", () => rc_skip(cut, "pay")), rc_park(cut)) };
}

// ---- Before you leave the house: inquiries, and upcoming gigs with no time or no place (the next 30 days)
function rc_showCards() {
  const t = today(), C = [], soon = VG().filter(g => g.date >= t && !g.later && g.status !== "cancelled").sort((a, b) => a.date.localeCompare(b.date));
  soon.forEach(g => {
    const d = diff(g.date, t), c = client(g.clientId), about = { area: "gigs", ids: [g.id], name: rc_t(g), line: `${rc_when(g)}${c && normTitle(c.name) !== normTitle(g.title) ? ", for " + esc(c.name) : ""}`, amt: g.pay ? money(g.pay) : "" };
    if (g.status === "inquiry" && !rc_waiting("inq:" + g.id)) C.push({ k: "inq:" + g.id, pri: 80 - d / 10, ...about, q: "They asked. Is it on?", opts: [
      { l: "Yes, it's booked", main: 1, go: () => { g.status = "booked"; } }, { l: "Still talking", s: "Ask me again in a week", go: () => rc_wait("inq:" + g.id, 7) }, { l: "No, it fell through", go: () => { g.status = "cancelled"; } }, { l: "Go to the gig", go: () => { rcq_close(); openGig(g.id); return false; } }] });
    if (g.status === "inquiry" || d > 30) return;
    if (!g.start && !rc_waiting("when:" + g.id) && !(g.skip || {}).when) C.push({ k: "when:" + g.id, pri: 78 - d / 10, ...about, q: "What time do you start?", opts: [...["18:00", "19:00", "20:00"].map(h => ({ l: ftime(h), grid: 1, go: () => { g.start = h; } })), { l: "Save", main: 1, save: 1, go: () => { const v = val("rc_time"); if (!v) { toast("Pick a time first"); return false; } g.start = v; } }],
      mid: `<div class="f rc-type"><input class="in" type="time" id="rc_time" aria-label="Another time"></div>`, quiet: rc_q3(["when:" + g.id], 3, { l: "Doesn't matter", go: () => rc_skip([g], "when") }) });
    if (!g.venueId && !g.address && !(g.skip || {}).venue && !rc_waiting("where:" + g.id)) { const vs = D.venues.slice(0, 40).map(v => [v.id, v.name]), put = id => { g.venueId = id; g.roomId = ""; };
      C.push({ k: "where:" + g.id, pri: 77 - d / 10, ...about, q: "Where is it?", ...rc_where(g, vs, put), quiet: rc_q3(["where:" + g.id], 3, { l: "Doesn't matter", go: () => rc_skip([g], "venue") }) }); }
  });
  return C;
}
function rc_where(g, vs, put) {
  return { pick: { where: put }, mid: `<div class="f rc-type">${input("rc_place", "", 'placeholder="Name or address" aria-label="Where it is" autocomplete="off" enterkeyhint="done" onkeydown="if(event.key===\'Enter\'&&!event.isComposing)this.blur()"')}</div>${vs.length ? `<select class="in rc-sel" id="rc_vens" aria-label="A place you've played" onchange="rc_picked('where',this.value)"><option value="">A place you've played</option>${vs.map(([v, l]) => `<option value="${v}">${esc(l)}</option>`).join("")}</select>` : ""}`,
    opts: [{ l: "Save", main: 1, go: () => { const v = val("rc_place"); if (!v) { toast("Type where it is first"); return false; } const L = splitLocation(v), have = matchIn(L.name, D.venues); if (have) return void put(have.id); const x = newVenue({ name: L.name, address: L.address || "" }); D.venues.push(x); put(x.id); } }] };
}

// ---- Calendar events: gig or not, one kind at a time
function rc_calCards() {
  if (!CALQ || !CALQ.length) return [];
  const by = {}; CALQ.forEach(e => { const k = kindKey(e); (by[k] = by[k] || []).push(e); });
  return Object.values(by).filter(l => !rc_waiting("cal:" + l[0].key)).map((l, i) => { const e = l[0], n = l.length, off = () => { const s = new Set(l); CALQ = CALQ.filter(x => !s.has(x)); };
    return { k: "cal:" + e.key, pri: 60 - i / 100, area: "cal", n, name: esc(e.title), line: n === 1 ? `${fdate(e.date)}${e.start ? ", " + ftime(e.start) : ""}` : `${n} dates, ${fshort(l[0].date)} to ${fshort(l[n - 1].date)}`, q: "Is this a gig?", sub: e.location ? esc(e.location.split("\n").join(", ")) : "",
      opts: [{ l: "Yes", main: 1, go: () => { l.forEach(x => { D.cal.seen[x.key] = "gig"; addCalGig(x, "solo"); }); off(); } }, { l: "No", go: () => { l.forEach(x => { D.cal.seen[x.key] = "no"; }); off(); } }, ...(n > 1 ? [{ l: "Some of them", go: () => { rcq_close(); calSort(); return false; } }] : [])],
      quiet: rc_q3(["cal:" + e.key], 5) }; });
}
// Every way into "fill in the details" (after an import, a gig page's banner, today's rows) lands in the queue.
function rc_batchFill() { closeSheet(); document.querySelectorAll(".toast").forEach(x => x.remove()); const L = rc_left("gigs"); if (L.cards.length) return rcq_open("gigs"); toast("All details filled in"); sortLeave(); }
piece("c", "import", { label: "Asked once", note: "Imported gigs: who played, paid or not, the client and the pay, each asked once for all the gigs alike.", fns: { batchFill: rc_batchFill }, needs: ["more"] });
