// Starts the app: one-time fixes, first draw, first sync, the service worker.
// v0.19: band gigs follow the band's split. Old sample payouts weren't your choices, so nothing starts locked.
if (!D.settings.splitV) { D.gigs.forEach(g => delete g.splitLock); D.settings.splitV = 1; }
linkInit();
syncSplits(); tidyLocks();
tipWatch();
vBoot();
if (!vResume()) render();
if (setupDue()) setupOpen();
if (signedIn()) pull().then(() => { loadMe().then(() => checkCalendars(false)); });
if ("serviceWorker" in navigator && location.protocol === "https:") navigator.serviceWorker.register("sw.js").catch(() => {});
