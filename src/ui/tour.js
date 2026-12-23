// Picky's tours. The page stays live underneath: he says what to tap, waits for it, and if you land somewhere else he says so and
// takes you back. Three kinds: "full" (you do the tapping), "quick" (he does) and "page" (this page's tips, one spot at a time).
// A step: { say, at (what it points at), here() (standing in the right place?), start() (goes there), done() (you did it; no done = a Next button), when(), mood, yes (his reply) }.
let TOUR = null, TWQ = false;
// ---- Words with a picture behind them: [[taskbar]] or [[tab|tabs]] in Picky's text. Press and hold = the real thing, small. ----
const mini = h => `<span class="dw-m">${h}</span>`;
const WORDS = {
  "taskbar": ["Always at the bottom, on every page.", () => { const n = $("#tabs").cloneNode(true); n.removeAttribute("id"); n.style.cssText = "position:static;transform:none;width:100%;display:flex"; return n.outerHTML; }],
  "tab": ["One of the big places in the app. Five sit on the taskbar, the rest on More.", () => mini(`<span class="dw-tabs">${["Home", "Gigs", "People"].map((t, i) => `<i${i ? "" : ' class="on"'}>${t}</i>`).join("")}</span>`)],
  "page": ["One thing's home: a gig, a client, a venue.", () => mini(`<span class="dw-pg"><b>${esc((VG()[0] || {}).title || "Friday Night")}</b><i></i><i></i><i></i></span>`)],
  "card": ["A box you can tap to open what's in it.", () => mini(`<span class="mtab slim"><span class="mt-i" style="background:var(--t-money)">${ICON.user || ICON.star || ""}</span><span class="mt-w"><span class="t1">Profile</span><span class="t2">You, how you get paid</span></span></span>`)],
  "back button": ["Shows up after you jump somewhere. It knows where you were.", () => mini(`<span class="opill">↩ Gig #12</span>`)],
  "pop-up": ["Slides up over the page. Pull its top down to close it.", () => mini(`<span class="dw-pg"><b>Page</b><i></i><span class="dw-up"><u></u><i></i><i></i></span></span>`)],
};
const dict = h => h.replace(/\[\[([^\]|]+)(?:\|([^\]]+))?\]\]/g, (_, k, w) => `<button type="button" class="dw" data-w="${esc(k)}">${w || k}</button>`);
let DWT = 0;
function dwShow(b) {
  dwHide(1); const w = WORDS[b.dataset.w]; if (!w) return;
  const o = document.createElement("div"); o.className = "dwb"; o.id = "dwb"; o.setAttribute("role", "tooltip"); o.innerHTML = w[1]() + `<p>${w[0]}</p>`; o.querySelectorAll("button").forEach(x => x.tabIndex = -1); document.body.appendChild(o);
  const r = b.getBoundingClientRect(), W = o.offsetWidth, x = Math.max(12, Math.min(innerWidth - W - 12, r.left + r.width / 2 - W / 2)), over = r.top - o.offsetHeight - 14;
  o.style.left = x + "px"; o.style.top = (over > 8 ? over : r.bottom + 14) + "px"; o.classList.toggle("below", over <= 8); o.style.setProperty("--ax", r.left + r.width / 2 - x + "px"); DWT = Date.now(); if (TOUR) TOUR.held = 1;
}
// Letting go closes it, but a quick tap still leaves time to read it.
function dwHide(now) { const o = $("#dwb"); if (!o) return; const left = 1500 - (Date.now() - DWT); if (now || left <= 0) o.remove(); else setTimeout(() => o.remove(), left); }
addEventListener("touchstart", e => { const b = e.target.closest && e.target.closest(".dw"); if (b && e.cancelable) { e.preventDefault(); dwShow(b); } }, { passive: false });
addEventListener("touchend", () => dwHide()); addEventListener("touchcancel", () => dwHide());
addEventListener("click", e => { const b = e.target.closest && e.target.closest(".dw"); if (b) { dwShow(b); dwHide(); } });   // a mouse, or Return on a keyboard

// ---- The tours ----
const onTab = t => nav.tab === t && !nav.stack.length, topIs = v => (nav.stack[nav.stack.length - 1] || {}).view === v, tabBtn = t => `#tabs [data-t="${t}"]`;
const tourGig = () => VG().filter(g => g.date >= today() && g.status !== "cancelled").sort((a, b) => a.date.localeCompare(b.date))[0];
function tourFull() {
  const G = tourGig(), at = t => ({ here: () => onTab(t), start: () => tab(t) }), toTab = (t, from, say) => ({ ...at(from), at: tabBtn(t), say, done: () => onTab(t) });
  const who = G && client(G.clientId);   // the first gig may have no client: then People gets its own tap
  const onGig = { here: () => topIs("gig"), start: () => { tab("gigs"); openGig(G.id); } };
  return [
    { ...at("home"), at: "#tabs", say: "This is Home. The dark strip down there is the [[taskbar]]. It stays put wherever you go. See how that word is underlined? <b>Press and hold it</b> for a picture. I'll do that with every word worth knowing.", mood: "hi" },
    toTab("gigs", "home", "Your turn. Tap <b>Gigs</b> on the [[taskbar]]."),
    ...(G ? [
      { ...at("gigs"), at: ".glist .tl-i", say: "Every gig lives here, the next one on top. Tap that first one.", done: () => topIs("gig"), yes: "yay" },
      { ...onGig, at: ".ghero", say: "Now you're on that gig's [[page]]. Date, place, pay, who's playing. If you can read it, you can tap it to change it." },
      ...(who ? [{ ...onGig, at: "[data-r=client]", say: "Clients have a page too. Tap the client.", done: () => topIs("client") },
      { here: () => topIs("client"), start: () => { onGig.start(); openPeople("client", G.clientId); }, at: ".opill", say: "Look down: you're in <b>People</b> now, because that's where clients live. This [[back button]] always knows where you came from. Tap it.", done: () => topIs("gig"), yes: "yay" }] : [{ ...onGig, at: tabBtn("people"), say: "Now tap <b>People</b>.", done: () => onTab("people") },
        { ...at("people"), at: "#w-people", say: "Clients, venues, musicians and bands. This bar switches between them." }]),
    ] : [{ ...at("gigs"), at: ".fgig", say: "Every gig lives here, the next one on top. Yours is empty, so this is where you'll start when we're done." },
      toTab("people", "gigs", "Now tap <b>People</b>."),
      { ...at("people"), at: "#w-people", say: "Clients, venues, musicians and bands. This bar switches between them." }]),
    { ...(who ? onGig : at("people")), at: tabBtn("money"), say: "Next up, <b>Money</b>. Tap it.", done: () => onTab("money") },
    { ...at("money"), at: "#w-side", say: "What came in, and what it cost you to earn it. Gas and miles mostly fill themselves in." },
    toTab("more", "money", "Everything that didn't fit down there is under <b>More</b>. Tap it."),
    { ...at("more"), at: ".mt-admin", say: "Each [[card]] here works just like a button on the [[taskbar]]: it opens a whole [[tab]]. Try <b>Needs you</b>.", done: () => onTab("admin") },
    { ...at("admin"), at: ".moretop .back", say: "This is your to-do list, all of it. More stays lit at the bottom, because that's where you are. Tap <b>‹ More</b> to go back to the cards.", done: () => onTab("more"), yes: "yay" },
    toTab("home", "more", "One more. Tap <b>Home</b>."),
    { ...at("home"), at: "[data-guide]", say: "The big <b>+</b> adds a gig, and the magnifying glass finds one." },
    { ...at("home"), at: ".pkbtn", say: "And that's me. Lost? Tap me on any page and I'll show you around that one. That's the whole place. Go play.", mood: "yay", last: "Done" },
  ];
}
const tourQuick = () => [["home", "#tabs", "This is the [[taskbar]]. Five buttons, always there. This one's <b>Home</b>: your next gig and what needs you."], ["gigs", "#tabs [data-t=gigs]", "<b>Gigs</b>. All of them, the next one on top. Tap one to open its [[page]]."], ["people", "#w-people", "<b>People</b>. Clients, venues, musicians and bands."], ["money", "#w-side", "<b>Money</b>. What came in, what it cost, who owes you."], ["more", ".mgrp", "<b>More</b>. Each [[card]] here works like another button on the taskbar."], ["home", ".pkbtn", "And me. Tap me on any page and I'll show you around it."]]
  .map(([t, at, say], i, a) => ({ here: () => onTab(t), start: () => tab(t), at, say, last: i === a.length - 1 ? "Done" : "", mood: i ? "" : "hi" }));
// This page's tips, each at the thing it's about. The place is remembered whole, so a detour can come back to it.
function tourPage() {
  const s = { tab: nav.tab, stack: nav.stack.map(x => ({ ...x })), o: ui.origin }, me = () => JSON.stringify([nav.tab, nav.stack]), key = me(), lv = playTier() < 0 ? 1 : playTier(), l = pageTips().filter(x => lv >= (x.from || 0) && (x.to == null || lv <= x.to));
  return l.map((g, i) => ({ here: () => me() === key, start: () => { nav = { tab: s.tab, stack: s.stack.map(x => ({ ...x })) }; ui.origin = s.o; s.stack.forEach((_, i) => history.pushState({ d: i + 1 }, "")); render(); }, at: g.at || ((g.go || "").match(/^spot\('(.+)'\)$/) || [])[1], say: g.t, go: g.go && !/^spot\(/.test(g.go) ? g : null, last: i === l.length - 1 ? "Done" : "" }));
}
function tourStart(kind) {
  closeSheet(); document.querySelectorAll(".toast").forEach(x => x.remove()); const steps = kind === "full" ? tourFull() : kind === "quick" ? tourQuick() : tourPage(); if (!steps.length) return;
  tourEnd(1); TOUR = { kind, steps, i: 0 }; const p = document.createElement("section"); p.id = "tour"; p.className = "tour-p"; p.setAttribute("aria-label", "Tour"); document.body.appendChild(p);
  if (steps[0].here()) render(); else steps[0].start();
}
function tourEnd(quiet) { if (!TOUR) return; TOUR = null; spotEnd(); dwHide(1); $("#tour") && $("#tour").remove(); document.querySelectorAll(".tring").forEach(x => x.remove()); if (!quiet) { toast("Tap Picky any time for another"); render(); } }
function tourNext() { if (!TOUR) return; const s = TOUR.steps[++TOUR.i]; if (!s) return tourDone(); if (s.here()) tourTick(); else s.start(); }
function tourDone() { const full = TOUR.kind !== "page"; tourEnd(1); if (full && !D.gigs.length) tab("gigs"); else render(); }
function tourShow() { const s = TOUR.steps[TOUR.i], n = TOUR.steps[TOUR.i + 1]; if (n) { TOUR.i++; if (n.here()) tourTick(); else n.start(); } }
// Runs after every redraw and whenever a pop-up opens or closes. Waits a beat so one tap that draws twice counts once.
function tourTick() { if (!TOUR || TWQ) return; TWQ = true; queueMicrotask(() => { TWQ = false; tourLook(); }); }
const PAGEW = { gig: "a gig", client: "a client", venue: "a venue", musician: "a musician", band: "a band" };
function tourWhere() {
  const v = (nav.stack[nav.stack.length - 1] || {}).view; if (v) return `you opened ${PAGEW[v] || "another"} [[page]]`;
  const n = nav.tab === "home" ? "Home" : TABNAME[nav.tab] || "something else"; return MORETABS.includes(nav.tab) ? `that was <b>${n}</b>, one of the [[card|cards]] on More` : `you accidentally tapped <b>${n}</b> on the [[taskbar]]`;
}
function tourLook() {
  if (!TOUR) return; const p = $("#tour"); if (!p) return; const s = TOUR.steps[TOUR.i], up = layers().length > 0 || !!$("#wiz"); p.hidden = up; document.querySelectorAll(".tring").forEach(x => x.remove()); if (up) return;
  if (s.done && s.done()) { TOUR.yes = s.yes || ""; TOUR.i++; return tourLook(); }
  const lost = !s.here(), n = TOUR.steps.length, mood = lost ? "wow" : s.mood || TOUR.yes || "hi"; TOUR.yes = "";
  const say = lost ? `Oops, ${tourWhere()}. Nothing's broken. Look around if you like, and I'll take you back when you're ready.` : s.say;
  const key = TOUR.i + (lost ? nav.tab + nav.stack.length : ""); 
  if (p.dataset.k !== key) {
    p.dataset.k = key; dwHide(1);
    p.innerHTML = `<div class="tour-t">${picky(mood, 50)}<p aria-live="polite">${dict(say)}</p></div><div class="tour-b"><button class="lnk" onclick="tourEnd()">Quit</button><span>${TOUR.i + 1} of ${n}</span>${lost ? `<button class="btn sm" onclick="TOUR.steps[TOUR.i].start()">Take me back</button>` : s.done ? `<button class="lnk" onclick="tourShow()">Do it for me</button>` : `${s.go ? `<button class="btn2 sm" onclick="${s.go.go}">${s.go.l}</button>` : ""}<button class="btn sm" onclick="tourNext()">${s.last || "Next"}</button>`}</div>`;
  }
  tourPlace(lost ? "" : s.at, true);
}
// The ring goes around the thing, and his panel goes where the thing isn't.
function tourPlace(at, scroll) {
  const p = $("#tour"), e = at && ($("#app " + at) || (at.startsWith("#tabs") ? $(at) : null)); p.classList.remove("up"); if (!e) return;
  const bar = !!e.closest("#tabs"), H = p.offsetHeight + 110; let r = e.getBoundingClientRect();
  if (!bar && scroll && (r.top < 70 || r.bottom > innerHeight - H)) { scrollBy(0, r.top - Math.max(80, (innerHeight - H - r.height) / 2)); r = e.getBoundingClientRect(); }
  if (!bar && r.top + Math.min(r.height, 60) > innerHeight - H) p.classList.add("up");
  const o = document.createElement("div"), g = bar ? 0 : 4; o.className = "tring" + (bar ? " bar" : ""); o.setAttribute("aria-hidden", "true");
  const w = r.width + g * 2, h = r.height + g * 2, rad = Math.min((parseFloat(getComputedStyle(e).borderTopLeftRadius) || 10) + g, w / 2, h / 2), box = c => `<rect class="${c}" x="1.5" y="1.5" width="${w - 3}" height="${h - 3}" rx="${rad}" pathLength="100"/>`;
  o.style.cssText = `left:${r.left - g + (bar ? 0 : scrollX)}px;top:${r.top - g + (bar ? 0 : scrollY)}px;width:${w}px;height:${h}px`; o.innerHTML = `<svg width="${w}" height="${h}">${box("tr-g")}${box("tr-l")}</svg>`; document.body.appendChild(o);
}
addEventListener("resize", () => { if (TOUR) { document.querySelectorAll(".tring").forEach(x => x.remove()); tourTick(); } });
