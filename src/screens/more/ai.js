// AI sorter (runs on the server, which holds the key and the monthly limit).
let AIBUSY = false;
// While the app is busy with something long (the AI reading a calendar), the screen stays awake where the phone allows it.
let WAKE = null;
async function wake(on) {
  try {
    if (!on) { const w = WAKE; WAKE = null; if (w) await w.release(); }
    else if (!WAKE && navigator.wakeLock) { const w = WAKE = await navigator.wakeLock.request("screen"); w.addEventListener("release", () => { if (WAKE === w) WAKE = null; }); }
  } catch (e) { WAKE = null; }
}
document.addEventListener("visibilitychange", () => { if (document.visibilityState === "visible" && $("#busy")) wake(true); });   // the phone lets go of it when you leave: take it again on the way back
function busy(on, text) {
  let el = $("#busy"); wake(!!on);
  if (!on) { if (el) el.remove(); return; }
  if (!el) { document.body.insertAdjacentHTML("beforeend", `<div id="busy" role="alertdialog" aria-live="polite" style="position:fixed;inset:0;z-index:999;background:rgba(242,242,245,.92);display:flex;flex-direction:column;align-items:center;justify-content:center;gap:14px;padding:30px;text-align:center"><div class="spin"></div><div class="t1" style="font-weight:800;font-size:18px"></div><div class="t2">Hang tight, this takes up to a minute. Keep the app open.</div></div>`); el = $("#busy"); }
  el.querySelector(".t1").textContent = text;
}
// One AI job on the server, waited out. A long one sends blanks while it works; if the line still drops (the phone was put down,
// a tunnel), the server keeps the answer under the id sent with the job, and this asks for it until it's there. The job is never
// sent twice: that would count twice.
async function aiAsk(path, body, rid = uid() + uid()) {
  let r;
  try { r = await api(path, { method: "POST", body: { ...body, rid } }); }
  catch (e) { if (e.message !== "No connection to the server") throw e; r = await aiAnswer(rid); }
  if (!r || (r.error === undefined && !r.items && !r.clients && !r.gigs)) r = await aiAnswer(rid);   // the line dropped halfway through the answer
  if (r.error) throw new Error(r.error);
  return r;
}
async function aiAnswer(rid, tries = 50) {
  for (let i = 0; i < tries; i++) {
    await new Promise(z => setTimeout(z, i ? 4000 : 1500)); let a;
    try { a = await api("/api/ai/answer/" + rid); } catch (e) { if (e.message === "No connection to the server") continue; throw new Error("The AI's answer didn't make it back. Try again."); }
    if (a.status !== 202) return a;
  }
  throw new Error("The AI is taking a long time. Try again in a few minutes.");
}
// A calendar sort that was still running when the app was closed: which answer to ask for, and which kind of event each line was.
const AIWAIT = "gig-app-ai-wait";
function aiKeep(r, keys) {
  const kept = D.cal.ai = D.cal.ai || {}; D.cal.aiGroups = D.cal.aiGroups || {};
  (r.groups || []).forEach(g => D.cal.aiGroups[g.name] = { client: g.client, venue: g.venue, band: g.band || "", pay: g.pay, note: g.note });
  (r.items || []).forEach(x => { const k = keys[+x.id]; if (k) kept[k] = { gig: x.gig, sure: x.sure !== false, why: x.why || "", group: x.gig === "no" ? "" : x.group }; });
  if (r.left != null) { SYNC.aiLeft = r.left; syncSave(); }
}
// As the app opens: the answer to a sort it never heard back from, if the server has it (or is still working on it).
async function aiPickup() {
  let w; try { w = JSON.parse(lsGet(AIWAIT)); } catch (e) {} if (!w || !w.rid || !Array.isArray(w.keys) || Date.now() - w.at > 864e5 || !signedIn()) return lsSet(AIWAIT, null);
  try { const r = await aiAnswer(w.rid, 45); lsSet(AIWAIT, null); if (r.error || !r.items) return; aiKeep(r, w.keys); store(JSON.stringify(D)); schedulePush(); toast("The AI finished reading your calendar while you were away"); checkCalendars(false); }
  catch (e) { lsSet(AIWAIT, null); }
}
// The AI's answer for each kind of event is kept (D.cal.ai), so reopening the sort or sorting again never pays twice:
// only kinds it hasn't seen are sent. Nothing new = no AI call at all.
async function aiSort(evs) {
  // One line per kind of event, not per date, so a weekly residency counts once.
  const kinds = kindsOf(evs), dayName = d => DOW[pd(d).getDay()], kept = D.cal.ai = D.cal.ai || {};
  const send = kinds.filter(l => !kept[kindKey(l[0])]);
  const items = send.map((l, i) => ({ id: String(i), title: l[0].title, n: l.length, when: l.length > 1 ? `${l[0].date} to ${l[l.length - 1].date}, mostly ${mode(l.map(e => dayName(e.date)))}` : `${l[0].date} (${dayName(l[0].date)})`,
    time: l[0].start ? ftime(l[0].start) + (l[0].end ? "–" + ftime(l[0].end) : "") : "all day", place: (l[0].location || "").split("\n").join(", "), notes: (l[0].desc || "").slice(0, 200), pay: l[0].pay || 0 }));
  if (items.length) {
    const keys = send.map(l => kindKey(l[0])), rid = uid() + uid(); lsSet(AIWAIT, JSON.stringify({ at: Date.now(), rid, keys }));
    let r; try { r = await aiAsk("/api/ai/sort", { items, clients: D.clients.map(c => c.name), venues: D.venues.map(v => v.name), bands: D.bands.map(b => b.name),
      // Who books you where, so "Lakeside Inn" comes back with its agency.
      pairs: D.venues.flatMap(v => bookersOf(v.id).map(id => client(id)).filter(c => c && c.name !== v.name).map(c => `${v.name} is booked by ${c.name}`)), gigWords: D.cal.gigWords || [] }, rid); }
    catch (e) { if (!/long time|make it back/.test(e.message)) lsSet(AIWAIT, null); throw e; }   // still on its way: the next time the app opens asks for it
    lsSet(AIWAIT, null); aiKeep(r, keys);
  }
  kinds.forEach(l => { const a = kept[kindKey(l[0])]; if (a) l.forEach(e => e.ai = { ...a }); });
  store(JSON.stringify(D)); schedulePush();
  return { kinds, sent: items.length };
}
async function aiSortQueue() {
  if (AIBUSY) return; AIBUSY = true;
  busy(true, "AI is reading your calendar…");
  try {
    if (!(IMP && IMP.fromCal)) calBulk();
    // Reopened sort: what you already decided stays decided; only events you haven't sorted go through.
    const todo = e => !e.have && !(IMP.resume && D.cal.seen[e.key]);
    // The all-day events left off the list go to the AI too: anything it doesn't call "not a gig" joins the list.
    const hid = IMP.hid || [], { kinds, sent } = await aiSort([...IMP.evs.filter(todo), ...hid]), up = hid.filter(e => e.ai && e.ai.gig !== "no");
    if (up.length) { IMP.evs.push(...up); IMP.hid = hid.filter(e => !up.includes(e)); IMP.evs.sort((a, b) => (a.date + a.start).localeCompare(b.date + b.start)); }
    IMP.evs.forEach(e => { if (!e.ai || !todo(e)) return; if (e.ai.gig === "yes") IMP.sel.add(e.key); else IMP.sel.delete(e.key); });
    if (!sent) toast("Nothing new for the AI: used what it said last time");
    IMP.qs = impQuestions(IMP.evs);
    IMP.ai = true; IMP.resume = false; IMP.filter = impFirst();
    impSheet();
  } catch (e) { toast(e.message); loadMe(); }   // a failed try can still count: show what's really left
  finally { AIBUSY = false; busy(false); }
}
const aiButton = () => SYNC.ai ? `<button class="btn" style="width:100%;margin-top:12px" ${AIBUSY ? "disabled" : ""} onclick="this.disabled=true;aiSortQueue()">✨ Sort with AI${SYNC.aiLeft != null ? ` <span style="opacity:.7;font-weight:500">· ${SYNC.aiLeft} left this month</span>` : ""}</button><p class="hint" style="margin:8px 2px 0">What the AI gets: each event's title, times, place and notes, plus your client, venue and band names. They go to Claude, made by a company called Anthropic.</p>` : "";
