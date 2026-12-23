// More and Options. Options opens with the one list of everything you can turn off, and it all comes back from there.
const ra_more0 = VIEWS.more, ra_options0 = VIEWS.options;
const RA_OFF = [   // key, name, what goes with it, get, set (settings that had their own switch before keep it)
  ["tips", "Tips", "On each gig"], ["expenses", "Expenses", "Miles, gas, gear"], ["invoices", "Invoices", "Making and sending them"], ["marketing", "Follow-up and flyers", "Who to say hi to, posters"],
  ["tiers", "Gold, silver and bronze", "The little picks by your pay"], ["coach", "Coach", "The guide to getting more gigs"],
  ["fill", "Questions about blank details", "Who it was for, what it paid"], ["ask_show", "Missing times and places", "For gigs coming up"], ["ask_link", "Linking repeat gigs", ""], ["ask_contact", "Clients with no phone number", ""],
];
const ra_isOff = k => k === "tiers" ? !!D.settings.tiersOff : k === "coach" ? !!D.settings.coachOff : trackOff(k);
const RA_LEFT = ["expenses", "invoices", "marketing", "tiers", "ask_link", "ask_contact"];   // what Drummer Mode leaves out by itself
function ra_flip(k, on) { if (k === "tiers") { D.settings.tiersOff = !on; save(); } else if (k === "coach") { D.settings.coachOff = !on; save(); } else trackSet(k, !on); }
const ra_skipped = () => D.gigs.filter(g => g.skip && !g.quick && Object.keys(g.skip).some(k => g.skip[k])).length;
function ra_askAgain() { D.gigs.forEach(g => { if (!g.quick) delete g.skip; }); if (D.settings.off) delete D.settings.off.fill; save(); toast("Back on Needs you"); }
function ra_undismiss() { D.dismissed = {}; save(); toast("Back on Needs you"); }
function ra_mode(k) { D.settings.level = k; save(); toast(k === "simple" ? "Drummer Mode" : "Manager Mode"); }
function ra_track() {
  const s = D.settings, simple = ra_simple(), nd = Object.keys(D.dismissed || {}).length, ns = ra_skipped();
  const sw = ([k, l, sub]) => `<label class="row ra-sw" id="${{ tiers: "o_tiers", coach: "o_coach" }[k] || "o_off_" + k}"><div class="grow"><div class="t1">${l}</div>${sub ? `<div class="t2">${sub}</div>` : ""}</div><span class="switch"><input type="checkbox" ${ra_isOff(k) ? "" : "checked"} onchange="ra_flip('${k}',this.checked)" aria-label="${l}"><i></i></span></label>`;
  const back = (l, sub, fn) => `<div class="row"><div class="grow"><div class="t1">${l}</div><div class="t2">${sub}</div></div><button type="button" class="btn2 sm" onclick="${fn}">Bring back</button></div>`;
  return `<div id="o_mode">${sec("What the app shows you")}</div><div class="seg ra-modes">${[["simple", "Drummer Mode"], ["advanced", "Manager Mode"]].map(([k, l]) => `<button class="${(simple ? "simple" : "advanced") === k ? "on" : ""}" aria-pressed="${(simple ? "simple" : "advanced") === k}" onclick="ra_mode('${k}')">${l}</button>`).join("")}</div>
    <p class="hint" style="margin:8px 6px 12px">${simple ? "Drummer Mode leaves out invoices, expenses, tiers and follow-up. Nothing is deleted." : "Turn off what you don't care about. Nothing is deleted."}</p>
    <div class="card" id="o_track">${RA_OFF.filter(o => !simple || !RA_LEFT.includes(o[0])).map(sw).join("")}</div>
    ${nd || ns ? `<div class="card" style="margin-top:12px" id="o_gone">${nd ? back(`${plural(nd, "reminder")} you dismissed`, "They'd show up on Needs you again", "ra_undismiss()") : ""}${ns ? back(`${plural(ns, "gig")} you left blank on purpose`, "No client, no pay or no place", "ra_askAgain()") : ""}</div>` : ""}`;
}
function ra_options() {
  let h = ra_options0(); const a = h.indexOf('<div id="o_look">'), m = h.indexOf('<div id="o_mode">'), t = h.indexOf('<div id="o_tiers">'), c = h.indexOf('<div id="o_coach">'), f = h.indexOf('<div id="o_fine">');
  const tiers = D.settings.tiersOff || ra_simple() ? "" : h.slice(t, c).replace(' id="o_tiers"', ' id="o_cuts"').replace(/<label class="check"[\s\S]*?<\/label>/, "").replace(/<div id="o_cuts">([\s\S]*?)Tiers/, '<div id="o_cuts">$1Where gold starts');
  const plays = `<div class="card pad" style="margin-top:12px;padding-top:4px">${field("You play", select("s_plays", [...(D.settings.plays ? [] : [["", "Not picked yet"]]), ...PLAYS], D.settings.plays || "", 'onchange="D.settings.plays=this.value;save()"'))}</div>`;
  return h.slice(0, a) + ra_track() + h.slice(a, m) + plays + tiers + h.slice(f);
}
function ra_more() {
  let h = ra_more0(); const off = RA_OFF.filter(o => ra_isOff(o[0])).length;
  if (!shows("marketing")) h = h.replace(/<div class="mgrp"[\s\S]*?<\/button><\/div>/, "");
  if (ra_simple()) h = h.replace(/<details class="soonbox">[\s\S]*?<\/details>/, "");
  return h.replace("Dark mode, tiers, Picky, the fine print", off ? `Turn things on or off. ${off} off now` : "Turn things on or off, dark mode");
}
piece("a", "more", { label: "One off switch list", note: "Everything you can turn off is one list on top of Options, and comes back in one tap.", views: { more: ra_more, options: ra_options } });

// ---- Needs you: the same list, minus what's turned off ----
const ra_needsYou0 = needsYou, ra_moneyNeeds0 = moneyNeeds, ra_marketingNeeds0 = marketingNeeds;
function ra_kind(x) {
  const k = (x.key || "").split(":")[0], h = x.html;
  return k === "need" ? "fill" : k === "info" ? "ask_show" : k === "link" ? "ask_link" : k === "inv" ? "invoices" : h.includes("contactSheet()") ? "ask_contact" : h.includes("tipVerify()") ? "tips" : h.includes("needGo(") ? "fill" : "";
}
const ra_wants = x => { const k = ra_kind(x); return !k || !trackOff(k) && !(ra_simple() && RA_LEFT.includes(k)); };
const ra_needsYou = () => ra_needsYou0().filter(x => ra_wants(x) && !(/^info:/.test(x.key || "") && (gig(x.key.split(":")[1]) || {}).quick));
// With invoices off (or in Drummer Mode) money is one thing: who hasn't paid.
const ra_unpaid = gs => gs.filter(g => ra_left(g) > 0 && !g.needsInfo && !D.dismissed["late:" + g.id]).map(g => {
  const c = client(g.clientId), who = c ? c.name : g.title, ago = diff(today(), g.date);
  return { pri: ago >= 30 ? 2 : 1, urg: ago, ease: 1, key: "late:" + g.id, title: who + " hasn't paid", html: `<div class="row">${ring(who, tierOf(g.clientId))}<div class="grow"><div class="t1">${esc(who)} hasn't paid</div><div class="t2">${money(ra_left(g))}, ${fshort(g.date)}</div></div><button class="btn2 sm" onclick="ra_nudge('${g.id}')">Nudge</button></div>` };
}).sort((a, b) => b.urg - a.urg);
const ra_moneyNeeds = gs => !shows("invoices") ? ra_unpaid(gs) : ra_moneyNeeds0(gs).filter(ra_wants).map(x => ({ ...x, html: x.html.replace(/onclick="textReminder\('([^']+)'\)">Text</, `onclick="ra_nudge('$1')">Nudge<`) }));
const ra_marketingNeeds = () => !shows("marketing") ? [] : ra_marketingNeeds0().map(x => { const id = x.key.split(":")[1]; return { ...x, html: x.html.replace(/<a class="btn2 sm" href="sms[^>]*>Text<\/a>/, "").replace(/<\/div>$/, `<button class="btn2 sm" onclick="ra_hello('${id}')">Say hi</button></div>`) }; });
piece("a", "needs", { label: "Only what you want", note: "Same list as today, without what you've turned off. Nudges and hellos open with the words ready.", fns: { needsYou: ra_needsYou, moneyNeeds: ra_moneyNeeds, marketingNeeds: ra_marketingNeeds } });
VHOOKS.push(() => document.documentElement.classList.toggle("ra-simple", ra_simple() && Object.keys(VAREAS).some(a => vPick(a) === "a")));   // only where one of this version's pages is running
