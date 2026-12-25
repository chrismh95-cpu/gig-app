// Feel: first-tap buttons, the tab bar on touchstart, fitting the screen while the keyboard is up.
// 1) Taps register the first time. iOS can swallow a tap that lands while a list is still gliding, or while the
//    keyboard is closing (the button moves under your finger). Buttons act on the finger lifting instead.
const FAST = ".chip.two button,.w-s,.opill,.dchg,.cj-d,.cj-h button,.btn,.btn2,.chip,.plus,.back,.lnk,.pencil,.invt,.more,.seg button,.unit button,.tip button,.svd,.pkbtn,.segbar button,.ra-t,select";
// The tab bar acts the moment your finger lands, so it works even while a list is still gliding (Chrome waits for the glide to stop otherwise).
// Two ways in, whichever the phone sends first (an iPhone can hold one of them back while it stops a glide); the same touch never counts twice,
// and the late click a glide leaves behind doesn't draw the page a second time.
let TABHIT = { t: "", at: 0 };
function tabHit(b) { const n = Date.now(), t = b.dataset.t, again = TABHIT.t === t && n - TABHIT.at < 150; if (again) return; const glide = n - GLIDE < 200; TABHIT = { t, at: n }; tab(t); if (glide) tabTop(n); }
// The page you left was still gliding when the new one was drawn, and the glide would carry into it. The new page is held at its
// top until the glide has died (a few still frames), a new touch says otherwise, or 0.7 seconds at most. A page that was standing
// still is never held: whatever scrolls it next (a deep link, Picky) is left alone.
let GLIDE = 0; addEventListener("scroll", () => GLIDE = Date.now(), { passive: true });
function tabTop(at) { let still = 0; const f = () => { if (TABHIT.at !== at || FSTART > at + 120 || Date.now() - at > 700) return; if (scrollY) { scrollTo(0, 0); still = 0; } else if (++still > 6) return; requestAnimationFrame(f); }; requestAnimationFrame(f); }
$("#tabs").addEventListener("pointerdown", e => { const b = e.target.closest("button[data-t]"); if (b && e.pointerType === "touch" && e.isPrimary) tabHit(b); });
$("#tabs").addEventListener("touchstart", e => { const b = e.target.closest("button[data-t]"); if (!b || e.touches.length > 1) return; if (e.cancelable) e.preventDefault(); tabHit(b); }, { passive: false });
$("#tabs").addEventListener("click", e => { const b = e.target.closest("button[data-t]"); if (b && e.isTrusted && TABHIT.t === b.dataset.t && Date.now() - TABHIT.at < 700) { e.preventDefault(); e.stopPropagation(); } }, true);
let ft = null, FASTAP = false;   // FASTAP = the click under way is a finger's
addEventListener("touchstart", e => { const hot = tourHot(e.target), b = hot || e.target.closest(FAST); ft = b && e.touches.length === 1 ? { b, hot, x: e.touches[0].clientX, y: e.touches[0].clientY, t: Date.now() } : null; }, { passive: true });
addEventListener("touchmove", e => { if (ft && Math.hypot(e.touches[0].clientX - ft.x, e.touches[0].clientY - ft.y) > 10) ft = null; }, { passive: true });
addEventListener("touchend", e => {
  if (!ft) return; const { b, t, hot } = ft, c = e.changedTouches[0]; ft = null;
  if (Date.now() - t > 700 && b.tagName !== "SELECT" || b.disabled || !b.isConnected || !hot && !b.contains(document.elementFromPoint(c.clientX, c.clientY))) return;
  e.preventDefault(); // no second, late click, and the keyboard stays put until the button has done its job
  FASTAP = true; try { b.click(); } finally { FASTAP = false; }
}, { passive: false });
// 2) Nothing scrolls behind a sheet: a drag on a sheet that has nothing to scroll is ignored.
// (Listens on the sheet layer only, so ordinary page and reel scrolling never waits on it.)
function stayPut(e) {
  const ov = e.target.closest && e.target.closest(".ov,.wiz"); if (!ov) return;
  let el = e.target;
  for (; el && el !== ov; el = el.parentElement) { const cs = getComputedStyle(el); if (/(auto|scroll)/.test(cs.overflowY + cs.overflowX) && (el.scrollHeight > el.clientHeight + 1 || el.scrollWidth > el.clientWidth + 1)) return; }
  if (e.cancelable) e.preventDefault();
}
$("#sheet").addEventListener("touchmove", stayPut, { passive: false });   // the full-screen wizards add it to themselves
// 3) The keyboard. Two marks on <html>, and every frozen bar in the app follows them (styles: the "keyboard" block in sheets.css):
//    .typing = you're in a box that brings up a keyboard. Set the moment you tap in, before the keyboard moves: nothing floats.
//    .kb     = the keyboard is up (measured): pop-ups fit the space above it and the box you're in is centered there.
// Measured against the tallest the screen has been at this width. Never compare with innerHeight: in a Safari tab it stays
// put when the keyboard opens, but in the app opened from the home screen it shrinks along with it, so the two always match.
const NOKEYS = /^(checkbox|radio|button|submit|reset|file|range|color)$/, PICKER = /^(date|time|month|week|datetime-local)$/;
const typing = () => { const a = document.activeElement; return !!a && (a.matches("textarea") || a.matches("input") && !NOKEYS.test(a.type)); };
const touchPhone = matchMedia("(pointer:coarse)"), TALL = {};
let kbFor = null;   // the box the keyboard has been up for: if it then goes away and the box is still active (Android's back button), the bars return
function fitViewport() {
  const vv = window.visualViewport, r = document.documentElement, a = document.activeElement; if (!vv) return;
  const w = Math.round(vv.width), t = typing(); TALL[w] = Math.max(TALL[w] || 0, vv.height);
  const kb = t && TALL[w] - vv.height > 120; if (kb) kbFor = a; else if (kbFor !== a) kbFor = null;
  r.classList.toggle("kb", kb);
  r.classList.toggle("typing", kb || t && touchPhone.matches && !PICKER.test(a.type) && !kbFor);
  const set = (k, v) => kb ? r.style.setProperty(k, v + "px") : r.style.removeProperty(k);
  set("--vvh", vv.height); set("--vvt", vv.offsetTop); set("--kbh", Math.max(0, innerHeight - vv.height));
}
const fitSoon = () => setTimeout(fitViewport, 50);   // after a redraw or a closed pop-up: a box that's gone doesn't always say so
// The box you're typing in sits in the middle of the space left above the keyboard, in pop-ups, wizards and plain pages. Runs once
// the keyboard has settled (and again if it changes size), never while you scroll. A box taller than the space lines up with its top; one near the
// end goes as far up as the pop-up scrolls (its Save button ends right on the keyboard).
let ctT = null;
function centerTyping() {
  fitViewport(); const e = document.activeElement; if (!typing() || !document.documentElement.classList.contains("kb")) return;
  const s = e.closest(".wz-body,.sheet"), vv = visualViewport, b = e.getBoundingClientRect(), r = s ? s.getBoundingClientRect() : { top: vv.offsetTop, bottom: vv.offsetTop + vv.height };
  const top = b.height > r.bottom - r.top - 24 ? b.top - r.top - 12 : b.top + b.height / 2 - (r.top + r.bottom) / 2;
  if (Math.abs(top) > 2) (s || window).scrollBy({ top, behavior: matchMedia("(prefers-reduced-motion:reduce)").matches ? "auto" : "smooth" });
}
const centerSoon = ms => { clearTimeout(ctT); ctT = setTimeout(centerTyping, ms); };
addEventListener("touchmove", () => clearTimeout(ctT), { passive: true });   // your finger wins
if (window.visualViewport) { visualViewport.addEventListener("resize", () => { fitViewport(); centerSoon(120); }); visualViewport.addEventListener("scroll", fitViewport); fitViewport(); }
addEventListener("focusin", () => { fitViewport(); if (typing()) centerSoon(document.documentElement.classList.contains("kb") ? 90 : 420); });
// 4) Only the layer on top can be used: the keyboard's up / down arrows (and a screen reader) can't wander into a page behind a pop-up.
function layersInert() {
  const wiz = $("#wiz"), ls = layers(), asked = !!$("#ask"), set = (e, on) => { if (e && e.inert !== on) e.inert = on; };
  set($("#app"), !!wiz || !!ls.length || asked); set($("#tabs"), !!wiz || !!ls.length || asked); set(wiz, !!ls.length || asked);
  ls.forEach((l, i) => set(l, asked || i < ls.length - 1)); fitSoon(); tourTick();
}
// Proper Case shows as you type (whatever the keyboard does), as long as you're typing at the end of the box.
addEventListener("input", e => {
  const t = e.target; if (e.isComposing || !t.dataset || !("name" in t.dataset) || !t.value || t.selectionStart !== t.value.length) return;
  const v = nameCase(t.value); if (v !== t.value) t.value = v;
});
addEventListener("focusout", e => {
  fitSoon();
  const t = e.target; // Proper Case for names, venues, roles, titles ("jess moreno" becomes "Jess Moreno")
  if (t.dataset && "name" in t.dataset && t.value) t.value = nameCase(t.value);
});
