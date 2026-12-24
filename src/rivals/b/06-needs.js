// Needs you: only asks about what you track. A pile of calendar gigs is one row, not five.
const RB_NEEDK = { client: "clients", who: "bands", pay: "pay", paid: "pay", venue: "venues" };
const rb_freshGigs = () => VG().filter(g => g.needsInfo && !g.later);
const rb_asks = () => [["clients", "Client"], ["pay", "Pay"], ["bands", "Who played"], ["venues", "Venue"]].filter(([k]) => rb_on(k));
function rb_needsYou() {
  const F = rb_freshGigs(), out = [];
  if (F.length && rb_asks().length && !rb_hid("need:fresh")) out.push({ pri: 1, urg: 1.5, ease: 1, area: "gigs", key: "", nid: "need:fresh", fresh: 1, ks: rb_asks().map(x => x[0]).join(","), title: `${plural(F.length, "gig")} from your calendar`, html: `<div class="row"><div class="grow"><div class="t1">${plural(F.length, "gig")} from your calendar</div><div class="t2">Missing: ${rb_asks().map(x => x[1].toLowerCase()).join(", ")}</div></div><button class="btn sm" onclick="batchFill()">Fill in</button></div>` });
  // The rest: today's rows, about gigs that aren't fresh, for things that are on.
  const rows = needRows(VG().filter(g => !g.needsInfo), today());
  rows.forEach((r, i) => { const k = RB_NEEDK[r.k]; if (!rb_on(k) || D.dismissed["need:" + r.k]) return; const title = needTitle(r.n, r.what);
    out.push({ pri: 1, urg: 0.9 - i / 100, ease: 2, area: "gigs", key: NEED_SKIPS.includes(r.k) ? "need:" + r.k : "", nid: "need:" + r.k, ks: k, title, html: `<div class="row"><div class="grow"><div class="t1">${title}</div></div><button class="btn2 sm" onclick="needSheet('${r.k}')">Fill in</button></div>` }); });
  rb_was.needsYou().forEach(x => {
    if (x.press || /needGo\('/.test(x.html)) return;
    const kind = (x.key || "").split(":")[0], ks = kind === "link" ? "links" : /contactSheet\(/.test(x.html) ? "contacts" : /tipVerify\(/.test(x.html) ? "tips" : /laterSheet\(/.test(x.html) ? "splits" : "";
    if (!rb_on(ks)) return; if (kind === "info") { const g = gig((x.key || "").split(":")[1]); if (g.start && (g.needsInfo || !rb_on("venues") || g.venue)) return; }
    out.push({ ...x, ks, nid: x.key || "need:" + (ks || "cal"), title: x.title || (ks === "contacts" ? "Clients with no contact" : ks === "tips" ? "Tips to check" : ks === "splits" ? "Complicated gigs" : "Calendar events to sort") });
  });
  let ln = 0;   // one "Link these?" at a time, not five in a row
  return out.filter(x => !rb_hid(x.nid) && !(x.ks === "links" && ln++)).sort((a, b) => b.pri - a.pri || b.urg - a.urg);
}
const rb_moneyNeeds = gs => !rb_on("pay") || !rb_on("invoices") ? [] : rb_was.moneyNeeds(gs).filter(x => !rb_hid(x.key)).map(x => ({ ...x, ks: "invoices", nid: x.key, html: x.html.replace(/<button class="btn2 sm" onclick="textReminder/, '<button class="btn2 sm" onclick="rb_nudge').replace(">Text<", ">Nudge<") }));
const rb_marketingNeeds = () => !rb_on("marketing") ? [] : rb_was.marketingNeeds().filter(x => !rb_hid(x.key)).map(x => { const cid = x.key.split(":")[1]; return { ...x, ks: "marketing", nid: x.key, html: rb_dom(x.html, f => { const a = f.querySelector("a.btn2"); if (a) a.remove(); f.firstElementChild.insertAdjacentHTML("beforeend", `<button class="btn2 sm" onclick="rb_hi('${cid}')">Say hi</button>`); }) }; });
function rb_fillNeeds(N) { NEEDS = {}; N.forEach(x => { if (x.key) NEEDS[x.key] = x; }); }
// One row: tap for more, the dots or a pull to the left for the little menu.
// In Money the whole page already swipes sideways between bands, so there it's the dots only (pull = false).
function rb_needRow(x, pull) {
  const inner = rb_dom(x.html, f => { const r = f.querySelector(".row"); f.querySelectorAll(rb_on("invoices") ? ".row>.ring" : ".row>.ring,.gno").forEach(e => e.remove()); if (x.key) { r.setAttribute("role", "button"); r.tabIndex = 0; r.dataset.key = x.key; r.setAttribute("onclick", "if(!event.target.closest('button,a'))needOpen(this.dataset.key)"); } r.insertAdjacentHTML("beforeend", rb_dots(x.ks || "", x.nid, x.title).replace("data-k=", `data-key="${esc(x.key && !x.fresh && !x.key.startsWith("lock:") ? x.key : "")}" data-k=`)); });
  if (pull === false) return inner;
  return `<div class="rb-pull" data-sw="menu" data-swc=".rb-in" data-k="${esc(x.ks || "")}" data-id="${esc(x.nid)}" data-name="${esc(x.title)}" data-key="${esc(x.key && !x.fresh && !x.key.startsWith("lock:") ? x.key : "")}"><span class="rb-pullb" aria-hidden="true"></span><div class="rb-in">${inner}</div></div>`;
}
// Fresh calendar gigs can be told "I don't track clients" too: today's app refused exactly those.
function rb_needStop(k) { return needGigs(k).every(g => g.needsInfo) ? rb_menu(RB_NEEDK[k], "need:" + k, "Gigs that need a " + k) : rb_was.needStop(k); }
function rb_admin() {
  const N = allNeeds(); rb_fillNeeds(N); const F = rb_freshGigs(), asks = [["clients", "Client"], ["pay", "Pay"], ["bands", "Who played"], ["venues", "Venue"]];
  let h = moreTop("Needs you");
  if (F.length) h += `<div class="card pad rb-pile"><h2>${plural(F.length, "gig")} from your calendar</h2><p>What should each one say?</p><div class="rb-asks">${asks.map(([k, l]) => `<button type="button" class="chip${rb_on(k) ? " on" : ""}" aria-pressed="${rb_on(k)}" onclick="rb_ask('${k}')">${rb_on(k) ? ICON.check : ""}${l}</button>`).join("")}</div>${rb_asks().length ? `<button class="btn" onclick="batchFill()">Fill in</button>` : ""}<button class="${rb_asks().length ? "lnk" : "btn"}" onclick="rb_pileDone()">They're fine as they are</button></div>`;
  const rest = N.filter(x => !x.fresh), lab = { gigs: "Gigs", people: "People", money: "Money", loose: "Loose ends" };
  if (!rest.length && !F.length) return h + `<div class="card">${empty("All caught up.")}</div>`;
  AREAS.forEach(([k]) => { const A = rest.filter(x => x.area === k).sort((a, b) => b.pri - a.pri || b.urg - a.urg); if (A.length) h += `<section id="ny_${k}">${sec(lab[k], A.length, k === "loose" ? "more" : k)}<div class="card">${capList("rbny" + k, A.map(x => rb_needRow(x)), "", { n: 5 })}</div></section>`; });
  if (signedIn() && (SYNC.calUrls || []).length) h += `<button class="btn2" style="width:100%;margin-top:14px" onclick="calResume()">Reopen the whole calendar sort</button>`;
  return h;
}
function rb_ask(k) { const on = rb_on(k), back = rb_snap(); if (on) rb_put(k, false); else { if (RB_NEEDS[k]) rb_put(RB_NEEDS[k], true); rb_put(k, true); } if (on) rb_undo(`${rb_are(k)} off`, back, 1); }
function rb_pileDone() { const gs = rb_freshGigs(), ids = gs.map(g => g.id), was = gs.map(g => JSON.stringify(g.skip || null)); ids.forEach(id => { const g = gig(id); delete g.needsInfo; markBlank(g); if (!+g.pay) skipNeed([g], "pay"); }); save();   /* "fine as they are" means it: nothing left blank is asked about after */ rb_undo(`${plural(ids.length, "gig")} left as they are`, () => { ids.forEach((id, i) => { const g = gig(id); if (g) { g.needsInfo = true; const k = JSON.parse(was[i]); if (k) g.skip = k; else delete g.skip; } }); save(); }); }
// The details pop-up for a pile: the questions about things you don't track are gone, and each question left can be switched off right there.
function rb_batchDetails() {
  rb_was.batchDetails(); const sh = $("#sheet .ov:last-child .sheet"), fld = id => { const e = document.getElementById(id); return e && e.closest(".f"); }, hide = e => { if (e) e.style.display = "none"; }; if (!sh) return;
  const q = (id, k, name, extra = []) => { const l = fld(id); if (!l) return; if (rb_on(k)) { l.classList.add("rb-fd"); l.insertAdjacentHTML("beforeend", rb_dots(k, "", name)); return; } const e = document.getElementById(id); if (e.value === "__new") e.value = ""; hide(l); l.dataset.off = k;   /* batchSave leaves what a hidden question would have set alone */ extra.forEach(x => hide(document.getElementById(x))); };
  q("b_client", "clients", "Client", ["b_newc"]); q("b_venue", "venues", "Venue", ["b_newv", "b_roomw"]); q("b_act", "bands", "Who played", ["b_usualw"]); q("b_pay", "pay", "Pay");
  if (!rb_on("splits")) hide($("#b_seg [data-k=cx]")); if (!rb_on("pay")) { hide($("#b_seg")); ["b_old", "b_recent"].forEach(i => { const e = $("#" + i); if (e) hide(e.closest(".check")); }); } if (!rb_on("bands") && !rb_on("pay")) sh.querySelectorAll(".kicker,.f>span").forEach(e => { if (/^(Then|Who played &)/.test(e.textContent)) hide(e.closest(".f") || e); });
  if (!rb_on("bands")) sh.querySelectorAll("[id^=b_a_]").forEach(e => hide(e.closest(".grow") || e)); if (!rb_on("pay")) sh.querySelectorAll("[id^=b_p_]").forEach(e => hide(e.closest(".mi") || e));   // the same questions, per date, under "Some different"
  if (!rb_on("links")) { const l = $("#b_link"); if (l) { l.checked = false; hide(l.closest(".check")); } }
  if (BG.every(g => g.start)) hide($("#b_start").closest(".f2"));
  sh.querySelectorAll(".hint").forEach(p => { if (/^\*/.test(p.textContent.trim()) && !p.closest("#b_cx")) hide(p); }); hide(rb_on("clients") || rb_on("venues") ? null : [...sh.querySelectorAll(".kicker")].find(e => /^First/.test(e.textContent)));
  // The questions first, the dates after: they're for checking, not for answering.
  const dt = $("#b_dates"); if (dt) { const last = $("#b_cx"); last.after(dt); } sh.querySelectorAll(".kicker").forEach(e => { if (/^(First|Then):/.test(e.textContent)) hide(e); });
  $("#b_seg").classList.add("rb-gap"); const x = $("#b_tipbox"); if (x) x.innerHTML = "";
}
