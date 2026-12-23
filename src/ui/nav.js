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
const TABNAME = { home: "Home", gigs: "Gigs", people: "People", money: "Money", more: "More", admin: "Needs you", marketing: "Marketing", coach: "Coach", profile: "Profile", settings: "Settings" };
// More tabs: tabs that don't have a spot on the tab bar (yet). They work like the others (pages jump to them, ↩ pills
// come back from them); the More button stays lit while you're in one, and tapping it goes back to More.
const MORETABS = ["admin", "marketing", "coach", "profile", "settings"];
// Open a tab and keep the ↩ pill (tab() clears it): for jumps like Home's "Go to Needs you ›".
function tab2(t) { const o = ui.origin; tab(t); ui.origin = o; render(); }
const moreTop = title => night(`<div style="margin:2px 0 -4px;display:flex;gap:10px;align-items:center;flex-wrap:wrap"><button class="back" style="padding:0" onclick="tab('more')">‹ More</button>${originPill()}</div><div class="top"><h1>${title}</h1></div>`);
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
function go(view, id) { closeSheet(); nav.stack.push({ view, id }); history.pushState({ d: nav.stack.length }, ""); render(); scrollTo(0, 0); }
if ('scrollRestoration' in history) history.scrollRestoration = 'manual';
function back() { if (nav.stack.length) history.back(); }
addEventListener("popstate", () => { if (ASK && !ASK.must) ASK.end(false); closeSheet(); nav.stack.pop(); render(); });
// Opening the Gigs tab always starts from the usual view: what's coming up, by date, no filters.
function tab(t) { if (t !== ui.show) ui.show = ""; SEL.for = ""; ui.lim = {}; ui.origin = null; nav = { tab: t, stack: [] }; if (t === "gigs") { gigsReset(); ui.center = true; } if (t === "money") ui.moneySide = "in"; if (t === "home") ui.homeGig = ""; scrollTo(0, 0); render(); }
function render() {
  resetRecU(); SW = null;
  const top = nav.stack[nav.stack.length - 1];
  const v = top ? VIEWS[top.view](top.id) : VIEWS[nav.tab]();
  $("#app").innerHTML = v; document.documentElement.dataset.tab = MORETABS.includes(nav.tab) ? "more" : nav.tab;   // whose color the page wears
  if (!top) guideTip();
  // Gigs open with your next gig in the middle of the screen: later gigs above, the ones you just played below.
  fitGigs(); segAnimate();
  if (SEL.for) selCount();
  $("#tabs").innerHTML = TABS.map(([k, l, p]) => `<button class="${nav.tab === k || (k === "more" && MORETABS.includes(nav.tab)) ? "on" : ""}" data-t="${k}" onclick="tab('${k}')" ${nav.tab === k ? 'aria-current="page"' : ""}><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${p}</svg>${l}</button>`).join("");
}
// ======================================================================
// VIEWS
// ======================================================================
const VIEWS = {};
// Picky's pointer for this page, for the way you play: right under the thing it explains, one at a time. Tapping it opens that thing.
// ui.show = a page Picky just sent you to: its tip shows there even if you'd closed it, so there's always more to read.
function guideTip() {
  if (D.settings.pickyOff || !D.gigs.length && nav.tab !== "people") return;
  const n = playTier(), off = tipsOff(), force = ui.show === nav.tab; if (n < 0 && !force) return;
  const g = GUIDE.filter(x => x.tab === nav.tab && (force || n >= x.from && (x.to == null || n <= x.to) && !off[x.k]) && (!x.seg || x.seg === ui.people || x.seg === ui.moneySide) && (x.k !== "g-exp-0" || !(D.settings.car || {}).mpg) && (!x.at || $("#app " + x.at))).sort((a, b) => b.from - a.from)[0];
  const at = g && ($("#app " + (g.at || "[data-guide]")) || $("#app .gtop") || $("#app .top")); if (!at) return;
  (at.closest(".nh") || at).insertAdjacentHTML("afterend", `<div class="gtip">${tip(g.k, g.t, 0, { go: g.go, l: g.l, force })}</div>`);
}
// The whole Needs you page. picky = he sent you, so he's there to explain it.
function needsGo(picky) { markOrigin(); ui.show = picky ? "admin" : ""; tab2("admin"); }
// Something real for a tip to open: the next gig, the gig that's been owed longest, a client.
function guideGig(k) {
  const t = today(), l = VG().filter(g => k === "owed" ? owed(g) > 0 : g.date >= t && g.status !== "cancelled").sort((a, b) => (a.date + (a.start || "")).localeCompare(b.date + (b.start || "")));
  l.length ? openGig(l[0].id) : toast(k === "owed" ? "Nobody owes you anything" : "Nothing coming up yet");
}
function guideClient(k) { const c = k === "lead" && D.clients.find(c => !c.lead) || D.clients[0]; c ? openPeople("client", c.id) : clientForm(); }
