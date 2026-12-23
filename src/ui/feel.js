// Feel: first-tap buttons, the tab bar on touchstart, fitting the screen while the keyboard is up.
// 1) Taps register the first time. iOS can swallow a tap that lands while a list is still gliding, or while the
//    keyboard is closing (the button moves under your finger). Buttons act on the finger lifting instead.
const FAST = ".chip.two button,.w-s,.opill,.dchg,.cj-d,.cj-h button,.btn,.btn2,.chip,.plus,.back,.lnk,.pencil,.invt,.more,.seg button,.unit button,.tip button";
// The tab bar acts the moment your finger lands, so it works even while a list is still gliding (Chrome waits for the glide to stop otherwise).
$("#tabs").addEventListener("touchstart", e => { const b = e.target.closest("button[data-t]"); if (!b || e.touches.length > 1) return; if (e.cancelable) e.preventDefault(); tab(b.dataset.t); }, { passive: false });
let ft = null;
addEventListener("touchstart", e => { const b = e.target.closest(FAST); ft = b && e.touches.length === 1 ? { b, x: e.touches[0].clientX, y: e.touches[0].clientY, t: Date.now() } : null; }, { passive: true });
addEventListener("touchmove", e => { if (ft && Math.hypot(e.touches[0].clientX - ft.x, e.touches[0].clientY - ft.y) > 10) ft = null; }, { passive: true });
addEventListener("touchend", e => {
  if (!ft) return; const { b, t } = ft, c = e.changedTouches[0]; ft = null;
  if (Date.now() - t > 700 || b.disabled || !b.isConnected || !b.contains(document.elementFromPoint(c.clientX, c.clientY))) return;
  e.preventDefault(); // no second, late click, and the keyboard stays put until the button has done its job
  b.click();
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
// 3) The keyboard: sheets fit the screen above it, and a hide-keyboard button shows while it's up.
const typing = () => { const a = document.activeElement; return a && (a.matches("textarea") || a.matches("input") && !/^(checkbox|radio|button|submit|file|range|color)$/.test(a.type)); };
function fitViewport() {
  const vv = window.visualViewport, r = document.documentElement; if (!vv) return;
  const kb = innerHeight - vv.height > 120 && typing();
  r.classList.toggle("kb", kb);
  if (kb) { r.style.setProperty("--vvh", vv.height + "px"); r.style.setProperty("--vvt", vv.offsetTop + "px"); }
  else { r.style.removeProperty("--vvh"); r.style.removeProperty("--vvt"); }
}
// In a pop-up or a wizard, the box you're typing in sits in the middle of the space left above the keyboard. Runs once the
// keyboard has settled (and again if it changes size), never while you scroll.
let ctT = null;
function centerTyping() {
  const e = document.activeElement, s = e && e.closest && e.closest(".wz-body,.sheet"); if (!s || !typing() || !document.documentElement.classList.contains("kb")) return;
  const r = s.getBoundingClientRect(), b = e.getBoundingClientRect(), head = s.querySelector(":scope > .shtop"), top = r.top + (head ? head.offsetHeight : 0);
  s.scrollBy({ top: b.top + b.height / 2 - (top + r.bottom) / 2, behavior: "smooth" });
}
const centerSoon = ms => { clearTimeout(ctT); ctT = setTimeout(centerTyping, ms); };
if (window.visualViewport) visualViewport.addEventListener("resize", () => centerSoon(120));
addEventListener("focusin", e => { if (e.target.closest && e.target.closest(".wz-body,.sheet")) centerSoon(document.documentElement.classList.contains("kb") ? 90 : 420); });
if (window.visualViewport) { visualViewport.addEventListener("resize", fitViewport); visualViewport.addEventListener("scroll", fitViewport); }
addEventListener("focusin", () => setTimeout(fitViewport, 50));
// Proper Case shows as you type (whatever the keyboard does), as long as you're typing at the end of the box.
addEventListener("input", e => {
  const t = e.target; if (e.isComposing || !t.dataset || !("name" in t.dataset) || !t.value || t.selectionStart !== t.value.length) return;
  const v = nameCase(t.value); if (v !== t.value) t.value = v;
});
addEventListener("focusout", e => {
  setTimeout(fitViewport, 50);
  const t = e.target; // Proper Case for names, venues, roles, titles ("jess moreno" becomes "Jess Moreno")
  if (t.dataset && "name" in t.dataset && t.value) t.value = nameCase(t.value);
});
