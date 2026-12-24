// Rival B, "Your call": you decide what the app tracks, and the whole app obeys.
// This file: the list of things that can be tracked, the switches, "Not now", the little menu, the Undo bar.
// The rule for every page in here: ask rb_on(k), never D.settings directly.
// Drummer Mode here: the gig, the pay, tips, who called, Coach. Set when this version's taskbar starts (10-pieces.js), so the other versions keep their own.
const rb_modes = () => Object.assign(FEATURES, { contacts: true, tips: true, picky: true, bands: false, expenses: false, flyers: false, links: false, stats: false });
// [key, area (whose color), name, what you'd see, "I don't track …"]
const RB_THINGS = [
  ["pay", "money", "Pay", "What each gig pays, what came in, who owes you", "pay"],
  ["tips", "money", "Tips", "A tips line on each gig", "tips"],
  ["invoices", "money", "Invoices", "Send them, see who hasn't paid, days to pay", "invoices"],
  ["splits", "money", "Paying the band", "Who gets what, and what's left for you", "band pay"],
  ["expenses", "money", "Expenses", "Gas, miles, parking, gear", "expenses"],
  ["clients", "people", "Clients", "Who booked you, and every gig you've done for them", "clients"],
  ["contacts", "people", "Phone numbers and emails", "Someone to call or text for each client", "contacts"],
  ["venues", "people", "Venue pages", "Load-in, parking and house PA for each place", "venues"],
  ["bands", "people", "Bands and players", "Who's on each gig, lineups, backups", "who played"],
  ["marketing", "gigs", "Follow-ups", "Who you haven't played for in a while", "follow-ups"],
  ["flyers", "gigs", "Flyers", "A poster for a gig, made from what's in the app", "flyers"],
  ["coach", "gigs", "Coach", "How to get more gigs and play them well", "Coach"],
  ["links", "gigs", "Linked gigs", "Change a repeating gig once, everywhere", "linked gigs"],
  ["tiers", "more", "Tiers", "Bronze, silver and gold, by what you take home", "tiers"],
  ["stats", "more", "Fun stats", "What a gig pays per hour, averages by client", "fun stats"],
  ["picky", "more", "Picky's tips", "The guitar pick who explains each page", "Picky"],
];
// Picky only talks in the app exactly as it ships (his words are written for those pages: vBoot in src/app/variants.js). Anywhere else his switch isn't listed.
const rb_things = () => RB_THINGS.filter(x => x[0] !== "picky" || vShipped());
const RB_AREAS = [["money", "Money"], ["people", "People"], ["gigs", "Getting gigs"], ["more", "Extras"]];
const RB_NEEDS = { splits: "pay", invoices: "pay", tiers: "pay", stats: "pay", contacts: "clients", marketing: "clients" };   // no use without the other one
const rb_thing = k => RB_THINGS.find(x => x[0] === k) || [k, "more", k, "", k];
// Its own switch (tiers, Coach and Picky already had one in today's app: both are kept in step) …
const rb_own = k => k === "picky" ? !D.settings.pickyOff : shows(k) && !(k === "tiers" && D.settings.tiersOff) && !(k === "coach" && D.settings.coachOff);
// … and whether you actually see it.
const rb_on = k => !k || rb_own(k) && (!RB_NEEDS[k] || rb_own(RB_NEEDS[k]));
const rb_are = k => `${rb_thing(k)[2]} ${["pay", "splits", "coach"].includes(k) ? "is" : "are"}`;
const rb_simple = () => D.settings.level === "simple";
function rb_put(k, on) {
  const s = D.settings; if (k === "tiers") s.tiersOff = !on; if (k === "coach") s.coachOff = !on; if (k === "picky") s.pickyOff = !on;
  trackSet(k, !on);
}
// The two presets set every switch at once. Any one can still be flipped afterwards. Nothing is ever deleted.
function rb_preset(k) {
  const s = D.settings; s.level = k; s.off = {}; s.on = {}; s.tiersOff = k === "simple"; s.coachOff = false; if (k !== "simple" && !document.documentElement.classList.contains("v-notips")) s.pickyOff = false;   /* his own switch stays as it was while he can't be seen */ delete s.notNow; save();
}
// ---- "Not now": gone for a week, then back on its own. D.settings.notNow = { id: the day it's back } ----
const rb_hid = id => ((D.settings.notNow || {})[id] || "") > today();
const RB_HIDN = { "home:just": "Just played, on Home", "home:owed": "Who owes you, on Home", "home:needs": "Needs you, on Home", "home:month": "This month, on Home", "home:up": "Coming up, on Home", "home:quiet": "Been a while, on Home", "money:year": "Last 12 months, in Money" };

// ---- The little menu: "Not now" and "I don't track this". Opened by the dots, or by pulling a row left. ----
let RB_M = null;   // { ks, id, key, name }
const rb_dots = (ks, id, name, cls = "") => `<button type="button" class="lnk rb-dots ${cls}" aria-label="Hide ${esc(name)}" data-k="${esc(ks)}" data-id="${esc(id)}" data-name="${esc(name)}" onclick="rb_menuOf(this)"><svg viewBox="0 0 24 24" width="20" height="20" fill="currentColor" aria-hidden="true"><circle cx="5" cy="12" r="2.1"/><circle cx="12" cy="12" r="2.1"/><circle cx="19" cy="12" r="2.1"/></svg></button>`;
function rb_menuOf(e) { const d = e.dataset; rb_menu(d.k, d.id, d.name, d.key); }
addEventListener("swmenu", e => rb_menuOf(e.target));
const RB_IC = { later: '<circle cx="12" cy="12" r="8.5"/><path d="M12 7v5l3.5 2"/>', off: '<path d="M6.5 6.5a8 8 0 1 0 11 0"/><path d="M12 3v8"/>', gone: '<path d="M6 6l12 12M18 6L6 18"/>', list: '<path d="M4 7h9M17 7h3M4 17h3M11 17h9"/><circle cx="15" cy="7" r="2"/><circle cx="9" cy="17" r="2"/>' };
const rb_ic = k => `<svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" aria-hidden="true">${RB_IC[k]}</svg>`;
function rb_menu(ks, id, name, key) {
  RB_M = { ks: (ks || "").split(",").filter(k => k && rb_own(k)), id: id || "", key: key || "", name: name || "this" };
  const row = (ic, t, sub, fn) => `<button class="row" onclick="${fn}"><span class="rb-mi">${rb_ic(ic)}</span><div class="grow"><div class="t1">${t}</div>${sub ? `<div class="t2">${sub}</div>` : ""}</div></button>`;
  pushSheet(shead("Hide this?") + `<p class="rb-mt">${esc(RB_M.name)}</p><div class="card rb-menu">` +
    (RB_M.id ? row("later", "Not now", "Comes back in a week", "rb_notNow()") : "") +
    RB_M.ks.map(k => row("off", rb_dontSay(k), rb_takes(k).length ? `Off everywhere, along with ${esc(rb_list(rb_takes(k).map(n => n.toLowerCase().replace("phone numbers and emails", "phone numbers, emails"))))}. Nothing is deleted` : "Off everywhere. Nothing is deleted", `rb_dont('${k}')`)).join("") +
    (RB_M.key ? row("gone", "This one's dealt with", "", "rb_gone()") : "") + `</div>`);
}
// Things you keep track of are "I don't track …". Things the app offers (Coach, Flyers, tiers, stats, Picky) are simply hidden.
const rb_dontSay = k => ["coach", "flyers", "tiers", "stats", "picky"].includes(k) ? `Hide ${esc(rb_thing(k)[2])}` : ["marketing", "links"].includes(k) ? `I don't use ${esc(rb_thing(k)[4])}` : `I don't track ${esc(rb_thing(k)[4])}`;
// Switching one thing off can take others with it (no clients: nobody to phone or follow up with). Said out loud, never a surprise.
const rb_takes = k => Object.keys(RB_NEEDS).filter(d => RB_NEEDS[d] === k && rb_own(d) && shows(d) !== false && rb_things().some(x => x[0] === d)).map(d => rb_thing(d)[2]);
// What the switches looked like before, for Undo.
const rb_snap = () => { const s = D.settings, o = {}; ["off", "on", "level", "tiersOff", "coachOff", "pickyOff", "notNow"].forEach(k => o[k] = s[k] === undefined ? undefined : JSON.stringify(s[k])); return () => { Object.entries(o).forEach(([k, v]) => v === undefined ? delete D.settings[k] : D.settings[k] = JSON.parse(v)); save(); }; };
function rb_notNow() {
  const back = rb_snap(), m = RB_M, s = D.settings; s.notNow = Object.fromEntries(Object.entries(s.notNow || {}).filter(([, d]) => d > today())); s.notNow[m.id] = addD(today(), 7); if (!RB_HIDN[m.id]) { s.notNowNames = { ...(s.notNowNames || {}), [m.id]: m.name }; }
  closeSheet(); save(); rb_undo("Hidden for a week", back, 1);
}
function rb_dont(k) {
  const back = rb_snap(), pile = !!$("#b_save"), typed = pile ? [...document.querySelectorAll("#sheet [id^=b_]")].filter(e => "value" in e && e.type !== "checkbox" && e.tagName !== "BUTTON").map(e => [e.id, e.value]) : []; closeSheet(); rb_put(k, false); if (pile) { BG ? batchDetails() : batchFill(); typed.forEach(([id, v]) => { const e = document.getElementById(id); if (e && e.closest(".f") && e.closest(".f").style.display !== "none") e.value = v; }); }   // told from inside the details pop-up: carry on there, one question fewer
  rb_undo(`${rb_are(k)} off${rb_wentWith(k)}`, back, 1);
}
const rb_list = w => w.length > 1 ? `${w.slice(0, -1).join(", ")} and ${w[w.length - 1]}` : w[0] || "";
const rb_wentWith = k => { const w = rb_takes(k); return w.length ? `. ${rb_list(w)} went with ${["pay", "splits", "coach"].includes(k) ? "it" : "them"}` : ""; };
function rb_gone() { const k = RB_M.key; closeTop(); if (k.startsWith("need:")) { const n = k.slice(5), gs = needGigs(n).filter(g => !g.needsInfo), was = gs.map(rb_back); skipNeed(gs, n); save(); return rb_undo(`Not asking about ${NEED_WORDS[n]} on ${plural(gs.length, "gig")}`, () => was.forEach(f => f()), 1); } D.dismissed[k] = { at: today(), reason: "" }; save(); rb_undo("Done with that one", () => { delete D.dismissed[k]; save(); }, 1); }
// ---- Undo: a bar over the taskbar for a few seconds, that says where the thing went ----
let RB_U = null;
function rb_undo(msg, back, where, keep) {   /* keep: Undo leaves the pop-up you're in open */
  rb_undoEnd(); document.querySelectorAll(".toast").forEach(x => x.remove());
  const e = document.createElement("div"); e.className = "rb-undo" + (layers().length ? " rb-over" : ""); e.setAttribute("role", "status");
  e.innerHTML = `<div class="grow"><b>${esc(msg)}</b>${where && nav.tab !== "track" ? `<button type="button" class="lnk" onclick="rb_goTrack()">Change it in More, What I track ›</button>` : ""}</div>${back ? `<button type="button" class="btn2 sm" onclick="rb_undoDo()">Undo</button>` : ""}`;
  document.body.appendChild(e); RB_U = { back, e, keep, at: nav.tab, t: setTimeout(rb_undoEnd, 9000) };
}
function rb_undoEnd() { if (RB_U) { clearTimeout(RB_U.t); RB_U.e.remove(); RB_U = null; } }
function rb_undoDo() { const u = RB_U; rb_undoEnd(); if (u && u.back) { const pile = !!$("#b_save"); if (!u.keep) closeSheet(); u.back(); if (pile) BG ? batchDetails() : batchFill(); toast("Put back"); } }
function rb_goTrack() { rb_undoEnd(); markOrigin(); closeSheet(); tab2("track"); }
// A page about something that's off: says so, and switches it back on right there.
const rb_offCard = k => `<div class="card pad rb-off"><h2>${esc(rb_are(k))} off</h2><p>Everything you had is still here.</p><button class="btn" onclick="rb_put('${k}',true)">Turn back on</button></div>`;

// ---- Working on a page today's app drew: take a section out, put the dots on its heading ----
function rb_dom(html, fn) { const t = document.createElement("template"); t.innerHTML = html; fn(t.content); return t.innerHTML; }
const rb_isSec = e => e.matches(".sec") || e.children.length === 1 && e.firstElementChild.matches(".sec");
const rb_sec = (root, name) => { const s = [...root.querySelectorAll(".sec")].find(s => s.firstChild && s.firstChild.textContent.trim().startsWith(name)); return s ? s.parentNode.children && s.parentNode.children.length === 1 && s.parentNode.nodeType === 1 ? s.parentNode : s : null; };
function rb_under(head) { const l = []; for (let e = head && head.nextElementSibling; e && !rb_isSec(e) && !e.querySelector(":scope>.danger,:scope.danger") && !e.matches(".danger"); e = e.nextElementSibling) l.push(e); return l; }
function rb_cut(root, name) { const h = rb_sec(root, name); if (h) { rb_under(h).forEach(e => e.remove()); h.remove(); } }
function rb_dotSec(root, name, ks, id, label) { const h = rb_sec(root, name), s = h && (h.matches(".sec") ? h : h.firstElementChild); if (s) { s.classList.add("rb-sec"); s.insertAdjacentHTML("beforeend", rb_dots(ks, id || "", label || name)); } }
// A heading with the dots on it.
const rb_head = (l, r, c, ks, id) => `<div class="sec rb-sec"${c ? ` data-c="${c}"` : ""}>${l}<span>${r || ""}</span>${rb_dots(ks, id, l)}</div>`;
// Today's functions and pages, kept before any piece replaces them.
const rb_was = { needsYou, moneyNeeds, marketingNeeds, needStop, gigHero, gigForm, batchDetails, setStatus, gigRow, searchAll, driveStat, needOpen }, rb_V = { ...VIEWS };
