// Opens the saved data and saves it again after every change.
// D (the saved data) and the rules that read it live in src/logic; the build puts them in ahead of this script.
// A save the phone wouldn't keep: a button that stays until one works again (it saves a backup file), and if you're signed in the
// next opening takes the online copy instead of trusting what's on the phone.
function saveFailed() {
  if (!$("#nosave")) document.body.insertAdjacentHTML("beforeend", `<button id="nosave" class="upd nosave" onclick="exportBackup()">This phone couldn't save. <b>Save a backup</b></button>`);
  if (signedIn() && !SYNC.stale) { SYNC.stale = true; syncSave(); }
}
function saveWorks() { const b = $("#nosave"); if (b) b.remove(); if (SYNC.stale) { SYNC.stale = false; syncSave(); } }
storeHooks({ fail: saveFailed, ok: saveWorks });
D = loadSaved();
// Another open copy of the app on this phone saved (a second tab): take what it saved, so this one never writes an older copy over it.
addEventListener("storage", e => {
  if (e.key !== KEY || e.newValue == null) return;
  try { const d = JSON.parse(e.newValue); if (!d || !Array.isArray(d.gigs) || e.newValue === JSON.stringify(D)) return; D = migrate(d); linkInit(); syncSplits(); tidyLocks(); setSync((() => { try { return JSON.parse(ls(SYNC_KEY)) || {}; } catch (x) { return {}; } })()); renderSoon(); } catch (x) {}
});
// keepData = save without redrawing the page (a box you just left: nothing may move under your finger).
function keepData() { if (!D.links) D.links = []; numberGigs(D); syncSplits(); tidyLocks(); tidySkips(); autoInvoice(D); store(JSON.stringify(D)); schedulePush(); }
function save() { keepData(); render(); }
