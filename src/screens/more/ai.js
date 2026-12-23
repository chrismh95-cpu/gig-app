// AI sorter (runs on the server, which holds the key and the monthly limit).
let AIBUSY = false;
function busy(on, text) {
  let el = $("#busy");
  if (!on) { if (el) el.remove(); return; }
  if (!el) { document.body.insertAdjacentHTML("beforeend", `<div id="busy" role="alertdialog" aria-live="polite" style="position:fixed;inset:0;z-index:999;background:rgba(242,242,245,.92);display:flex;flex-direction:column;align-items:center;justify-content:center;gap:14px;padding:30px;text-align:center"><div class="spin"></div><div class="t1" style="font-weight:800;font-size:18px"></div><div class="t2">Hang tight, this takes up to a minute. Keep the app open.</div></div>`); el = $("#busy"); }
  el.querySelector(".t1").textContent = text;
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
    const r = await api("/api/ai/sort", { method: "POST", body: { items, clients: D.clients.map(c => c.name), venues: D.venues.map(v => v.name), bands: D.bands.map(b => b.name),
      // Who books you where, so "Lakeside Inn" comes back with its agency.
      pairs: D.venues.flatMap(v => bookersOf(v.id).map(id => client(id)).filter(c => c && c.name !== v.name).map(c => `${v.name} is booked by ${c.name}`)), gigWords: D.cal.gigWords || [] } });
    D.cal.aiGroups = D.cal.aiGroups || {};
    (r.groups || []).forEach(g => D.cal.aiGroups[g.name] = { client: g.client, venue: g.venue, band: g.band || "", pay: g.pay, note: g.note });
    (r.items || []).forEach(x => { const l = send[+x.id]; if (l) kept[kindKey(l[0])] = { gig: x.gig, sure: x.sure !== false, why: x.why || "", group: x.gig === "no" ? "" : x.group }; });
    SYNC.aiLeft = r.left; syncSave();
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
    const { kinds, sent } = await aiSort(IMP.evs.filter(todo));
    IMP.evs.forEach(e => { if (!e.ai || !todo(e)) return; if (e.ai.gig === "yes") IMP.sel.add(e.key); else IMP.sel.delete(e.key); });
    if (!sent) toast("Nothing new for the AI: used what it said last time");
    IMP.qs = impQuestions(IMP.evs);
    IMP.ai = true; IMP.resume = false; IMP.filter = impFirst();
    impSheet();
  } catch (e) { toast(e.message); loadMe(); }   // a failed try can still count: show what's really left
  finally { AIBUSY = false; busy(false); }
}
const aiButton = () => SYNC.ai ? `<button class="btn" style="width:100%;margin-top:12px" ${AIBUSY ? "disabled" : ""} onclick="this.disabled=true;aiSortQueue()">✨ Sort with AI${SYNC.aiLeft != null ? ` <span style="opacity:.7;font-weight:500">· ${SYNC.aiLeft} left this month</span>` : ""}</button><p class="hint" style="margin:8px 2px 0">What the AI gets: each event's title, times, place and notes, plus your client, venue and band names. They go to Claude, made by a company called Anthropic.</p>` : "";
