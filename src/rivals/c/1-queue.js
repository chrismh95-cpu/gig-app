// Version C, "One thing at a time": the queue. Everything that needs the person comes up as one card: one question, a few
// big answers, the last one a catch-all. An answer brings the next card; the page underneath never changes.
// This part is the engine (the layer, the cards, Back = undo, Later). Which cards there are: 2-gigs.js and 3-money.js.
//
// A CARD: { k, area, n, name, line, amt, q, body, opts, quiet, big }
//   area  "gigs" | "money" | "people" | "cal": the color of its top           n  how many things it settles
//   name, line, amt  what it's about (top of the card)                        q  the question
//   opts  the answers: [{ l, s, main, grid, go }]    quiet  the small ones underneath: Don't know yet, Doesn't matter…
//   go()  does it. Returns nothing = answered, next card · a card = one more question first · false = stay here
// Handlers only ever carry an answer's number, never any text (names can come from a calendar).
let RCQ = null;   // { scope, done, total, hist: [saved copies for Back], subs: [cards on top of the card], card, opts, start }
const RC_AREA = { gigs: "gigs", money: "money", people: "people", cal: "more" };
const RC_SEC = 8;   // seconds a card takes, for "about 2 minutes"

// ---- "Ask me another day". D.wait = { "pay:<gig id>": "2026-12-26" }: quiet until that day. Forgotten once it has passed.
const rc_waiting = k => !!(D.wait && D.wait[k] && D.wait[k] > today());
function rc_wait(k, days) { D.wait = D.wait || {}; D.wait[k] = addD(today(), days); }
function rc_waitTidy() { const t = today(); if (D.wait) Object.keys(D.wait).forEach(k => { if (D.wait[k] <= t) delete D.wait[k]; }); }

// ---- The cards that are open right now, most pressing first. scope = "all", "gigs", "money", "people", or one client's money: "owe:<id>".
function rc_cards(scope = "all") {
  const one = scope.includes(":"), want = a => scope === "all" || scope === a;
  let l = [];
  if (one) return [...rc_moneyCards(), ...rc_peopleCards()].filter(c => c.k === scope);
  if (want("money")) l.push(...rc_moneyCards());
  if (want("gigs")) l.push(...rc_showCards(), ...rc_calCards(), ...rc_gigCards());
  if (want("people")) l.push(...rc_peopleCards());
  return l.sort((a, b) => b.pri - a.pri);
}
// What's left, in things (a card about 31 gigs that need a client is 31 things, once), and how long the cards take.
function rc_left(scope = "all") {
  const cards = rc_cards(scope), g = new Set(); let n = 0;
  cards.forEach(c => c.ids ? c.ids.forEach(i => g.add(i)) : n += c.n || 1);
  return { cards, n: n + g.size, gigs: g.size, secs: cards.reduce((a, c) => a + (c.secs || RC_SEC), 0) };
}
const rc_time = s => s < 45 ? "under a minute" : s < 90 ? "about a minute" : `about ${Math.round(s / 60)} minutes`;

// ---- The layer. It takes the wizard's place on the page (#wiz), so everything that already knows about that one
// (nothing scrolls behind, the page underneath can't be reached, what happens while typing) holds here too.
function rcq_layer(cls = "") {
  closeSheet(); wizClose(); const el = document.createElement("div"); el.id = "wiz"; el.className = "wiz rcq " + cls; el.setAttribute("role", "dialog"); el.setAttribute("aria-modal", "true"); el.setAttribute("aria-labelledby", "rc_q");
  document.body.appendChild(el); layersInert(); el.addEventListener("touchmove", stayPut, { passive: false });
}
function rcq_open(scope = "all") {
  rc_waitTidy(); const L = rc_left(scope); if (!L.cards.length) { closeSheet(); return toast("Nothing waiting on you"); }
  rcq_layer();
  RCQ = { scope, done: 0, total: L.n, hist: [], subs: [], did: 0 };
  rcq_next();
}
const rcq_on = () => !!(RCQ && $("#wiz.rcq"));
function rcq_close() { if (RCQ && RCQ.away) { const f = RCQ.away; RCQ.away = null; return f(); } RCQ = null; wizClose(); render(); }
// The next card, worked out fresh from the data: whatever an answer settled is simply no longer in the list.
function rcq_next(back) {
  if (!rcq_on()) return;
  if (RCQ.solo) { const say = RCQ.say; rcq_close(); if (say) toast(say); return; }
  if (RCQ.flow) return rcq_step(1);
  const L = rc_left(RCQ.scope); RCQ.subs = [];
  RCQ.total = Math.max(RCQ.total, L.n); RCQ.done = RCQ.total - L.n; RCQ.secs = L.secs; RCQ.more = L.cards.length;
  rcq_draw(L.cards[0] || rcq_end(), back);
}
function rcq_end() {
  const n = RCQ.total, w = Object.keys(D.wait || {}).length, rest = RCQ.scope === "all" ? 0 : rc_left("all").n;
  return { end: true, area: "gigs", q: "That's everything", line: RCQ.did ? `${plural(n, RCQ.scope === "gigs" ? "gig" : "thing")} sorted.${w ? " What you didn't know, I'll ask again in a few days." : ""}` : "",
    opts: [...(rest ? [{ l: `Keep going, ${rest} more`, main: 1, go: () => { RCQ.scope = "all"; RCQ.total = rc_left("all").n; RCQ.did = 0; rcq_next(); return false; } }] : []), { l: "Done", main: !rest, go: () => { rcq_close(); return false; } }] };
}
function rcq_draw(c, back) {
  RCQ.card = c; RCQ.opts = [...(c.opts || []), ...(c.quiet || [])];
  if (document.activeElement && document.activeElement.blur) document.activeElement.blur();
  const big = c.opts || [], btn = (o, i) => `<button type="button" class="${o.main ? "btn" : "btn2"} rc-a${o.s ? " two" : ""}" data-a="${i}" onclick="rcq_tap(${i})"><span>${o.l}</span>${o.s ? `<small>${o.s}</small>` : ""}</button>`;
  const grid = big.map((o, i) => [o, i]).filter(([o]) => o.grid), g2 = grid.some(([o]) => o.grid === 2), rows = big.map((o, i) => [o, i]).filter(([o]) => !o.grid);
  const pct = c.end ? 1 : RCQ.flow ? RCQ.at / RCQ.flow.length : RCQ.did / (RCQ.did + Math.max(1, RCQ.more || 1)), undo = RCQ.subs.length || RCQ.hist.length;
  $("#wiz").innerHTML = `<div class="wz-top"><button class="back" id="rc_back" onclick="rcq_back()" style="${undo && !c.end ? "" : "visibility:hidden"}">${ICON.back} Back</button><span class="rc-prog"><b>${c.end || RCQ.solo ? "" : RCQ.flow ? `${RCQ.at + 1} of ${RCQ.total}` : `${RCQ.done} of ${RCQ.total} sorted`}</b>${c.end || RCQ.solo || RCQ.flow ? "" : `<small>${rc_time(RCQ.secs)} left</small>`}</span><button class="back" id="rc_later" onclick="rcq_close()">${c.end ? "" : RCQ.solo ? "Close" : "Later"}</button>${RCQ.solo ? "" : `<i class="rc-bar" style="--p:${pct}"></i>`}</div>
    <div class="wz-body rc-body" id="wz_body"><div class="rc-card ${back ? "bk" : "fw"}${c.end ? " end" : ""}${RCQ.more > 1 && !c.end ? " m1" : ""}${RCQ.more > 2 && !c.end ? " m2" : ""}" data-c="${RC_AREA[c.area] || "home"}">
      ${c.end ? `<div class="rc-ok">${ICON.check}</div>` : `<div class="rc-top"><span class="grow"><b>${c.name || ""}</b>${c.line ? `<small>${c.line}</small>` : ""}</span>${c.amt ? `<strong class="num">${c.amt}</strong>` : ""}</div>`}
      <h1 id="rc_q" tabindex="-1">${c.q}</h1>${c.end && c.line ? `<p class="rc-sub">${c.line}</p>` : ""}${c.sub ? `<p class="rc-sub">${c.sub}</p>` : ""}${c.body || ""}
      <div class="rc-ans">${grid.length ? `<div class="rc-grid${g2 ? " g2" : ""}">${grid.map(([o, i]) => btn(o, i)).join("")}</div>` : ""}${c.mid || ""}${rows.map(([o, i]) => btn(o, i)).join("")}
      ${(c.quiet || []).length ? `<div class="rc-quiet">${c.quiet.map((o, i) => `<button type="button" class="lnk" data-a="${big.length + i}" onclick="rcq_tap(${big.length + i})">${o.l}</button>`).join("")}</div>` : ""}</div></div></div>`;
  // A second tap meant for the card that just left never lands on this one.
  const el = $(".rc-card"); el.classList.add("hold"); setTimeout(() => el.classList.remove("hold"), 240);
  $("#rc_q").focus({ preventScroll: true }); if (c.after) c.after();
}
function rcq_tap(i) {
  const o = RCQ && RCQ.opts[i]; if (!o || $(".rc-card.hold")) return;
  rcq_do(o.go);
}
function rcq_do(go) {
  const was = { d: JSON.stringify(D), q: CALQ && CALQ.slice(), at: RCQ.at }, r = go();
  if (r === false || !rcq_on()) return;
  if (r && r.q) { RCQ.subs.push(RCQ.card); return rcq_draw(r); }
  RCQ.hist.push(was); if (RCQ.hist.length > 30) RCQ.hist.shift(); RCQ.did++;
  rc_settle(); save(); rcq_next();
}
// Back: out of a follow-up question, or undo the last answer.
function rcq_back() {
  if (RCQ.subs.length) return rcq_draw(RCQ.subs.pop(), true);
  const was = RCQ.hist.pop(); if (!was) return;
  D = JSON.parse(was.d); CALQ = was.q; save(); RCQ.did--;
  if (RCQ.flow) { RCQ.at = was.at; return rcq_step(0); }
  rcq_next(true);
}
// A fixed row of questions (the setup): RCQ.flow = [() → a card, or null to leave it out], RCQ.at = which one.
function rcq_step(d) {
  RCQ.subs = []; let c = null; for (RCQ.at += d; RCQ.at >= 0 && RCQ.at < RCQ.flow.length && !(c = RCQ.flow[RCQ.at]()); RCQ.at += d || 1);
  if (!c) return RCQ.finish();
  RCQ.done = RCQ.at; RCQ.total = RCQ.flow.length; RCQ.more = RCQ.flow.length - RCQ.at; if (RCQ.keep) RCQ.keep(RCQ.at); rcq_draw(c, d <= 0);
}
// Something outside the queue did the job (a pop-up that was opened from a card): take the next card if this one is settled.
function rcq_seen() {
  if (!rcq_on() || $("#sheet").innerHTML || !RCQ.card.k) return; const c = RCQ.card;
  if (!(c.live ? c.live() : rc_cards("all").some(x => x.k === c.k))) rcq_next();
}

// ---- The answers every card shares
const rc_q3 = (keys, days, off, third) => [{ l: "Don't know yet", go: () => { keys.forEach(k => rc_wait(k, days)); } }, ...(off ? [off] : []), ...(third ? [third] : [])];
// "Doesn't matter": for these, or for good. Either way it's listed in Options and comes back in one tap.
// what = "who the client is", key = the switch in D.settings.off, one() = stop for just these.
const rc_never = (n, what, key, one, thing = "gig") => ({ l: "Doesn't matter", go: () => ({ ...RCQ.card, quiet: [], mid: "", body: "", sub: "You can turn this back on in Options.", q: `Stop asking about ${what}?`, opts: [
  { l: n === 1 ? `Just this ${thing}` : `Just these ${n} ${thing}s`, main: 1, go: one }, { l: "Never ask me again", s: `For every ${thing}, new ones too`, go: () => { D.settings.off = { ...(D.settings.off || {}), [key]: true }; } }] }) });
const rc_park = gs => ({ l: "It's complicated", go: () => { gs.forEach(g => { g.later = "details"; }); toast(gs.length === 1 ? "Set aside. It's in Needs you" : `${gs.length} set aside. They're in Needs you`); } });
const rc_when = g => `${DOW[pd(g.date).getDay()]}, ${fshort(g.date)}${g.date.slice(0, 4) !== today().slice(0, 4) ? " " + g.date.slice(0, 4) : ""}`;
const rc_span = l => l.length === 1 ? rc_when(l[0]) : `${l.length} gigs, ${fshort(l[0].date)} to ${fshort(l[l.length - 1].date)}`;
VHOOKS.push(() => { if (rcq_on()) setTimeout(rcq_seen, 60); });
