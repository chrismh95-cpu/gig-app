// Picky's walkthroughs: the engine. What he says and where is in ui/walks.js.
// The page stays live. He says what to do, a line runs around that exact thing, and he waits until you've done it. Works on tabs,
// pages and inside pop-ups. A walk is a list of steps. A step:
//   p     the place it happens: { tab, stack?, set? (ui values), sel? (Gigs in Select mode), pop? { is: selector in it, open() }, open?() }.
//         He checks it all the time. Somewhere else = he says so and offers to take you back. So he can't point at the wrong page.
//   at    the thing itself (selector, or a function that gives one). Inside #app, the top pop-up, or "#tabs …".
//   say   his words (or a function). {Gigs} = a tab's name, [[taskbar]] = a word with a picture behind it.
//   done  true once you've done it. tap: 1 = a tap on the thing is enough. Neither = just reading: Next is always on.
//   then  what he says once it's done; Next lights up. Without it he goes straight on.
//   go    "Do it for me" (usually a tap on the thing), enter() = runs when the step starts, mood, yes = his face on the next one.
// The line: once around and it stays (a wave). If nothing happens for a while, you tap Next too early or you come back from
// somewhere else, the snake keeps running (standing on a chair, waving both arms).
let TOUR = null, TWQ = false;
// ---- Words with a picture behind them: [[taskbar]] or [[tab|tabs]] in Picky's text. A tap = the real thing, small, for a moment; holding keeps it up. ----
// The picture is about what he's saying right now: "tap {Gigs} on the [[taskbar]]" shows the taskbar with Gigs lit, "[[page]]" shows
// that gig's or client's page. dwAbout() = what that is: the tabs he names, in order, and the gig or person he's on about.
const mini = h => `<span class="dw-m">${h}</span>`;
function dwAbout(b) {
  const said = [...((b && b.closest("p")) || document.createElement("p")).querySelectorAll(".tn")].map(e => e.textContent), keys = said.map(n => Object.keys(TABNAME).find(k => TABNAME[k] === n)).filter(Boolean);
  const s = tstep(), top = nav.stack.at(-1), e = s && tourEl(s), row = e && (e.closest("[data-id]") || e.querySelector("[data-id]")), on = (e && (e.getAttribute("onclick") || (e.querySelector("[onclick]") || e).getAttribute("onclick")) || "").match(/'(client|venue|musician|band)','([^']+)'/);
  const it = on ? { client, venue, musician: mus, band }[on[1]](on[2]) : row ? gig(row.dataset.id) : top ? { gig, client, venue, musician: mus, band }[top.view] ? { gig, client, venue, musician: mus, band }[top.view](top.id) : null : null;
  return { keys, tab: keys[0] || nav.tab, name: it ? it.title || it.name : (VG()[0] || {}).title || "Friday Night" };
}
const barOf = k => MORETABS.includes(k) ? "more" : k;
const WORDS = {
  "taskbar": ["Always at the bottom, on every page.", a => { const n = $("#tabs").cloneNode(true); n.removeAttribute("id"); n.style.cssText = "position:static;transform:none;width:100%;display:flex"; n.querySelectorAll("button").forEach(x => { const on = x.dataset.t === barOf(a.tab); x.classList.toggle("on", on); on ? x.setAttribute("aria-current", "page") : x.removeAttribute("aria-current"); }); return n.outerHTML; }],
  "tab": ["One of the big places in the app. Five sit on the taskbar, the rest on More.", a => { const l = MORETABS.includes(a.tab) ? [a.tab, ...["profile", "options"].filter(k => k !== a.tab)] : ["home", "gigs", "people", "money", "more"].slice(Math.min(2, Math.max(0, ["home", "gigs", "people", "money", "more"].indexOf(a.tab) - 1))).slice(0, 3); return mini(`<span class="dw-tabs">${l.map(k => `<i${k === a.tab ? ' class="on"' : ""}>${TABNAME[k]}</i>`).join("")}</span>`); }],
  "page": ["One thing's home: a gig, a client, a venue.", a => mini(`<span class="dw-pg"><b>${esc(a.name)}</b><i></i><i></i><i></i></span>`)],
  "card": ["A box you can tap to open what's in it.", a => { if (a.keys.includes("track")) return mini(`<span class="mtab slim"><span class="rb-dials">${["gigs", "people", "money"].map(k => `<i class="on" style="--c:var(--t-${k})"></i>`).join("")}</span><span class="mt-w"><span class="t1">${TABNAME.track}</span></span></span>`); const k = a.keys.find(k => MORETABS.includes(k) && MT_ICON[k]) || "profile"; return mini(`<span class="mtab slim mt-${k}"><span class="mt-i"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${MT_ICON[k]}</svg></span><span class="mt-w"><span class="t1">${TABNAME[k]}</span></span></span>`); }],
  "back button": ["Shows up after you jump somewhere. It knows where you were.", () => mini(`<span class="opill">↩ ${esc((ui.origin || {}).label || "Gig #12")}</span>`)],
};
const dict = h => h.replace(/\{([^}]+)\}/g, `<b class="tn">$1</b>`).replace(/\[\[([^\]|]+)(?:\|([^\]]+))?\]\]/g, (_, k, w) => `<button type="button" class="dw" data-w="${esc(k)}">${w || k}</button>`);
let DWT = 0;
function dwShow(b) {
  dwHide(1); const w = WORDS[b.dataset.w]; if (!w) return;
  const o = document.createElement("div"); o.className = "dwb"; o.id = "dwb"; o.setAttribute("role", "tooltip"); o.innerHTML = w[1](dwAbout(b)) + `<p>${w[0]}</p>`; o.querySelectorAll("button").forEach(x => x.tabIndex = -1); document.body.appendChild(o);
  const r = b.getBoundingClientRect(), W = o.offsetWidth, x = Math.max(12, Math.min(innerWidth - W - 12, r.left + r.width / 2 - W / 2)), over = r.top - o.offsetHeight - 14;
  o.style.left = x + "px"; o.style.top = (over > 8 ? over : r.bottom + 14) + "px"; o.classList.toggle("below", over <= 8); o.style.setProperty("--ax", r.left + r.width / 2 - x + "px"); DWT = Date.now(); if (TOUR) TOUR.held = 1;
}
// Letting go closes it, but a quick tap still leaves time to read it.
function dwHide(now) { const o = $("#dwb"); if (!o) return; const left = 1500 - (Date.now() - DWT); if (now || left <= 0) o.remove(); else setTimeout(() => o.remove(), left); }
// These listen without ever holding a touch up (passive): the word itself can't scroll or be selected (touch-action in look.css),
// and the click a phone sends after a finger lifts is told apart by its timing.
let DWF = 0;   // when a finger was last on one
addEventListener("touchstart", e => { const b = e.target.closest && e.target.closest(".dw"); if (b) { DWF = Date.now(); dwShow(b); } }, { passive: true });
addEventListener("touchend", () => { if (DWF) DWF = Date.now(); dwHide(); }, { passive: true }); addEventListener("touchcancel", () => dwHide(), { passive: true });
addEventListener("click", e => { const b = e.target.closest && e.target.closest(".dw"); if (b && Date.now() - DWF > 700) { dwShow(b); dwHide(); } });   // a mouse, or Return on a keyboard

// ---- Places ----
const topIs = v => (nav.stack[nav.stack.length - 1] || {}).view === v;
const popIs = pop => { const o = topLayer(); return !!o && !!o.querySelector(pop.is); };
const navHere = p => nav.tab === p.tab && ((p.stack || []).at(-1) || {}).view === (nav.stack.at(-1) || {}).view;
const setHere = p => Object.entries(p.set || {}).every(([k, v]) => ui[k] === v) && (nav.tab !== "gigs" || nav.stack.length > 0 || (SEL.for === "gigs") === !!p.sel);
const placeHere = p => navHere(p) && setHere(p) && (p.pop ? popIs(p.pop) : !layers().length);
// Go there, whatever is open now. Something typed in a pop-up is asked about first.
async function placeGo(p) {
  const T = TOUR; if (typedIn(topLayer())) { const keep = await ask("Keep what you changed?", "", { yes: "Save it", no: "Throw it away", must: true }); if (keep) { leaveTop(); if (layers().length) return; } if (TOUR !== T) return; }
  if (layers().length) closeSheet();
  if (!navHere(p)) {
    if (p.open) p.open(); else { nav = { tab: p.tab, stack: (p.stack || []).map(x => ({ ...x })) }; ui.origin = p.o || null; if (p.tab === "gigs") gigsReset(); nav.stack.forEach((_, i) => history.pushState({ d: i + 1 }, "")); scrollTo(0, 0); }
  }
  Object.assign(ui, p.set || {}); if (nav.tab === "gigs" && !nav.stack.length) { if (!p.sel) SEL.for = ""; else if (SEL.for !== "gigs") { SEL.for = "gigs"; SEL.ids = new Set(); } }
  render(); if (p.pop) p.pop.open();
}
// ---- Running one ----
const tval = x => typeof x === "function" ? x() : x, tstep = () => TOUR && TOUR.steps[TOUR.i];
// kind: "full" (the whole app, you tap), "quick" (the whole app, he taps), "page" (this page; k = just one part of it), "bye" (where to find him).
function tourStart(kind, k) {
  closeSheet(); document.querySelectorAll(".toast,#app .gtip").forEach(x => x.remove()); tourEnd(1);   // his card goes first: it sits between a heading and its list, and the parts below look for "heading, then list"
  if (kind === "page" && nav.tab === "gigs" && !nav.stack.length) { gigsReset(); SEL.for = ""; }
  const base = pageBase(), parts = kind === "page" ? pageWalk(base).filter(l => !k || l.k === k) : [], steps = kind === "full" ? tourFull() : kind === "quick" ? tourQuick() : kind === "bye" ? tourBye() : parts.flatMap(l => l.steps.map((s, i) => ({ ...s, end: i === l.steps.length - 1 ? l.k : "" })));
  if (!steps.length) return;
  TOUR = { kind, steps, i: -1, base }; document.documentElement.classList.add("touring");
  const p = document.createElement("section"); p.id = "tour"; p.className = "tour-p"; p.setAttribute("aria-label", "Picky's walkthrough"); document.body.appendChild(p);
  render(); tourTo(0); tourFrame(TOUR);
}
function tourEnd(quiet) {
  if (!TOUR) return; TOUR = null; spotEnd(); dwHide(1); document.documentElement.classList.remove("touring"); $("#tour") && $("#tour").remove(); ringOff();
  if (!quiet) { toast("Tap Picky at the top of any page for more"); render(); }
}
// To step i. back = you asked to see it again, so it starts over from its own place.
function tourTo(i, back) {
  const T = TOUR; if (!T) return; const was = T.steps[T.i]; if (!back && was && was.end) tipOff(was.end);
  if (i >= T.steps.length) return tourDone(); const s = T.steps[Math.max(0, i)];
  T.i = Math.max(0, i); s.ok = s.hit = s.went = false; T.nudge = false; T.lost = false; T.mode = "once"; T.seen = ""; T.quiet = Date.now(); if (s.enter) s.enter();
  if (!placeHere(s.p)) placeGo(s.p); tourTick();
}
function tourDone() {
  const { kind, base } = TOUR; tourEnd(1); if (kind === "full" && !D.gigs.length) return tab("gigs");
  if (kind === "page" && !navHere(base)) placeGo(base); else render();
}
// Next. Too early = he says where to tap, and the snake gets going.
function tourNext() {
  const s = tstep(); if (!s) return; if (TOUR.lost) { if (s.went) { TOUR.yes = ""; return tourTo(TOUR.i + 1); } return tourBackOn(); } if ((s.done || s.tap) && !s.ok) { TOUR.nudge = true; TOUR.mode = "loud"; TOUR.seen = ""; return tourLook(); }
  TOUR.yes = ""; tourTo(TOUR.i + 1);
}
// The pick, tapped while he's showing you around: never a way to lose your place. If it's what he's talking about, that's the step done.
function tourPick() {
  const T = TOUR, s = tstep(); if (!T.lost && String(tval(s.at)) === ".pkbtn") return tourNext();
  const p = $("#tour"); p.classList.remove("hey"); void p.offsetWidth; p.classList.add("hey");
}
function tourPrev() { const s = tstep(); if (!s) return; if (s.ok && s.then) return tourTo(TOUR.i, true); tourTo(TOUR.i - 1, true); }
function tourDo() { const s = tstep(); if (!s) return; if (s.go) s.go(); else { const e = tourEl(s), b = e && (e.matches("button,a,label,input") ? e : e.querySelector("button,a,label") || e); if (b) b.click(); } if (s.tap) s.hit = true; tourTick(); }
function tourBackOn() { TOUR.mode = "loud"; TOUR.back = true; TOUR.seen = ""; placeGo(tstep().p); tourTick(); }
// Runs after every redraw and whenever a pop-up opens or closes. Waits a beat so one tap that draws twice counts once.
function tourTick() { if (!TOUR || TWQ) return; TWQ = true; queueMicrotask(() => { TWQ = false; tourLook(); }); }
const PAGEW = { gig: "a gig's", client: "a client's", venue: "a venue's", musician: "a musician's", band: "a band's", month: "a month's", gigexp: "a gig's expenses" };
function tourWhere() {
  const v = (nav.stack.at(-1) || {}).view, s = tstep().p; if (v) return `you're on ${PAGEW[v] || "another"} [[page]] now`;
  const n = TABNAME[nav.tab] || "something else"; return nav.tab === s.tab && !(s.stack || []).length ? "that moved a few things around" : MORETABS.includes(nav.tab) ? `that's {${n}}, one of the [[card|cards]] on {More}` : `that's {${n}} on the [[taskbar]]`;
}
// Where a tap on the very thing he was talking about took you.
function tourThere() { const v = (nav.stack.at(-1) || {}).view; return v ? `${PAGEW[v] || "its"} [[page]]` : `{${TABNAME[nav.tab] || "More"}}`; }
function tourEl(s) {
  let at = tval(s.at); if (!at) return null; if (at.startsWith("#tabs")) return $(at);
  const e = s.p.pop ? topLayer() && topLayer().querySelector(at) : $("#app " + at); return e && e.getClientRects().length ? e : null;
}
function tourLook() {
  const T = TOUR, p = $("#tour"), s = tstep(); if (!T || !p || !s) return;
  if (s.watch) s.watch();
  if (!s.ok && (s.done ? s.done() : s.tap ? s.hit : false)) { s.ok = true; T.nudge = false; T.seen = ""; if (!s.then) { T.yes = s.yes || ""; return tourTo(T.i + 1); } }
  // Closed a pop-up he was still explaining: fine, that part's over.
  if (s.p.pop && !s.ok && !popIs(s.p.pop) && !layers().length && navHere(s.p) && T.shown === T.i) { let j = T.i; while (T.steps[j] && T.steps[j].p.pop === s.p.pop) j++; const l = T.steps[j - 1]; if (l.end) tipOff(l.end); return tourTo(j); }
  // Your own pop-up, a question or a pick list on top: he steps aside until it's gone, then starts waving.
  const o = topLayer(), busy = !!$("#ask") || !!$("#wiz") || !!PK || !!o && !(s.p.pop && popIs(s.p.pop)); p.hidden = busy; if (busy) { ringOff(); T.mode = "loud"; T.at = null; return; }
  const lost = !navHere(s.p) || !s.ok && !setHere(s.p); if (lost !== T.lost) { T.lost = lost; T.seen = ""; if (!lost) { T.mode = "loud"; s.went = false; } }
  T.shown = T.i; const n = T.steps.length, e = lost ? null : tourEl(s), wait = !lost && (s.done || s.tap) && !s.ok;
  const say = lost && s.went ? `Yep, that's the one: ${tourThere()}. Have a look around. Tap <b>${T.i === n - 1 ? "Done" : "Next"}</b> when you want to go on.` : lost ? `Hold on, ${tourWhere()}. Nothing's broken. Look around if you like, and I'll take you back when you're ready.` : tval(s.ok ? s.then : s.say), mood = lost && s.went ? "yay" : lost ? "wow" : T.nudge ? "stern" : s.ok ? "yay" : T.yes || s.mood || "hi", key = [T.i, lost, s.ok, T.nudge, say].join("|");
  if (T.seen !== key) {
    T.seen = key; dwHide(1);
    p.innerHTML = `<button class="tour-x" onclick="tourEnd()" aria-label="Stop the walkthrough">✕</button><div class="tour-t">${picky(mood, 50)}<p aria-live="polite">${dict(say)}</p></div>${T.nudge && !lost ? `<div class="tour-n" role="status"><span><b id="tour_ar">▲</b> <span id="tour_nw"></span></span><button class="lnk" onclick="tourDo()">Do it for me</button></div>` : ""}
      <div class="tour-b"><button class="lnk" onclick="tourPrev()"${T.i || s.ok && s.then ? "" : ` style="visibility:hidden"`}>‹ Back</button><span>${T.i + 1} of ${n}</span>${lost && !s.went ? `<button class="btn sm" onclick="tourBackOn()">Take me back</button>` : `<button class="btn sm${wait ? " off" : ""}"${wait ? ' aria-disabled="true"' : ""} onclick="tourNext()">${T.i === n - 1 ? "Done" : "Next"}</button>`}</div>`;
    if (T.nudge) { p.classList.remove("hey"); void p.offsetWidth; p.classList.add("hey"); }
    T.at = null;
  }
  if (T.glide && e && Date.now() - (T.gt || 0) > 120) { const y = Math.round(e.getBoundingClientRect().top); if (T.gy === y && Date.now() > T.glide - 750) T.glide = 0; T.gy = y; T.gt = Date.now(); }   // the page has come to rest
  // A pop-up that's still sliding up: measured now, it would be scrolled by however far it still had to go. Wait until it's there.
  const sh = e && e.closest(".sheet"); if (sh && T.at === null && sh.getAnimations().some(a => a.playState === "running")) return ringOff();
  if (e !== T.at) { const jump = T.at === null; T.at = e; if (e && jump) { tourPlace(e); T.fix = 3; T.pos = null; } }
  // Still not in view once everything's come to rest (a quick Back while the page was gliding)? Once more, unless a finger's been on the screen since.
  else if (e && T.fix) { const r = e.getBoundingClientRect(), pos = Math.round(r.top); if (T.pos === pos) { T.fix--; tourPlace(e); } T.pos = pos; }
  ringOn(e);
  const ar = $("#tour_ar"); if (ar && e) { const up = e.getBoundingClientRect().top < p.getBoundingClientRect().top; ar.textContent = up ? "▲" : "▼"; $("#tour_nw").textContent = `Not yet. ${s.swipe ? "Swipe" : "Tap"} the part with the blue line, ${up ? "up" : "down"} there.`; }
}
// Brings the thing into the free space next to his card. His card sits at the bottom, or on top when the thing itself is stuck down there.
function tourPlace(e) {
  const p = $("#tour"), sh = e.closest(".sheet"), bar = !!e.closest("#tabs"); p.classList.toggle("in", !!sh); p.classList.remove("up"); if (bar) return;
  const r = e.getBoundingClientRect(), stuck = [...function* () { for (let x = e; x && x !== document.body; x = x.parentElement) yield x; }()].some(x => getComputedStyle(x).position === "fixed" && !x.matches(".ov"));
  if (stuck) { if (r.bottom > p.getBoundingClientRect().top) p.classList.add("up"); return; }
  // In a row that scrolls sideways (the sort chips on a small phone): into the middle of it first.
  for (let x = e.parentElement; x && x !== document.body && x !== sh; x = x.parentElement) if (x.scrollWidth > x.clientWidth + 1 && /auto|scroll/.test(getComputedStyle(x).overflowX)) { const b = x.getBoundingClientRect(); if (r.left < b.left + 4 || r.right > Math.min(b.right, innerWidth) - 4) x.scrollLeft += r.left + r.width / 2 - (b.left + b.width / 2); }
  const head = sh && sh.querySelector(".shtop"); if (head && head.contains(e)) return;
  const top = sh ? head.getBoundingClientRect().bottom + 10 : 64, end = p.getBoundingClientRect().top - 14; if (r.top >= top && r.bottom <= end) return;
  // Never further than it can go: an iPhone pulls the whole pop-up down past its own top when asked to, a bit more every time.
  const box = sh || document.scrollingElement, now = sh ? sh.scrollTop : scrollY, most = Math.max(0, box.scrollHeight - (sh ? sh.clientHeight : innerHeight)), want = now + (r.height > end - top ? r.top - top : r.top + r.height / 2 - (top + end) / 2);
  const by = Math.min(most, Math.max(0, want)) - now; if (Math.abs(by) < 2) return;
  const calm = matchMedia("(prefers-reduced-motion:reduce)").matches; TOUR.glide = calm ? 0 : Date.now() + 900; (sh || window).scrollBy({ top: by, behavior: calm ? "auto" : "smooth" });
}
// ---- The line around it. One element, only ever moved: scrolling, redraws and the browser's bars never start it over. ----
let RING = null;   // { o, key, w, h, mode, e }
function ringOff() { if (RING) RING.o.remove(); RING = null; }
// A card with a label on its top edge ("Up next · tomorrow"): the line passes behind the label, so its words are drawn once more on top.
function ringTag(e, o) {
  if (!e.dataset.call) return; const c = getComputedStyle(e, "::before"), t = document.createElement("b"); t.className = "tr-tag"; t.textContent = e.dataset.call;
  ["top", "left", "background", "color", "font", "letterSpacing", "textTransform", "padding", "borderRadius", "textShadow"].forEach(k => t.style[k] = c[k]); t.style.margin = "4px 0 0 4px"; o.appendChild(t);
}
function ringOn(e) {
  if (!e) return ringOff(); const T = TOUR, bar = !!e.closest("#tabs"), sh = e.closest(".sheet"), home = sh || document.body, key = T.i + "|" + (tstep().ok ? 1 : 0) + "|" + tval(tstep().at);
  if (!RING || !RING.o.isConnected || RING.o.parentNode !== home || RING.key !== key) {
    const again = RING && RING.key === key || T.rung === key; ringOff(); const o = document.createElement("div"); o.className = "tring" + (bar ? " bar" : ""); o.setAttribute("aria-hidden", "true"); o.innerHTML = `<svg><rect class="tr-g" pathLength="100"/><rect class="tr-l" pathLength="100"/></svg>`; ringTag(e, o); home.appendChild(o);
    RING = { o, key, mode: "" }; T.rung = key; if (again && T.mode === "once") T.mode = "still";
  }
  if (RING.mode !== T.mode) { RING.mode = T.mode; RING.o.classList.toggle("loud", T.mode === "loud"); RING.o.classList.toggle("still", T.mode === "still"); }
  const q = e.getBoundingClientRect(), r = q, g = bar ? 0 : e.matches(".stbar button,.segbar button,.seg button") ? 2 : q.height < 34 ? 7 : 4,   // tight against its neighbors: the line stays off their words
    f = sh ? sh.getBoundingClientRect() : null, x = r.left - g + (sh ? -f.left + sh.scrollLeft : bar ? 0 : scrollX), y = r.top - g + (sh ? -f.top + sh.scrollTop : bar ? 0 : scrollY), w = r.width + g * 2, h = r.height + g * 2, was = RING.b || [];
  if ([x, y, w, h].every((v, i) => Math.abs(v - was[i]) < .5)) return; RING.b = [x, y, w, h];
  RING.o.style.transform = `translate(${x}px,${y}px)`; if (Math.abs(w - was[2]) < .5 && Math.abs(h - was[3]) < .5) return;
  RING.o.style.width = w + "px"; RING.o.style.height = h + "px"; const rad = Math.min((parseFloat(getComputedStyle(e).borderTopLeftRadius) || 10) + g, w / 2, h / 2), svg = RING.o.firstChild; svg.setAttribute("width", w); svg.setAttribute("height", h);
  svg.querySelectorAll("rect").forEach(q => { q.setAttribute("x", 1.5); q.setAttribute("y", 1.5); q.setAttribute("width", w - 3); q.setAttribute("height", h - 3); q.setAttribute("rx", rad); });
}
// Keeps the line on the thing (every frame, and it only writes when something moved) and looks a few times a second whether you've done it.
const TOUR_WAIT = 12000;
function tourFrame(T, n = 0) {
  if (TOUR !== T) return; if (n % 12 === 0) { if (T.mode !== "loud" && !tstep().ok && (tstep().done || tstep().tap) && Date.now() - T.quiet > TOUR_WAIT) T.mode = "loud"; tourLook(); } else if (T.at && T.at.isConnected && RING) ringOn(T.at);
  if (TOUR === T) requestAnimationFrame(() => tourFrame(T, n + 1));
}
let RWT = 0;   // the snake holds still while the page moves: repainting it on every frame makes the floating bars stutter
["touchstart", "touchmove", "scroll", "pointerdown", "wheel", "keydown"].forEach(k => addEventListener(k, () => { if (!TOUR) return; TOUR.quiet = Date.now(); if (k !== "scroll") TOUR.fix = 0; else if (RING) { RING.o.classList.add("wait"); clearTimeout(RWT); RWT = setTimeout(() => RING && RING.o.classList.remove("wait"), 160); } }, { passive: true, capture: true }));
// While he's moving the page, a tap could land on whatever slides under your finger. Only his card and the thing he means take one then.
addEventListener("click", e => { const T = TOUR; if (!T || !T.glide || Date.now() > T.glide || !e.isTrusted && !FASTAP) return; if (e.target.closest && (e.target.closest("#tour,#tabs,#ask") || T.at && T.at.contains(e.target))) return; e.preventDefault(); e.stopImmediatePropagation(); }, true);
addEventListener("click", e => { const s = tstep(); if (!s || s.ok || !e.target.closest || e.target.closest("#tour")) return; const x = tourEl(s); if (!x || !x.contains(e.target)) return; if (s.tap) { s.hit = true; tourTick(); } else if (!s.done) s.went = true; }, true);
// What he's pointing at always takes the first tap, even while the page is still gliding there (feel.js).
function tourHot(t) { const T = TOUR; return T && T.at && !T.lost && T.at.contains(t) ? t.closest("button,label,a") : null; }
