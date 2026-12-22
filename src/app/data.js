// Opens the saved data and saves it again after every change.
// D (the saved data) and the rules that read it live in src/logic; the build puts them in ahead of this script.
D = loadSaved();
function save() { if (!D.links) D.links = []; numberGigs(D); syncSplits(); tidyLocks(); autoInvoice(D); store(JSON.stringify(D)); render(); schedulePush(); }
