// The swipe engine (gig card and the lists under a switch bar), the date wheel and switch bars. One finger owns a swipe; redraws wait until it lifts.
// Wheels. slots: [{p (position, -2…2), top, main, color, on (tap)}]. The middle one (p 0) sits in the white window.
function wheel(id, kind, slots, sm) {
  return `<div class="wheel${sm ? " sm" : ""}" id="${id}" data-sw="${kind}"><div class="w-win"></div><div class="w-track">${slots.map(x => `<button class="w-s${x.p ? "" : " c"}" data-p="${x.p}" style="left:${(x.p + 1) * 33.3333}%" ${x.p && x.on ? `onclick="${x.on}"` : 'tabindex="-1"'}>${x.top ? `<small>${x.top}</small>` : ""}<span class="r2">${x.p === -1 ? "<i>‹</i>" : ""}<b${x.color ? ` style="color:${x.color}"` : ""}>${x.main}</b>${x.p === 1 ? "<i>›</i>" : ""}</span></button>`).join("")}</div></div>`;
}
// (Older wheel-style switch; switches now use segBar so nothing is hidden.)
function segWheel(id, items, cur, pick) {
  const i = Math.max(0, items.findIndex(x => x[0] === cur));
  return wheel(id, "seg", [-2, -1, 0, 1, 2].map(p => items[i + p] && { p, main: esc(items[i + p][1]), on: pick(items[i + p][0]) }).filter(Boolean), 1);
}
// A switch: all options visible, the white pill on the picked one. pick(k) = the JS that picks k.
const SEGLAST = {};
function segBar(id, items, cur, pick) {
  const i = Math.max(0, items.findIndex(x => x[0] === cur)), n = items.length;
  return `<div class="segbar${n > 4 ? " many" : ""}" id="${id}" data-i="${i}" data-n="${n}" style="--n:${n};--i:${i}" role="tablist"><i class="sg-hl"></i>${items.map(([k, l], j) => `<button class="${j === i ? "on" : ""}" role="tab" aria-selected="${j === i}" onclick="${pick(k)}">${esc(l)}</button>`).join("")}</div>`;
}
// After a redraw: slide each pill from where it was to where it is now; keep the picked option in view.
function segAnimate() {
  document.querySelectorAll(".segbar").forEach(b => {
    const hl = b.querySelector(".sg-hl"), i = +b.dataset.i, last = SEGLAST[b.id], on = b.querySelector(".on");
    if (b.classList.contains("many") && on) b.scrollLeft = on.offsetLeft - b.clientWidth / 2 + on.offsetWidth / 2;
    if (last != null && last !== i) { hl.style.transition = "none"; hl.style.transform = `translateX(${last * 100}%)`; void hl.offsetWidth; hl.style.transition = ""; hl.style.transform = ""; }
    SEGLAST[b.id] = i;
  });
}
// Rules that keep it solid: (1) one finger owns a swipe from start to finish (a second touch is ignored, never
// interrupts); (2) the page only redraws after that finger lifts; (3) the new card / list slides in from wherever
// the old one was, so fast swipes chain; (4) everything that moves is clipped, so the page can't get wider.
const txOf = el => { if (!el) return 0; const t = getComputedStyle(el).transform; return t && t !== "none" ? new DOMMatrixReadOnly(t).m41 : 0; };
function slideIn(el, from, dur = 260) { if (!el || !from) return; el.style.transition = "none"; el.style.transform = `translateX(${from}px)`; void el.offsetWidth; el.style.transition = `transform ${dur}ms cubic-bezier(.2,.8,.3,1)`; el.style.transform = ""; }
let SW = null;
// For news that arrives on its own (a drive time): waits until no finger is down, so nothing is redrawn under one.
// Is a finger on the screen? (Counted from the touches themselves; a count that hasn't been heard from for 3 seconds is stale.)
let FINGERS = 0, FTIME = 0, FSTART = 0;
["touchstart", "touchmove", "touchend", "touchcancel"].forEach(k => addEventListener(k, e => { FINGERS = e.touches.length; FTIME = Date.now(); if (k === "touchstart") FSTART = FTIME; }, { passive: true, capture: true }));
const fingerDown = () => FINGERS > 0 && Date.now() - FTIME < 3000;
// Draw the page again for something that arrived on its own (the online copy, the calendar, a drive time): never under a finger,
// never mid-swipe, and not while the page is still gliding. It waits, 20 seconds at most.
function renderSoon(n = 0) { n < 66 && (SW || fingerDown() || Date.now() - updTouch < 250) ? setTimeout(() => renderSoon(n + 1), 300) : render(); }
const SWX = "input,textarea,select,.chips,.swipe,.ow,.segbar,.selbar";
const swCard = z => z && (z.dataset.swc ? z.querySelector(z.dataset.swc) : z);
const swW = S => (S.kind === "gig" ? $("#hsw").offsetWidth : S.zone.offsetWidth) + S.gap;
const swCan = (S, d) => { if (S.kind === "menu" || S.kind === "card") return d > 0; if (S.kind === "gig") return !!$(d > 0 ? ".hsw-n" : ".hsw-p"); const b = $("#" + S.seg), i = b ? +b.dataset.i + d : -1; return !!b && i >= 0 && i < +b.dataset.n; };
const swTouch = (S, list) => [...list].find(t => t.identifier === S.id);
addEventListener("touchstart", e => {
  if (SW && SW.axis === "x") return;                       // a swipe is under way: other fingers don't count
  SW = null; const el = e.target; if (e.touches.length !== 1 || !el.closest) return;
  const t = e.touches[0]; if (t.clientX < 20 || t.clientX > innerWidth - 12 || el.closest(".ov,#tabs")) return;
  const z = el.closest("[data-sw]"); if (!z) return;
  const kind = z.dataset.sw; if (kind === "seg" && el.closest(SWX)) return;
  const card = kind === "gig" ? $("#hsw") : swCard(z), wh = kind === "gig" ? $("#gwheel") : null, track = wh && wh.querySelector(".w-track");
  const bar = kind === "seg" ? $("#" + z.dataset.seg) : null; if (kind === "seg" && !bar) return;
  SW = { id: t.identifier, gap: +z.dataset.gap || 28, kind, zone: z, zid: z.id, seg: z.dataset.seg, x: t.clientX, y: t.clientY, at: Date.now(), dx: 0, axis: "", card, wh, track, hl: bar && bar.querySelector(".sg-hl"), cb: txOf(card), tb: txOf(track) };
}, { passive: true });
addEventListener("touchmove", e => {
  const S = SW; if (!S) return; const t = swTouch(S, e.touches); if (!t) return;
  const dx = t.clientX - S.x, dy = t.clientY - S.y;
  if (!S.axis && Math.hypot(dx, dy) > 8) { S.axis = Math.abs(dx) > Math.abs(dy) * 1.15 ? "x" : "y"; if (S.axis === "x") { ft = null; [S.card, S.track, S.hl].forEach(x => x && (x.style.transition = "none")); } }
  if (S.axis !== "x") return;
  S.dx = S.kind === "card" ? Math.max(-120, Math.min(0, dx)) : swCan(S, dx < 0 ? 1 : -1) ? dx : dx / 3;   // a card in the Gigs list only goes left, and not far
  const W = swW(S);
  S.card.style.transform = `translateX(${S.cb + S.dx}px)`;
  if (S.track) S.track.style.transform = `translateX(${S.tb + S.dx * (S.wh.offsetWidth / 3 / W)}px)`;
  if (S.hl) S.hl.style.transform = `translateX(${(+$("#" + S.seg).dataset.i - S.dx / W) * 100}%)`;
  if (S.kind === "gig" && !S.zone.dataset.home) $("#app").style.setProperty("--swf", 1 - Math.min(1, Math.abs(S.dx) / W) * .6);
}, { passive: true });
function swEnd(e, cancel) {
  const S = SW; if (!S) return;
  if (e && swTouch(S, e.touches)) return;                  // our finger is still down (another one lifted)
  SW = null; if (S.axis !== "x") return;
  // A row you pull left for its little menu (kind "menu"): it always springs back; past 56px it says so and the page opens the menu.
  if (S.kind === "menu") { S.card.style.transition = "transform .24s cubic-bezier(.2,.8,.3,1)"; S.card.style.transform = ""; if (!cancel && S.dx < -56 && S.zone.isConnected) S.zone.dispatchEvent(new CustomEvent("swmenu", { bubbles: true })); return; }
  if (S.kind === "card") { S.card.style.transition = "transform .24s cubic-bezier(.2,.8,.3,1)"; S.card.style.transform = ""; if (!cancel && S.card.isConnected && S.dx < -45) ra_cardMenu(S.card.dataset.id); return; }
  const d = S.dx < 0 ? 1 : -1, W = swW(S), fast = Math.abs(S.dx) / Math.max(1, Date.now() - S.at) > .5;
  if (cancel || !S.card.isConnected || !swCan(S, d) || !(Math.abs(S.dx) > W / 3 || (fast && Math.abs(S.dx) > 30))) {
    [S.card, S.track, S.hl].forEach(x => { if (x) { x.style.transition = x === S.hl ? "" : "transform .24s cubic-bezier(.2,.8,.3,1)"; x.style.transform = ""; } });
    $("#app").style.removeProperty("--swf"); return;
  }
  if (S.kind === "gig") return S.zone.dataset.home ? homeStep(d, S.dx + S.cb) : gigStep(d, S.dx + S.cb);
  const bar = $("#" + S.seg), i = +bar.dataset.i;
  SEGLAST[S.seg] = i - S.dx / W;                           // the pill carries on from where your finger left it
  bar.querySelectorAll("button")[i + d].click();
  slideIn(swCard(document.getElementById(S.zid)), d * W + S.dx + S.cb);
}
// ---- Who owes you: swipe a row left and its button grows over it. Far enough (it says so) and letting go does what the button does. ----
// Two kinds of row (.ow[data-id]). The pages that ship: Got paid, which asks how. The row has data-ow and ends with OWX, a strip that
// grows in from the right edge; letting go runs rb_paid, the same as a tap on its Got paid button (.ow-go).
// The pages from before v0.58: Mark paid, written down on the spot. There .ow-b is the button itself and it's the thing that grows.
const OWX = `<span class="ow-x" aria-hidden="true"><span>${ICON.check}<i> Got paid</i></span></span>`;
let OW = null;   // { id, b, row, x, y, w0, axis, on, ask }
const owSay = (o, t) => { o.b.firstElementChild.lastChild.textContent = t; };
addEventListener("touchstart", e => {
  if (OW && OW.axis === "x") return; OW = null; const r = e.target.closest && e.target.closest(".ow:not(.paid)"); if (!r || e.touches.length !== 1) return;
  const t = e.touches[0], ask = !!r.dataset.ow, b = r.querySelector(ask ? ".ow-x" : ".ow-b"); if (!b || t.clientX < 20) return; OW = { id: t.identifier, row: r, b, x: t.clientX, y: t.clientY, w0: ask ? 0 : b.offsetWidth, axis: "", on: false, ask };
}, { passive: true });
addEventListener("touchmove", e => {
  const o = OW, t = o && [...e.touches].find(t => t.identifier === o.id); if (!t) return; const dx = o.x - t.clientX, dy = t.clientY - o.y;
  if (!o.axis && Math.hypot(dx, dy) > 8) { o.axis = Math.abs(dx) > Math.abs(dy) * 1.15 && dx > 0 ? "x" : "y"; if (o.axis === "x") { ft = null; o.b.style.transition = "none"; o.row.classList.add("go"); } }
  if (o.axis !== "x") return; const W = o.row.offsetWidth; o.b.style.width = Math.max(o.w0, Math.min(W, o.w0 + dx)) + "px";
  const on = dx > W * .3; if (on !== o.on) { o.on = on; o.row.classList.toggle("sure", on); owSay(o, on ? (o.ask ? " Let go: got paid" : " Let go: paid") : o.ask ? " Got paid" : " Mark paid"); }
}, { passive: true });
// Rows you've let go of. They're written down once no finger is on the list, so swiping one after another never redraws under you.
let OWQ = [], OWT = 0;
function owFlush(now) { clearTimeout(OWT); if (!OWQ.length) return; if (OW && now !== true) return void (OWT = setTimeout(owFlush, 120)); const l = OWQ; OWQ = []; l.forEach(id => oweSet(id, 1)); if (l.length > 1) toast(`Marked ${l.length} paid ✓`); }
addEventListener("pagehide", () => owFlush(true));
function owEnd(e, cancel) {
  const o = OW; if (!o || e && [...e.touches].some(t => t.identifier === o.id)) return; OW = null; if (o.axis !== "x") return;
  o.b.style.transition = ""; const id = o.row.dataset.id, did = !cancel && o.on && o.row.isConnected;
  if (did && !o.ask) { o.b.style.width = "100%"; owSay(o, " Paid"); o.row.classList.add("paid"); OWQ.push(id); clearTimeout(OWT); OWT = setTimeout(owFlush, 260); return; }
  o.b.style.width = ""; o.row.classList.remove("go", "sure"); owSay(o, o.ask ? " Got paid" : " Mark paid");
  if (did) rb_paid(id);   // the finger is off: "How did they pay?" opens, as it does from the button
}
addEventListener("touchend", e => owEnd(e)); addEventListener("touchcancel", () => owEnd(null, true));
addEventListener("touchend", e => swEnd(e));
addEventListener("touchcancel", e => swEnd(null, true));
