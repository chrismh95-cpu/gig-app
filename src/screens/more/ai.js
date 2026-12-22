// AI sorter (runs on the server, which holds the key and the monthly limit).
let AIBUSY = false;
function busy(on, text) {
  let el = $("#busy");
  if (!on) { if (el) el.remove(); return; }
  if (!el) { document.body.insertAdjacentHTML("beforeend", `<div id="busy" role="alertdialog" aria-live="polite" style="position:fixed;inset:0;z-index:999;background:rgba(242,242,245,.92);display:flex;flex-direction:column;align-items:center;justify-content:center;gap:14px;padding:30px;text-align:center"><div class="spin"></div><div class="t1" style="font-weight:800;font-size:18px"></div><div class="t2">Hang tight, this takes up to a minute. Keep the app open.</div></div>`); el = $("#busy"); }
  el.querySelector(".t1").textContent = text;
}
async function aiSort(evs) {
  // One line per kind of event, not per date, so a weekly residency counts once.
  const kinds = kindsOf(evs), dayName = d => DOW[pd(d).getDay()];
  const items = kinds.map((l, i) => ({ id: String(i), title: l[0].title, n: l.length, when: l.length > 1 ? `${l[0].date} to ${l[l.length - 1].date}, mostly ${mode(l.map(e => dayName(e.date)))}` : `${l[0].date} (${dayName(l[0].date)})`,
    time: l[0].start ? ftime(l[0].start) + (l[0].end ? "–" + ftime(l[0].end) : "") : "all day", place: (l[0].location || "").split("\n").join(", "), notes: (l[0].desc || "").slice(0, 200), pay: l[0].pay || 0 }));
  const r = await api("/api/ai/sort", { method: "POST", body: { items, clients: D.clients.map(c => c.name), venues: D.venues.map(v => v.name), bands: D.bands.map(b => b.name), gigWords: D.cal.gigWords || [], skipWords: D.cal.skipWords || [] } });
  D.cal.aiGroups = D.cal.aiGroups || {};
  (r.groups || []).forEach(g => D.cal.aiGroups[g.name] = { client: g.client, venue: g.venue, pay: g.pay, note: g.note });
  (r.items || []).forEach(x => (kinds[+x.id] || []).forEach(e => e.ai = { gig: x.gig, sure: x.sure !== false, why: x.why || "", group: x.gig === "no" ? "" : x.group }));
  SYNC.aiLeft = r.left; syncSave(); store(JSON.stringify(D));
  return kinds;
}
async function aiSortQueue() {
  if (AIBUSY) return; AIBUSY = true;
  busy(true, "AI is reading your calendar…");
  try {
    if (!(IMP && IMP.fromCal)) calBulk();
    const kinds = await aiSort(IMP.evs.filter(e => !e.have));
    IMP.evs.forEach(e => { if (!e.ai) return; if (e.ai.gig === "yes") IMP.sel.add(e.key); else IMP.sel.delete(e.key); });
    // Questions: not sure first, then "probably not a gig" (so no real gig slips out), then "probably a gig". Biggest first in each.
    const rank = l => { const a = l[0].ai; return !a ? 9 : a.gig === "maybe" ? 0 : !a.sure && a.gig === "no" ? 1 : !a.sure ? 2 : 9; };
    IMP.qs = kinds.filter(l => rank(l) < 9).sort((a, b) => rank(a) - rank(b) || b.length - a.length).map(l => ({ evs: l, ask: l[0].ai.gig === "maybe" ? "maybe" : l[0].ai.gig }));
    IMP.ai = true; IMP.filter = "all";
    impSheet();
  } catch (e) { toast(e.message); }
  finally { AIBUSY = false; busy(false); }
}
const aiButton = () => SYNC.ai ? `<button class="btn" style="width:100%;margin-top:12px" ${AIBUSY ? "disabled" : ""} onclick="this.disabled=true;aiSortQueue()">✨ Sort with AI${SYNC.aiLeft != null ? ` <span style="opacity:.7;font-weight:500">· ${SYNC.aiLeft} left this month</span>` : ""}</button>` : "";
