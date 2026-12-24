// More, Options, and What I track: the one page where everything the app keeps track of has its switch.
const RB_OFFN = () => rb_things().filter(x => !rb_on(x[0])).length;
// Drummer Mode leaves a lot out by design: the line names the mode, and only what you changed yourself on top of it.
const rb_offOne = () => (RB_THINGS.map(x => x[0]).filter(k => !rb_on(k))[0]) || "";
function rb_doorLine() {
  const s = D.settings, mine = Object.keys(s.off || {}).filter(k => s.off[k] && !rb_on(k)), plus = Object.keys(s.on || {}).filter(k => s.on[k] && rb_on(k));
  if (!mine.length && !plus.length) return "Drummer Mode: the gig, the pay, who called";
  const off = mine.length === 1 ? `${rb_are(mine[0])} off` : mine.length ? `${mine.length} more things are off` : "", on = plus.length === 1 ? `${rb_are(plus[0])} on` : plus.length ? `${plus.length} things are on` : "";
  return `Drummer Mode. ${[off, on].filter(Boolean).join(", ")}${off && !on ? `: turn ${mine.length === 1 ? "it" : "them"} back on here` : ""}`;
}
function rb_more() {
  const s = D.settings, nAll = allNeeds().length, nMk = marketingNeeds().length, nFl = flyWant().length, off = RB_OFFN(), hid = rb_hidden().length;
  const svg = p => `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${p}</svg>`;
  const mt = (k, l, sub, n, cls = "", ic) => `<button class="mtab mt-${k}${cls}" onclick="tab('${k}')"><span class="mt-i">${svg(ic || MT_ICON[k])}${n ? `<b class="cnt">${n}</b>` : ""}</span><span class="mt-w"><span class="t1">${l}</span>${sub ? `<span class="t2">${sub}</span>` : ""}</span></button>`;
  let h = night(`<div class="top"><h1>More</h1></div>`) + `<div class="mtabs rb-mt2">`;
  h += `<button class="rb-door" onclick="tab('track')"><span class="rb-dials" aria-hidden="true">${["pay", "clients", "venues", "bands", "invoices", "coach"].map(k => `<i class="${rb_on(k) ? "on" : ""}" style="--c:var(--t-${rb_thing(k)[1]})"></i>`).join("")}</span><span class="grow"><span class="t1">What I track</span><span class="t2">${off && rb_simple() ? rb_doorLine() : off === 1 && rb_offOne() ? `${rb_are(rb_offOne())} off: turn it back on here` : off ? `${plural(off, "thing")} turned off` : hid ? `${plural(hid, "thing")} hidden for now` : "Turn off what you don't need"}</span></span>${ICON.chev}</button>`;
  const hide = (k, h) => `<div class="rb-tile${k === "coach" ? " wide" : ""}">${h}${rb_dots(k, "", rb_thing(k)[2])}</div>`;
  if (rb_on("coach")) { const c1 = D.coach && D.coach.quiz && nextUp(1)[0]; h += hide("coach", `<button class="mtab wide" onclick="tab('coach')">${picky("hi", 52, true)}<span class="grow"><span class="t1" style="display:block">Coach</span><span class="t2" style="display:block">${c1 ? "Next: " + c1.m.t : "Get gigs, and get asked back"}</span></span></button>`); }
  const mk = [rb_on("flyers") && hide("flyers", mt("flyers", "Flyers", nFl ? `${plural(nFl, "gig")} could use one` : "", 0)), rb_on("marketing") && hide("marketing", mt("marketing", "Follow-up", nMk ? `${nMk} to check in with` : "", nMk))].filter(Boolean);
  h += mk.join("") + mt("admin", "Needs you", nAll ? "" : "All caught up", nAll) + mt("profile", "Profile", "") + mt("options", "Options", ["Looks", !(lookNow() && lookNow().dark === "always") && "dark mode", vShipped() && "Picky", rb_on("tiers") && "tiers"].filter(Boolean).join(", "), 0, " slim") + mt("settings", "Settings", "Sign-in, calendar, your data", 0, " slim") + `</div>`;
  if (!rb_simple()) h += (rb_V.more().match(/<details class="soonbox">[\s\S]*?<\/details>/) || [""])[0];
  return h + `<p class="hint" style="text-align:center;margin-top:20px">Gig App · ${PREVIEW ? "preview, stays on" : "draft"} ${VERSION}</p>`;
}
const rb_hidden = () => Object.entries(D.settings.notNow || {}).filter(([, d]) => d > today()).map(([id, d]) => [id, RB_HIDN[id] || (D.settings.notNowNames || {})[id] || "Something", d]);
function rb_unhide(id) { delete D.settings.notNow[id]; save(); toast("Showing again"); }
// Things you said to stop asking about, one line per kind, so they come back from here too.
const RB_SKIPS = [["client", "clients", "no client"], ["pay", "pay", "no pay"], ["venue", "venues", "no venue"]];
const rb_skipped = () => [...RB_SKIPS.map(([k, on, w]) => { const n = rb_on(on) ? D.gigs.filter(g => g.skip && g.skip[k]).length : 0; return n && [k, `${plural(n, "gig")} with ${w}`, "Not asking about them"]; }), Object.keys(D.dismissed || {}).length && ["*", `${plural(Object.keys(D.dismissed).length, "thing")} dealt with`, "Taken off Needs you by hand"]].filter(Boolean);
function rb_askAgain(k) {
  const was = JSON.stringify(D.dismissed || {}), sk = D.gigs.map(g => [g.id, JSON.stringify(g.skip || null)]);   // what was put away by hand, reasons and all: Undo brings it back
  if (k === "*") D.dismissed = {}; else D.gigs.forEach(g => { if (g.skip) { delete g.skip[k]; if (!Object.keys(g.skip).length) delete g.skip; } }); save();
  rb_undo("Back on Needs you", () => { D.dismissed = JSON.parse(was); sk.forEach(([id, s]) => { const g = gig(id), v = JSON.parse(s); if (g) { if (v) g.skip = v; else delete g.skip; } }); save(); });
}
// The switches. What was off when the page opened sits at the top and stays there: nothing moves under your finger.
function rb_track() {
  if (!ui.rbOff) ui.rbOff = rb_things().filter(x => !rb_on(x[0])).map(x => x[0]);
  const lv = D.settings.level || "advanced", drum = rb_simple();
  const row = ([k, a, n, sub]) => { const on = rb_on(k), p = RB_NEEDS[k], tk = on ? rb_takes(k) : [], w = p && !rb_own(p) ? `Turns ${rb_thing(p)[2].toLowerCase()} on too` : tk.length ? `${sub}. Off takes ${rb_list(tk)} with it` : sub; return `<label class="check rb-sw" id="tr_${k}"><div class="grow"><div class="t1">${n}</div><div class="t2">${w}</div></div><span class="switch" style="--c:var(--t-${a})"><input type="checkbox" role="switch" aria-label="${n}" ${on ? "checked" : ""} onchange="rb_flip('${k}',this.checked)"><i></i></span></label>`; };
  const pre = (k, t, s) => `<button type="button" class="rb-pre${lv === k ? " on" : ""}" aria-pressed="${lv === k}" onclick="rb_prePick('${k}')"><b>${t}</b><span>${s}</span></button>`;
  let h = moreTop("What I track") + `<div class="rb-pres">${pre("simple", "Drummer Mode", "The gig, the pay, who called")}${pre("advanced", "Manager Mode", "Everything")}</div><p class="hint rb-c" style="margin-top:8px">Drummer Mode is for those who need things a little more… simple.</p>`;
  const off = rb_things().filter(x => ui.rbOff.includes(x[0])), hid = rb_hidden(); let after = "";
  if (off.length) h += `<div id="rb_offs">${sec("Turned off")}</div><div class="card rb-sws">${off.map(row).join("")}</div>`;
  if (hid.length) h += `<div id="rb_hid">${sec("Hidden for now")}</div><div class="card">${hid.map(([id, n, d]) => `<div class="row"><div class="grow"><div class="t1">${esc(n)}</div><div class="t2">Back ${fdate(d)}</div></div><button class="btn2 sm" data-id="${esc(id)}" onclick="rb_unhide(this.dataset.id)">Show now</button></div>`).join("")}</div>`;
  const sk = rb_skipped();
  if (sk.length) after = `<div id="rb_sk">${sec("Not asking about")}</div><div class="card">${sk.map(([k, n, w]) => `<div class="row"><div class="grow"><div class="t1">${n}</div><div class="t2">${w}</div></div><button class="btn2 sm" onclick="rb_askAgain('${k}')">Ask again</button></div>`).join("")}</div>`;
  RB_AREAS.forEach(([a, l]) => { const R = rb_things().filter(x => x[1] === a && !ui.rbOff.includes(x[0])); if (R.length) h += sec(l, "", a) + `<div class="card rb-sws">${R.map(row).join("")}</div>`; });
  return h + after + `<p class="hint rb-c" style="margin-top:14px">Off only hides it. Everything you had is kept.</p>`;
}
function rb_flip(k, on) { const w = on ? "" : rb_wentWith(k), back = rb_snap(); if (on && RB_NEEDS[k] && !rb_own(RB_NEEDS[k])) rb_put(RB_NEEDS[k], true); rb_put(k, on); if (w) rb_undo(`${rb_are(k)} off${w}`, () => { ui.rbOff = null; back(); }); }
function rb_prePick(k) { if ((D.settings.level || "advanced") === k && !Object.keys(D.settings.off || {}).length && !Object.keys(D.settings.on || {}).length) return; const back = rb_snap(), was = ui.rbOff; ui.rbOff = null; rb_preset(k); rb_undo(k === "simple" ? "Drummer Mode is on" : "Manager Mode is on", () => { ui.rbOff = null; back(); }); }
// Options keeps how the app looks; what it tracks has moved to its own page.
function rb_options() {
  return rb_dom(rb_V.options(), f => {
    const drop = id => { const h = f.querySelector(id); if (h) { rb_under(h).forEach(e => e.remove()); h.remove(); } };
    const plays = f.querySelector("#s_plays"), pf = plays && plays.closest(".f"), pk = f.querySelector("#o_picky"), pc = pk && rb_under(pk)[0]; if (pf && pc && rb_on("picky")) pc.append(pf);
    drop("#o_mode"); drop("#o_coach");
    if (!rb_on("tiers")) drop("#o_tiers"); else { const l = f.querySelector(`[onchange^="D.settings.tiersOff"]`); if (l) l.closest("label").remove(); }
    if (!rb_on("splits")) drop("#o_fine");
    f.querySelector(".nh").insertAdjacentHTML("afterend", `<button class="card rb-todoor" id="o_mode" onclick="go('track')"><span class="grow"><span class="t1">What I track</span><span class="t2">Pay, clients, tiers, Coach: turn things on and off</span></span>${ICON.chev}</button>`);
    f.querySelector("#o_mode").setAttribute("onclick", "tab('track')");
  });
}
const rb_offPage = (k, was) => (...a) => rb_on(k) ? was(...a) : moreTop(rb_thing(k)[2]) + rb_offCard(k);
// ---- The taskbar follows what you track. It's only ever rebuilt as the app opens, or as you leave What I track. ----
const RB_TABS = TABS.slice();
function rb_tabs() { const no = { money: !rb_on("pay") && !rb_on("expenses"), people: !rb_lists().length }; TABS.splice(0, TABS.length, ...RB_TABS.filter(x => !no[x[0]])); }
let RB_HERE = "", RB_D = null;   // RB_D = the data the taskbar was built from
function rb_moved(here) {
  if (RB_D !== D) { if (RB_D) rb_tabs(); RB_D = D; }   // the whole data was swapped (another phone's changes, a backup): what's tracked may have changed with it
  if (RB_HERE === "track" && here !== "track") { rb_tabs(); ui.rbOff = null; }
  if (here !== "home") ui.rbOrder = null;
  if (RB_U && RB_U.at !== nav.tab) rb_undoEnd();   // Undo belongs to the page it was raised on
  RB_HERE = here; const c = document.documentElement.classList; RB_THINGS.forEach(([k]) => c.toggle("rb-no-" + k, !rb_on(k)));
}
// Profile: the boxes themselves are hidden in b.css; here only the words around them.
function rb_profile() {
  return rb_dom(rb_V.profile(), f => {
    if (!rb_on("invoices")) { const h = f.querySelector(".sec"); if (h && h.firstChild) h.firstChild.textContent = "You"; }
    if (!rb_on("invoices") || !rb_on("bands")) f.querySelectorAll(".hint").forEach(e => { if (/^Each band's invoice name/.test(e.textContent)) e.remove(); });
    if (!rb_on("invoices")) { const p = f.querySelector("#p_usual + .card > .hint"); if (p) p.textContent = "What the app fills in for you. A gig can still have its own."; }
    if (!["invoices", "tips", "stats"].some(rb_on)) { const u = f.querySelector("#p_usual"); if (u) { u.nextElementSibling.style.display = "none"; u.style.display = "none"; } }
  });
}
// Search: no headings for lists you don't keep. The gigs still come up by a client's or a place's name.
function rb_searchAll(q) { const r = rb_was.searchAll(q); if (r) rb_empties().forEach(k => r[k] = []); return r; }
const rb_empties = () => [["clients", "clients"], ["venues", "venues"], ["musicians", "bands"], ["bands", "bands"]].filter(x => !rb_on(x[1])).map(x => x[0]);
