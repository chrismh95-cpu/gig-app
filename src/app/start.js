// Starts the app: one-time fixes, first draw, first sync, the service worker.
// v0.19: band gigs follow the band's split. Old sample payouts weren't your choices, so nothing starts locked.
if (!D.settings.splitV) { D.gigs.forEach(g => delete g.splitLock); D.settings.splitV = 1; }
linkInit();
syncSplits(); tidyLocks();
vBoot();
tipWatch();   // after the pieces: some replace the functions he watches
if (!vResume()) render();
if (setupDue()) setupOpen();
// Ask the phone to keep this app's saved data for good (it may otherwise clear a web page's data it thinks isn't being used).
if (!PREVIEW && (D.gigs.length || signedIn()) && navigator.storage && navigator.storage.persist) navigator.storage.persist().catch(() => {});
if (signedIn()) pull().then(() => { loadMe().then(() => { aiPickup(); checkCalendars(false); }); });
// ---- New versions ----
// The phone fetches a new version in the background, but what's on screen keeps running the old one until the app is opened again,
// and an app on the home screen can stay open for days. So: it looks for one each time you come back to the app, and once it's here
// the app starts itself over on the same page, at a moment when nothing is open, typed, or under your finger. If you're in the
// middle of something, a small button waits at the top instead. (A locked preview never changes, so none of this there.)
const AT_KEY = "gig-app-at";
let UPD = false, updTouch = 0;
["touchstart", "pointerdown", "keydown", "scroll"].forEach(k => addEventListener(k, () => updTouch = Date.now(), { passive: true, capture: true }));
const updBusy = () => layers().length > 0 || !!$("#ask") || !!$("#wiz") || !!TOUR || !!SW || !!OW || OWQ.length > 0 || SEL.for || typing() || AIBUSY || !!RB_U || Object.keys(RA.settled).length > 0;   // an Undo still on offer (it only lives until the page is left)
function updGo() {
  owFlush(true); try { sessionStorage.setItem(AT_KEY, JSON.stringify({ nav, people: ui.people, side: ui.moneySide, y: scrollY })); } catch (e) {}
  location.reload();
}
// quiet = you've only just come back to the app: nothing's lost by starting over right away.
function updReady(quiet) {
  if (PREVIEW) return; UPD = true; if (!updBusy() && (quiet || Date.now() - updTouch > 20000)) return updGo();
  if (!$("#upd")) document.body.insertAdjacentHTML("beforeend", `<button id="upd" class="upd" onclick="updGo()">New version ready. <b>Update</b></button>`);
}
function updBack() {   // where you were, after an update
  let a; try { a = JSON.parse(sessionStorage.getItem(AT_KEY)); sessionStorage.removeItem(AT_KEY); } catch (e) {} if (!a || !a.nav || !VIEWS[a.nav.tab] || !a.nav.stack.every(x => VIEWS[x.view])) return;
  nav = { tab: a.nav.tab, stack: a.nav.stack }; ui.people = a.people || ui.people; ui.moneySide = a.side || ui.moneySide; nav.stack.forEach((_, i) => history.replaceState({ d: i + 1 }, "")); render(); scrollTo(0, a.y || 0); toast("Updated to " + VERSION);
}
updBack();
if ("serviceWorker" in navigator && location.protocol === "https:") {
  const had = !!navigator.serviceWorker.controller; let since = Date.now();
  navigator.serviceWorker.addEventListener("controllerchange", () => { if (had) updReady(Date.now() - since < 6000 && updTouch < since); });
  navigator.serviceWorker.register("sw.js").then(reg => document.addEventListener("visibilitychange", () => { if (document.visibilityState !== "visible") return; since = Date.now(); if (UPD) updReady(true); else reg.update().catch(() => {}); })).catch(() => {});
}
