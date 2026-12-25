// Calendar link: your calendar → the app ("gig or not?" cards), the app → your calendar, deleted events.
// A gig whose event was deleted from your calendar: upcoming or recent ones only (old history stays put).
// Never touches the calendar itself: the app can't edit or delete your calendar events.
async function calPrune(loaded) {
  const from = addD(today(), -30), gone = [];
  for (const c of loaded) {
    if (!c.evs.length) continue; // an empty calendar is more likely a hiccup than a wipe
    const keys = new Set(c.evs.map(e => e.key));
    gone.push(...D.gigs.filter(g => g.calSrc === c.src && g.calKey && !keys.has(g.calKey) && g.date >= from && g.status !== "cancelled"));
  }
  if (!gone.length) return 0;
  if (gone.length > 5 && !await ask(`${gone.length} gigs are gone from your calendar`, "Take them out of the app too? Ones you'd filled in are marked Cancelled, not deleted.", { yes: "Take them out", no: "Keep them", must: true })) { gone.forEach(g => g.calSrc = "kept"); return 0; }
  const drop = new Set(gone.filter(g => g.needsInfo).map(g => g.id));
  gone.forEach(g => { if (!drop.has(g.id)) { g.status = "cancelled"; g.notes = `Deleted from your calendar ${fshort(today())}.` + (g.notes ? "\n" + g.notes : ""); } });
  D.gigs = D.gigs.filter(g => !drop.has(g.id));
  return gone.length;
}
// Said wherever a calendar gets linked.
const CAL_NOTE = `<p class="hint" style="margin:8px 0 0"><b>Anyone who has a public calendar's link can see everything in that calendar.</b> The link is saved on this app's server. Safest is a separate calendar with only your gigs in it.</p>`;
let CALQ = null; // calendar events waiting for "gig or not?"
function calHTML() {
  if (PREVIEW) return `<div class="card pad"><div class="t1">Bring in a calendar file</div><p class="hint" style="margin:4px 0 0">The preview can't link a calendar or use the AI, but it can read a calendar file: “Import from Apple Calendar”, further down.</p></div>` + mc_card();
  if (!signedIn()) return `<div class="card pad soon"><div class="t1">Link your calendar</div><div class="t2">Create an account above first.</div></div>`;
  const urls = SYNC.calUrls || [], c = D.cal, webcal = SYNC.feed ? SYNC.feed.replace(/^https?:/, "webcal:") : "";
  return `<div class="card pad"><div class="t1">Your calendar → this app</div>
    <p class="hint" style="margin:4px 0 0">New events show up in Needs you, and you swipe: gig or not. Get the link on your iPhone: Calendar › Calendars › ⓘ next to a calendar › turn on Public Calendar › Share Link › Copy.</p>
    ${CAL_NOTE}
    ${urls.map((u, i) => `<div class="row" style="padding:10px 0"><div class="grow"><div class="t1">${/icloud/.test(u) ? "iCloud calendar" : esc(new URL(u).hostname)}</div><div class="t2">…${esc(u.slice(-10))}</div></div><button class="btn2 sm danger" onclick="removeCal(${i})">Unlink</button></div>`).join("")}
    ${field("Paste a calendar link", input("cal_new", "", 'data-add="addCal" placeholder="webcal://…" autocapitalize="off" autocorrect="off"'))}
    <div class="btns" style="margin-top:10px"><button class="btn2" onclick="addCal()">Link it</button>${urls.length ? `<button class="btn" onclick="checkCalendars(true)">Check now</button>` : ""}</div>
    ${urls.length ? `<button class="btn2" style="width:100%;margin-top:10px" onclick="calResume()">Resume sorting</button><p class="hint" style="margin:6px 2px 0">Reopens the list from the past year, skipped events included, so you can add one that was missed. Nothing is scanned again.</p>` : ""}
    <label class="check" style="padding:12px 0 0"><input type="checkbox" ${c.skipAllDay ? "checked" : ""} onchange="D.cal.skipAllDay=this.checked;save()"><div class="grow"><div class="t1">Ignore all-day events</div><div class="t2">Birthdays, holidays, days off. Ones that look like work still come through${CALHID.length ? ` · ${CALHID.length} left out right now` : ""}</div></div></label>
    ${field("Count as gigs when they have these words", input("cal_gwords", (c.gigWords || []).join(", "), 'onchange="D.cal.gigWords=this.value.split(\',\').map(x=>x.trim()).filter(Boolean);save()"'))}
  </div>
  <div class="card pad" style="margin-top:12px"><div class="t1">This app → your calendar</div>
    <p class="hint" style="margin:4px 0 12px">Your gigs show up in Apple Calendar (and anything that reads it, like your Life dashboard) and stay up to date by themselves. Inquiries and cancelled gigs stay out. Gigs that came from your calendar aren't sent back, so nothing shows up twice.</p>
    ${webcal ? `<div class="btns"><a class="btn" href="${esc(webcal)}">Add to Apple Calendar</a><button class="btn2" onclick="navigator.clipboard.writeText('${esc(SYNC.feed)}').then(()=>toast('Link copied'))">Copy link</button></div>
    <label class="check" style="padding:12px 0 0"><input type="checkbox" ${c.feedAll ? "checked" : ""} onchange="D.cal.feedAll=this.checked;save()"><div class="grow"><div class="t1">Also send gigs that came from my calendar</div><div class="t2">Only if you hide that calendar. Otherwise you'll see those gigs twice.</div></div></label>
    <p class="hint" style="margin:10px 0 0">Keep this link to yourself: anyone with it can see your gigs. <button class="back" style="padding:0;font-size:13px" onclick="resetFeed()">Make a new link</button></p>` : `<p class="hint">Loading…</p>`}
  </div>`;
}
async function addCal(id = "cal_new") {
  const u = val(id); if (!u) return toast("Paste a link first");
  try { const r = await api("/api/calendars", { method: "PUT", body: { urls: [...(SYNC.calUrls || []), u] } }); SYNC.calUrls = r.urls; syncSave(); render(); if ($("#calstart")) calStart(); toast("Calendar linked"); checkCalendars(true); }
  catch (e) { toast(e.message); }
}
async function removeCal(i) {
  if (!await ask("Unlink this calendar?", "Gigs already added stay.", { yes: "Unlink", danger: true })) return;
  try { const urls = (SYNC.calUrls || []).filter((_, k) => k !== i); const r = await api("/api/calendars", { method: "PUT", body: { urls } }); SYNC.calUrls = r.urls; syncSave(); render(); } catch (e) { toast(e.message); }
}
async function resetFeed() {
  if (!await ask("Make a new link?", "The old one stops working, so you'll add the new one to Apple Calendar again.", { yes: "New link" })) return;
  try { const r = await api("/api/feed/reset", { method: "POST" }); SYNC.feed = r.feed; syncSave(); render(); toast("New link made"); } catch (e) { toast(e.message); }
}
// Reopen the sort: every event from the past year, skipped ones included, with what the AI said last time. No new scan.
async function calResume() {
  try {
    busy(true, "Reading your calendar…");
    const r = mc_on() ? mc_answer() : await api("/api/calendar-events"), all = [];
    r.calendars.forEach((x, i) => { if (!x.ok) return; const src = srcOf((SYNC.calUrls || [])[i]); let evs = []; try { evs = parseICS(x.text); } catch (e) {} evs.forEach(e => { e.src = src; all.push(e); }); });
    const evs = calCandidates(all, true), kept = D.cal.ai || {};
    if (!evs.length && !(evs.hid || []).length) return toast(r.calendars.some(x => !x.ok) ? "Couldn't read your calendar. Try again in a minute." : "No events in the past year.");
    evs.forEach(e => { const a = kept[kindKey(e)]; if (a) e.ai = { ...a }; });
    IMP = { evs, q: "", range: "all", fromCal: true, resume: true, filter: "no", qs: [], ai: Object.keys(kept).length > 0, hid: evs.hid || [] };
    // Only events you've never sorted start ticked (when they look like gigs). What you skipped before stays unticked until you tick it.
    IMP.sel = new Set(evs.filter(e => !e.have && !D.cal.seen[e.key] && (e.ai ? e.ai.gig === "yes" : looksLikeGig(e))).map(e => e.key));
    // Anything the AI couldn't call and you never answered: the question card comes first, a kind at a time, then step 2 as usual.
    IMP.qs = impQuestions(evs); if (IMP.qs.length) IMP.filter = impFirst();
    impSheet();
  } catch (e) { toast(e.message); }
  finally { busy(false); }
}
// All-day events are mostly birthdays and days off, so with "Ignore all-day events" on they stay off the list. Never the ones that
// look like work (a "$300", one of your gig words, a client, venue or band you have), and never without a count: CALHID is what's
// hidden right now, and the sort list offers "Show them". ("Birthday" alone doesn't count as work here: an all-day birthday is
// somebody's birthday. "Birthday party" still does.)
let CALHID = [];
const allDayWork = e => { const t = (e.title + " " + (e.desc || "")).toLowerCase(); return !!guessPay(e) || gigWords().some(w => w !== "birthday" && t.includes(w)) || (m => !!(m.clientId || m.venueId || m.act))(guessGig(e)); };
const allDayHide = e => D.cal.skipAllDay && !e.start && !e.have && !allDayWork(e);
// Events to offer. all = for reopening the sort: also the ones already sorted or already gigs (marked `have`).
// The list it returns carries `.hid`: the all-day events left off it.
function calCandidates(evs, all) {
  if (reconcile(evs)) { store(JSON.stringify(D)); schedulePush(true); }
  const have = new Set(D.gigs.map(g => g.calKey).filter(Boolean)), c = D.cal, from = addD(today(), -365), no = c.notGig || {};
  const seenKeys = new Set(); let quiet = 0;
  const ok = evs.filter(e => {
    const alt = e.date + "|" + e.start + "|" + normTitle(e.title); if (seenKeys.has(e.key) || seenKeys.has(alt)) return false; seenKeys.add(e.key); seenKeys.add(alt);
    if (e.date < from || (!all && (have.has(e.key) || c.seen[e.key]))) return false;
    // A repeating event you've said isn't a gig (D.cal.notGig, by the event's own id): its next dates don't ask again.
    if (!all && e.rec && no[e.uid]) { c.seen[e.key] = "no"; quiet++; return false; }
    return true;
  }).map(e => { const a = (c.ai || {})[kindKey(e)]; return { ...e, pay: guessPay(e), have: have.has(e.key), ...(a ? { ai: { ...a } } : {}) }; });   // with what the AI said last time, if it has seen this kind
  if (quiet) { store(JSON.stringify(D)); schedulePush(true); }
  const out = ok.filter(e => !allDayHide(e)); out.hid = ok.filter(allDayHide); if (!all) CALHID = out.hid;
  return out;
}
// Remembers "not a gig" for a whole repeating event, so next week's date doesn't ask again. Only when you said so yourself (a card,
// a box you unticked) or the AI was sure, and never while any date of it is a gig or still waiting on you: then it keeps asking.
function seriesNo(evs, wait = new Set()) {
  const c = D.cal, by = new Map(); c.notGig = c.notGig || {};
  evs.forEach(e => { if (!e.rec) return; if (!by.has(e.uid)) by.set(e.uid, []); by.get(e.uid).push(e); });
  if (!by.size) return;
  const gigs = new Set([...D.gigs.map(g => g.calKey).filter(Boolean), ...Object.keys(c.seen).filter(k => c.seen[k] === "gig")].map(k => k.slice(0, k.lastIndexOf("|"))));
  by.forEach((l, uid) => {
    if (gigs.has(uid) || l.some(e => wait.has(e.key))) delete c.notGig[uid];
    else if (l.some(e => e.told || (e.ai && e.ai.gig === "no" && e.ai.sure))) c.notGig[uid] = 1;
  });
}
async function checkCalendars(manual) {
  if (!mc_on() && (!signedIn() || !(SYNC.calUrls || []).length)) return;
  try {
    const r = mc_on() ? mc_answer() : await api("/api/calendar-events"), bad = r.calendars.filter(x => !x.ok);
    const loaded = r.calendars.map((x, i) => { if (!x.ok) return null; const src = srcOf((SYNC.calUrls || [])[i]); let evs = []; try { evs = parseICS(x.text); } catch (e) {} evs.forEach(e => e.src = src); return { src, evs }; }).filter(Boolean);
    const all = loaded.flatMap(c => c.evs);
    let changed = reconcile(all), pruned = await calPrune(loaded);
    if (changed || pruned) { store(JSON.stringify(D)); schedulePush(pruned <= 5); }   // more than 5 gone = you were asked, so that one is yours
    if (pruned) toast(`${pruned} gig${pruned === 1 ? "" : "s"} deleted from your calendar, so marked Cancelled here`);
    CALQ = calCandidates(all);
    // Events that match a template are clearly gigs: add them without asking.
    const auto = CALQ.filter(e => { const v = e.location && matchIn(splitLocation(e.location).name, D.venues); return findTemplate({ title: e.title, venueId: v ? v.id : "", start: e.start }); });
    if (auto.length) { auto.forEach(e => { addCalGig(e, D.cal.lastAct || "solo"); D.cal.seen[e.key] = "gig"; }); CALQ = CALQ.filter(e => !auto.includes(e)); store(JSON.stringify(D)); schedulePush(true); toast(auto.length + " new gig" + (auto.length === 1 ? "" : "s") + " added to your linked gigs"); }
    if (manual) { if (CALQ.length) calSort(); else toast(bad.length ? bad[0].error : "No new events. All caught up." + (CALHID.length ? ` ${plural(CALHID.length, "all-day event")} left out: “Resume sorting” shows them.` : "")); }
    if (!$("#sheet").innerHTML) manual ? render() : renderSoon();   // on its own (as the app opens): never under a finger
  } catch (e) { if (manual) toast(e.message); }
}
function calReview() {
  REOPEN = calReview;
  if (!CALQ || !CALQ.length) { if (D.gigs.some(g => g.needsInfo)) return batchFill(); closeSheet(); render(); return toast("All caught up"); }
  const e = CALQ[0], likely = looksLikeGig(e);
  openSheet(shead("Gig or not?", `<button class="back" onclick="sortLeave()">Later</button>`) +
    `<p class="hint" style="margin:0 4px">${CALQ.length} to go. Swipe right for a gig, left for not.${CALHID.length ? ` ${plural(CALHID.length, "all-day event")} left out: the list has them.` : ""}</p>
    <div id="calcard" class="card pad" style="touch-action:pan-y;margin-top:12px;user-select:none">
      <div style="display:flex;gap:12px;align-items:center">${cal(e.date)}<div class="grow" style="min-width:0"><div class="t1" style="font-size:19px;font-weight:800">${esc(e.title)}</div><div class="t2">${relDays(e.date)} · ${fdate(e.date)}${e.start ? " · " + ftime(e.start) : ""}</div></div>${e.pay ? pill(e.pay, gigTier(e.pay)) : ""}</div>
      ${e.location ? `<div class="t2" style="margin-top:10px;display:flex;gap:6px">${ICON.pin}<span>${esc(e.location.split("\n").join(", "))}</span></div>` : ""}
      ${likely ? `<span class="tag ap" style="margin-top:10px">Looks like a gig</span>` : ""}
    </div>
    ${field("If it's a gig, who's playing", select("cr_act", actOpts(), D.cal.lastAct || "solo", 'onchange="actPick(this)"'))}
    <div class="btns" style="margin-top:14px"><button class="btn2" onclick="calDecide(false)">✕ Not a gig</button><button class="btn" onclick="calDecide(true)">✓ Gig</button></div>
    <button class="back" style="width:100%;justify-content:center" onclick="calBulk()">See all ${CALQ.length} as a list</button>${aiButton()}`);
  swipeCard($("#calcard"));
}
function calDecide(isGig) {
  const e = CALQ.shift(), act = val("cr_act") || "solo";
  D.cal.seen[e.key] = isGig ? "gig" : "no";
  let g = null;
  if (isGig) { D.cal.lastAct = act; g = addCalGig(e, act); }
  seriesNo([Object.assign(e, { told: true })]);
  store(JSON.stringify(D)); schedulePush();
  calReview();
  if (g) toast(g.tplId ? "Added, filled in from “" + ((D.templates.find(t => t.id === g.tplId) || {}).name || "template") + "”" : "Added: " + e.title);
}
function calSort() { if (CALQ.length > 8 || CALQ.some(e => e.ai)) calBulk(); else calReview(); }
function calBulk() {
  IMP = { evs: CALQ.slice(), q: "", range: "all", fromCal: true, filter: "all", qs: [], hid: CALHID.slice() };
  IMP.evs.forEach(e => delete e.later);
  // Events the AI has already read keep its answer (no new scan): sure gigs ticked, and its open questions asked first.
  IMP.ai = IMP.evs.some(e => e.ai);
  IMP.sel = new Set(IMP.evs.filter(e => e.ai ? e.ai.gig === "yes" : looksLikeGig(e)).map(e => e.key));
  IMP.qs = impQuestions(IMP.evs); IMP.filter = impFirst();
  impSheet();
}
function swipeCard(el) {
  let x0 = null, dx = 0;
  el.addEventListener("touchstart", e => { x0 = e.touches[0].clientX; dx = 0; el.style.transition = "none"; }, { passive: true });
  el.addEventListener("touchmove", e => { if (x0 === null) return; dx = e.touches[0].clientX - x0; el.style.transform = `translateX(${dx}px) rotate(${dx / 30}deg)`; el.style.boxShadow = dx > 40 ? "0 0 0 3px var(--green)" : dx < -40 ? "0 0 0 3px var(--red)" : ""; }, { passive: true });
  el.addEventListener("touchend", () => {
    el.style.transition = "transform .2s"; x0 = null;
    if (Math.abs(dx) > 90) { el.style.transform = `translateX(${dx > 0 ? 500 : -500}px)`; setTimeout(() => calDecide(dx > 0), 150); }
    else { el.style.transform = ""; el.style.boxShadow = ""; }
  });
}
