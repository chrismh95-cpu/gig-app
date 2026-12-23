// Opens the saved data and saves it again after every change.
// D (the saved data) and the rules that read it live in src/logic; the build puts them in ahead of this script.
D = loadSaved();
// keepData = save without redrawing the page (a box you just left: nothing may move under your finger).
function keepData() { if (!D.links) D.links = []; numberGigs(D); syncSplits(); tidyLocks(); tidySkips(); autoInvoice(D); store(JSON.stringify(D)); schedulePush(); }
function save() { keepData(); render(); }
