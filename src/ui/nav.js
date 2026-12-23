// Getting around: the tabs, the page stack, the ↩ pill, and render() which draws the current page.
const TABS = [
  ["home", "Home", '<path d="M3 11l9-8 9 8v9a1 1 0 0 1-1 1h-5v-6H9v6H4a1 1 0 0 1-1-1z"/>'],
  ["gigs", "Gigs", '<rect x="3" y="4" width="18" height="17" rx="3"/><path d="M3 9h18M8 2v4M16 2v4"/>'],
  ["people", "People", '<circle cx="9" cy="8" r="4"/><path d="M2 21c0-4 3-6 7-6s7 2 7 6M17 4a4 4 0 0 1 0 8M22 21c0-3-2-5-4-5.5"/>'],
  ["money", "Money", '<path d="M12 2v20M17 6H9.5a3.5 3.5 0 0 0 0 7h5a3.5 3.5 0 0 1 0 7H6"/>'],
  ["more", "More", '<circle cx="5" cy="12" r="1.5"/><circle cx="12" cy="12" r="1.5"/><circle cx="19" cy="12" r="1.5"/>'],
];
// The pill is YOUR take-home, tinted by its tier; "of $X" shows the gig's total when you pay others. The client NAME carries the client's tier.

// Every kind of page has one home: gigs live in the Gigs tab; clients, venues, musicians and bands in People.
// Jumping across tabs leaves a "↩ <where you were>" pill (a gig shows as its number: "Gig #227").
const TABNAME = { home: "Home", gigs: "Gigs", people: "People", money: "Money", more: "More", admin: "Needs you", flyers: "Flyers", marketing: "Follow-up", coach: "Coach", profile: "Profile", options: "Options", settings: "Settings" };
// More tabs: tabs that don't have a spot on the tab bar (yet). They work like the others (pages jump to them, ↩ pills
// come back from them); the More button stays lit while you're in one, and tapping it goes back to More.
const MORETABS = ["admin", "flyers", "marketing", "coach", "profile", "options", "settings"];
// Open a tab and keep the ↩ pill (tab() clears it): for jumps like Home's "Go to Needs you ›".
function tab2(t) { const o = ui.origin; tab(t); ui.origin = o; render(); }
// Straight to the exact thing: a tab (or a Money page) and the spot on it. It scrolls to the middle and glows for a moment.
// Rule: anything that says "set this in …" goes to the box itself, never just to the page it's on. No keyboard pops up.
function goSpot(t, sel) {
  const here = nav.tab === t && !nav.stack.length;
  if (here) closeSheet(); else { if (nav.tab !== t || nav.stack.length) markOrigin(); closeSheet(); tab2(t); }
  spot(sel);
}
function goMoneySpot(view, id, sel) { openMoney(view, id); spot(sel); }
// The snake: a line runs once around the card, then around the exact box in it, which stays lit and fades out slowly.
let SPT = [];
function spotEnd() { SPT.forEach(clearTimeout); SPT = []; document.querySelectorAll(".snake").forEach(x => x.remove()); document.querySelectorAll(".spot").forEach(x => x.classList.remove("spot")); }
function snake(x, last) {
  const r = x.getBoundingClientRect(), p = 5, w = r.width + p * 2, h = r.height + p * 2, rad = Math.min((parseFloat(getComputedStyle(x).borderTopLeftRadius) || 11) + p, w / 2, h / 2);
  if (!r.width) return;
  const o = document.createElement("div"); o.className = "snake" + (last ? " last" : ""); o.setAttribute("aria-hidden", "true");
  o.style.cssText = `left:${r.left + scrollX - p}px;top:${r.top + scrollY - p}px;width:${w}px;height:${h}px`;
  const box = c => `<rect class="${c}" x="1.5" y="1.5" width="${w - 3}" height="${h - 3}" rx="${rad}" pathLength="100"/>`;
  o.innerHTML = `<svg width="${w}" height="${h}">${box("sn-g")}${box("sn-l")}</svg>`; document.body.appendChild(o);
}
function spot(sel) {
  const e = $("#app " + sel); if (!e) return; spotEnd(); { const d = e.closest("details:not([open])"); if (d) d.open = true; }
  const x = e.matches("input,select,textarea") && e.closest("label") || e, r = x.getBoundingClientRect(), up = x.closest(".card,.tl-i"), card = up && up !== x && up.offsetHeight < innerHeight * 1.6 ? up : null;
  if (r.height > innerHeight * .5) scrollBy(0, r.top - 90); else scrollBy(0, r.top + r.height / 2 - innerHeight * .42);
  x.classList.add("spot"); const go = (el, last) => { if (el.isConnected) snake(el, last); };
  if (card) { go(card); SPT.push(setTimeout(go, 1000, x, true)); } else go(x, true);
  SPT.push(setTimeout(spotEnd, card ? 6200 : 5200));
}
const moreTop = title => night(`<div class="moretop" ><button class="back" onclick="tab('more')">‹ More</button>${originPill()}</div><div class="top"><h1>${title}</h1></div>`);
const PEOPLE_SEG = { client: "clients", venue: "venues", musician: "musicians", band: "bands" };
function markOrigin() {
  const top = nav.stack[nav.stack.length - 1];
  if (!top) { ui.origin = { key: "tab:" + nav.tab, label: TABNAME[nav.tab] || "Back", fn: `tab('${nav.tab}')` }; return; }
  if (top.view === "gig" && gig(top.id)) { ui.origin = { key: "gig:" + top.id, label: gigLabel(gig(top.id)), fn: `openGig('${top.id}',0,0,1)` }; return; }
  if (MONEYP[top.view]) { ui.origin = { key: top.view + ":" + top.id, label: MONEYP[top.view](top.id), fn: `openMoney('${top.view}','${top.id || ""}',1)` }; return; }
  const o = { client, venue, musician: mus, band }[top.view]; const x = o && o(top.id);
  if (x) ui.origin = { key: top.view + ":" + top.id, label: x.name, fn: `openPeople('${top.view}','${top.id}',1)` };
  else ui.origin = { key: "tab:" + nav.tab, label: TABNAME[nav.tab] || "Back", fn: `tab('${nav.tab}')` };
}
// A client, venue, musician or band: always opens in People. ret = coming back through the pill (no new pill).
function openPeople(view, id, ret) {
  if (nav.tab !== "people" && !ret) markOrigin();
  closeSheet();
  if (nav.tab !== "people" || ret) { ui.people = PEOPLE_SEG[view] || "clients"; nav = { tab: "people", stack: [] }; }
  go(view, id);
}
// Everything about money lives in Money, a gig's expenses included. The name each page goes by on a ↩ pill.
const MONEYP = { month: m => MON[+m.slice(5) - 1] + " " + m.slice(0, 4), gigexp: id => gig(id) ? "Expenses, " + gigLabel(gig(id)) : "Expenses", expcat: k => (ECATS.find(x => x[0] === k) || ["", "Expenses"])[1], gear: () => "Gear", car: () => "Vehicle", invoices: () => "Invoices", invset: () => "Invoice settings" };
function openMoney(view, id, ret) {
  if (nav.tab !== "money" && !ret) markOrigin();
  closeSheet(); if (nav.tab !== "money" || ret) nav = { tab: "money", stack: [] };
  go(view, id);
}
// The "back to where you came from" pill: shows after a jump across tabs, hides on the page it points to.
function originPill() {
  const o = ui.origin, top = nav.stack[nav.stack.length - 1];
  if (!o || o.key === (top ? top.view + ":" + top.id : "tab:" + nav.tab)) return "";
  return `<button class="opill" onclick="const f=ui.origin.fn;ui.origin=null;${esc(o.fn)}" aria-label="Back to ${esc(o.label)}">↩ ${esc(o.label)}</button>`;
}
// Gig pages always live in the Gigs tab. Opened from somewhere else (a client, a venue, Home, Money), the Gigs tab
// comes up filtered to that client or venue (or unfiltered), so Back lands on that list with the reel on this gig.
function openGig(gid, k, id, keep) {
  if (nav.tab !== "gigs" && !keep) markOrigin();
  if (keep) { nav = { tab: "gigs", stack: [] }; }
  else if (!(nav.tab === "gigs" && !nav.stack.length)) {
    ui.gf = { client: "", venue: "", act: "", min: "", max: "" }; if (k) ui.gf[k] = id;
    ui.gigSort = "date"; ui.gigWhen = k ? "all" : gig(gid) && gig(gid).date < today() ? "past" : "up"; ui.gigRev = false; ui.sortChip = false; ui.gigN = STEP; SEL.for = "";   // Back lands on a list that has this gig in it
    nav = { tab: "gigs", stack: [] };
  }
  ui.focus = gid; ui.tlY = null; go("gig", gid);
}
let nav = { tab: "home", stack: [] };
const ui = { origin: null, open: {}, cseg: {}, help: "", gf: { client: "", venue: "", act: "", min: "", max: "" }, gigWhen: "up", gigN: 15, lim: {}, gigSort: "date", gigRev: false, sortChip: false, center: false, people: "clients", clientSort: "az", musSort: "role", musQ: "", moneyAct: "all", moneySide: "in", gearBy: "kind", bandLineup: {} };
function go(view, id) { leaveBox(); closeSheet(); nav.stack.push({ view, id }); history.pushState({ d: nav.stack.length }, ""); render(); scrollTo(0, 0); }
if ('scrollRestoration' in history) history.scrollRestoration = 'manual';
function back() { if (nav.stack.length) history.back(); }
addEventListener("popstate", () => {
  if (!ASK && typedIn(topLayer())) { history.pushState({ d: nav.stack.length }, ""); return leaveTop(); }   // a back swipe on a filled-in pop-up leaves the pop-up, not the page
  leaveBox(); if (ASK && !ASK.must) ASK.end(false); closeSheet(); nav.stack.pop(); render(); });
// Opening the Gigs tab always starts from the usual view: what's coming up, by date, no filters.
function tab(t) { leaveBox(); if (t !== ui.show) ui.show = ""; SEL.for = ""; ui.lim = {}; ui.origin = null; nav = { tab: t, stack: [] }; if (t === "gigs") { gigsReset(); ui.center = true; } if (t === "money") { ui.moneySide = "in"; ui.moneyMonth = ""; } if (t === "home") ui.homeGig = ""; scrollTo(0, 0); render(); }
function render() {
  resetRecU(); SW = null; if (SPT.length) spotEnd();
  const top = nav.stack[nav.stack.length - 1];
  const v = top ? VIEWS[top.view](top.id) : VIEWS[nav.tab]();
  $("#app").innerHTML = v; document.documentElement.dataset.tab = MORETABS.includes(nav.tab) ? "more" : nav.tab;   // whose color the page wears
  vBars(); guideTip();
  // Gigs open with your next gig in the middle of the screen: later gigs above, the ones you just played below.
  fitGigs(); segAnimate();
  if (SEL.for) selCount();
  $("#tabs").innerHTML = TABS.map(([k, l, p]) => `<button class="${nav.tab === k || (k === "more" && MORETABS.includes(nav.tab)) ? "on" : ""}" data-t="${k}" onclick="tab('${k}')" ${nav.tab === k ? 'aria-current="page"' : ""}><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${p}</svg>${l}</button>`).join("");
  tourTick();
}
// ======================================================================
// VIEWS
// ======================================================================
const VIEWS = {};
// ---- Picky on the page (the words are in data/guide.ts) ----
// "tour" = cards on each page, then the pick at the top · "btn" = just the pick · "off" = no Picky (Options › Picky).
const pickyMode = () => D.settings.pickyOff ? "off" : D.settings.pickyBtn ? "btn" : "tour";
function pickySet(k) { D.settings.pickyOff = k === "off"; D.settings.pickyBtn = k === "btn"; if (k === "tour") TSKIP.clear(); save(); }
function tipsAgain() { try { localStorage.removeItem(TIPS_KEY); } catch (e) {} TSKIP.clear(); render(); toast("He's back on every page"); }
const TSKIP = new Set();   // "Skip for now": back the next time the app opens
const tipFits = x => (!x.seg || x.seg === ui.people && nav.tab === "people" || x.seg === ui.moneySide && nav.tab === "money") && (x.k !== "g-exp-0" || !(D.settings.car || {}).mpg) && (!x.at || !!$("#app " + x.at));
// The tour cards left on this page, for the way you play (nobody's said = as a solo act).
function tourLeft() {
  const n = playTier() < 0 ? 1 : playTier(), off = tipsOff(), force = ui.show === nav.tab;
  return GUIDE.filter(x => x.tab === nav.tab && !x.more && n >= (x.from || 0) && (x.to == null || n <= x.to) && (force || !off[x.k]) && tipFits(x));
}
// One card at a time, right under what it explains. No card = the pick at the top of the page, for more whenever you want it.
// ui.show = a page Picky just sent you to: its tips show there even if you'd closed them.
function guideTip(moved) {
  document.querySelectorAll("#app .gtip,#app .pkbtn").forEach(x => x.remove());
  if (TOUR) return pickBtn();   // on a tour he has a panel of his own
  const m = pickyMode(); if (m === "off") return;
  const top = nav.stack.length, all = m === "tour" && !top && (D.gigs.length || nav.tab !== "home" && nav.tab !== "gigs") ? tourLeft() : [], left = all.filter(x => !TSKIP.has(x.k)), g = left[0];
  if (!g) return pickBtn();
  const e = $("#app " + (g.at || ".nh")), at = e.closest(".nh") || e;
  at.insertAdjacentHTML("afterend", `<div class="gtip"><div class="tip tour" data-tip="${g.k}"><div class="tr-t"><span class="who" aria-hidden="true">${picky(moved ? "wink" : "hi", 44)}</span><div class="grow"><p>${g.t}</p></div></div><div class="tr-b">${g.go ? `<button class="btn sm tipgo" onclick="tipDid('${g.k}');${g.go}">${g.l}</button>` : ""}<button class="lnk" onclick="tipSkip('${g.k}')">Skip for now</button><span class="tr-n">${left.length > 1 ? `${left.length - 1} more` : ""}</span><button class="lnk" onclick="tipDone('${g.k}')">Dismiss</button></div><p class="tr-w">Got it? Dismiss me and I won't bring it up again, unless you start the tips over in Options.${g.go || g.does ? " Doing it counts too." : ""}</p></div></div>`);
  if (moved) { const r = $("#app .gtip").getBoundingClientRect(); if (r.top < 60 || r.bottom > innerHeight - 110) scrollBy({ top: r.top + r.height / 2 - innerHeight * .42, behavior: matchMedia("(prefers-reduced-motion:reduce)").matches ? "auto" : "smooth" }); }
}
function tipSkip(k) { TSKIP.add(k); guideTip(1); }
// You did what the tip is about, from its button or on your own: it won't come up again. (`does` in data/guide.ts: what counts.)
function tipDid(k) { if (tipsOff()[k]) return; const s = ui.show; tipOff(k); ui.show = s; if ($(`#app .gtip [data-tip="${k}"]`)) guideTip(); }
function tipWatch() {
  const by = {}; GUIDE.forEach(x => (x.does || "").split(" ").filter(Boolean).forEach(f => (by[f] = by[f] || []).push(x.k)));
  Object.entries(by).forEach(([f, ks]) => { const was = window[f]; if (typeof was === "function") window[f] = function () {
    const off = tipsOff(), nu = ks.filter(k => !off[k]), sv = /save/i.test(f) && nu.length, n = sv && layers().length, d = sv && store();
    ks.forEach(tipDid); const r = was.apply(this, arguments);
    // A Save that was turned down (a name missing) isn't done: the tip comes back.
    if (sv && layers().length === n && store() === d) { const o = tipsOff(); nu.forEach(k => delete o[k]); localStorage.setItem(TIPS_KEY, JSON.stringify(o)); if (!n) guideTip(); }
    return r;
  }; });
}
// The Next gig card's tip is done once you've swiped it both ways.
const SWOPE = new Set();
function swiped(d) { SWOPE.add(d); if (SWOPE.size > 1) tipDid("g-home-next"); }
function tipDone(k) { tipOff(k); guideTip(1); }
// The pick: at the end of the page's top row. Tap it for everything he knows about the screen you're on.
function pickBtn() {
  const row = $("#app .nh .backrow,#app .nh .moretop") || $("#app .nh .kicker") || $("#app .nh h1") || $("#app .nh .top > div"); if (!row) return;
  row.classList.add("haspk"); row.insertAdjacentHTML("beforeend", `<button class="pkbtn" aria-label="Tips for this page" onclick="pickyHelp()">${picky("hi", 26)}</button>`);
}
const pageTips = () => { const top = nav.stack[nav.stack.length - 1]; return GUIDE.filter(x => (top ? x.view === top.view : x.tab === nav.tab) && tipFits(x)); };
function pickyHelp() {
  tourEnd(1); const l = pageTips(), any = GUIDE.filter(x => x.tab === "*");
  const all = [...l, ...any.slice(0, l.length > 3 ? 1 : 2)];
  pushSheet(shead("Tips for this page") + pickySays(l.length ? "Here's what I know about this one." : "Not much to it, this page. Here's what works everywhere.", "hi") +
    (l.length ? `<button class="btn" style="width:100%;margin-top:14px" onclick="tourStart('page')">Show me around this page</button>` : "") + `<div class="card" style="margin-top:14px">${all.map(x => `<div class="row pk-r"><div class="grow"><p>${x.t}</p>${x.go ? `<button class="lnk" onclick="closeSheet();${x.go}">${x.l} ›</button>` : ""}</div></div>`).join("")}</div>
    <button class="btn2" style="width:100%;margin-top:14px" onclick="tourStart('full')">Take the full tour</button><button class="lnk" style="display:block;margin:14px auto 0" onclick="goSpot('options','#o_picky')">Picky's options</button>`);
}
// The whole Needs you page. picky = he sent you, so he's there to explain it.
function needsGo(picky) { markOrigin(); ui.show = picky ? "admin" : ""; tab2("admin"); }
// Something real for a tip to open, straight to the exact thing: your next gig (its pay split, its status), the gig that's
// been owed longest, a client's emails, a band's backups, a venue.
function guideGig(k) {
  const t = today(), l = VG().filter(g => k === "owed" ? owed(g) > 0 : g.date >= t && g.status !== "cancelled").sort((a, b) => (a.date + (a.start || "")).localeCompare(b.date + (b.start || "")));
  const g = k === "split" ? l.find(g => band(g.act) && !g.cx) || l[0] : l[0]; if (!g) return toast(k === "owed" ? "Nobody owes you anything" : "Nothing coming up yet");
  openGig(g.id); if (k === "split") payoutForm(g.id); if (k === "status") spot(".stbar"); if (k === "owed") spot("#g_ext");
}
function guideClient(k) {
  const l = D.clients, c = k === "mail" && l.find(c => c.contacts.some(x => emailsOf(x).length > 0)) || l[0]; if (!c) return clientForm();
  openPeople("client", c.id); if (k === "mail") c.contacts.some(x => emailsOf(x).length) ? mailSheet(c.id) : contactForm(c.id);
}
function guideBand() { const b = D.bands[0]; if (!b) { ui.people = "bands"; return render(); } openPeople("band", b.id); backupForm(b.id); }
function guideVenue() { const v = D.venues[0]; v ? openPeople("venue", v.id) : (ui.people = "venues", render()); }
