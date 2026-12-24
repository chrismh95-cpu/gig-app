// Out of the sorter (Later, or nothing left): Home, on Needs you. From the Needs you page or a gig's page you stay where you were.
function sortLeave() {
  closeSheet(); if (nav.stack.length) return render(); if (nav.tab === "admin") { render(); return scrollTo(0, 0); }
  tab("home"); const e = $("#needs"); if (e) e.scrollIntoView({ block: "start" });
}
// Home: next gig, money tiles, Needs you (and dismissing), Coming up, the later pile, tip estimates to check.
// Needs you rows: tap one for more, or swipe it left to dismiss it with a reason (presets you can edit).
let NEEDS = {};
const needRow = x => !x.key ? x.html : `<div class="swipe"><div class="sw-in">${x.html.replace('<div class="row">', `<div class="row" role="button" tabindex="0" onclick="if(!event.target.closest('button,a'))needOpen('${esc(x.key)}')">`)}<button class="sw-x" onclick="dismissForm('${esc(x.key)}')">Dismiss</button></div></div>`;
function needOpen(key) {
  const x = NEEDS[key]; if (!x) return;
  if (key.startsWith("need:")) return needGo(key.slice(5));
  pushSheet(shead(esc(x.title)) + `<div class="card">${x.html}</div>` +
    (() => {
      const [kind, ref] = key.split(":"), B = (fn, l, main) => `<button class="${main ? "btn" : "btn2"}" style="width:100%;margin-top:${main ? 12 : 8}px" onclick="${fn}">${l}</button>`;
      if (["lock", "inv", "late", "info"].includes(kind) && gig(ref)) { const g = gig(ref), c = client(g.clientId); return (["inv", "late"].includes(kind) && owed(g) > 0 ? B(`closeSheet();markPaid('${ref}')`, `${markPaid === rb_paid ? "Got paid" : "Mark paid"} · ${money(owed(g))}`, 1)   /* on the pages that ship, paid asks how: say what the button does */ : "") + B(`openGig('${ref}')`, `Go to gig ${g.no ? "#" + g.no : ""} ›`, kind !== "inv" && kind !== "late") + (c ? B(`openPeople('client','${c.id}')`, `Go to ${esc(c.name)} ›`) : "") + (() => { const n = VG().filter(x => owed(x) > 0).length; return kind !== "lock" && n > 1 ? B("seeUnpaid()", `Go to all ${n} unpaid gigs ›`) : ""; })(); }
      return kind === "check" && client(ref) ? B(`reachedOut('${ref}')`, "I reached out", 1) + B(`openPeople('client','${ref}')`, `Go to ${esc(client(ref).name)} ›`) + B(`campPick('${ref}')`, `Campaign: ${esc(campOf(ref).name)} ›`) : "";
    })() +
    `<p class="hint" style="margin:14px 4px 0">Not something you need to do? Dismiss it and it won't come back${key.startsWith("check:") ? " until it's time again" : ""}.</p>` +
    `<button class="btn2" style="width:100%;margin-top:10px" onclick="dismissForm('${esc(key)}')">Dismiss…</button>`);
}
let DRK = "";   // what's being dismissed while you edit the reasons
function reasonAdd() { const v = val("dr_new"); if (!v) return; D.settings.dismissReasons.push(v); save(); dismissForm(DRK, 1); }
function dismissForm(key, editing) {
  if (key.startsWith("need:")) return needStop(key.slice(5));
  DRK = key; const x = NEEDS[key], rs = D.settings.dismissReasons;
  const body = shead("Dismiss: why?", `<button class="back" onclick="closeTop()">Cancel</button>`) + (x ? `<p class="hint" style="margin:0 4px">${esc(x.title)}</p>` : "") +
    `<div class="card" style="margin-top:12px">${rs.map((r, i) => editing
      ? `<div class="row"><div class="grow t1">${esc(r)}</div><button class="btn2 sm danger" onclick="D.settings.dismissReasons.splice(${i},1);save();dismissForm('${esc(key)}',1)" aria-label="Delete ${esc(r)}">✕</button></div>`
      : `<button class="row" onclick="dismissIt('${esc(key)}',${i})"><div class="grow t1">${esc(r)}</div>${ICON.chev}</button>`).join("") || empty("No reasons yet. Add one below.")}</div>` +
    (editing ? `<div class="f2" style="align-items:flex-end;margin-top:10px">${field("New reason", input("dr_new", "", 'data-add="reasonAdd" placeholder="Books through an agent now"'))}<button class="btn" style="flex:0 0 auto;margin-bottom:3px" onclick="reasonAdd()">Add</button></div>
      <button class="lnk" onclick="dismissForm('${esc(key)}')">Done editing</button>`
      : `<div class="btns" style="margin-top:12px"><button class="btn2" onclick="dismissIt('${esc(key)}',-1)">No reason</button><button class="btn2" onclick="dismissForm('${esc(key)}',1)">Edit reasons</button></div>`);
  if ($("#sheet").innerHTML && $(".ov:last-child h2") && /^Dismiss/.test($(".ov:last-child h2").textContent)) openSheet(body); else pushSheet(body);
}
function dismissIt(key, i) {
  D.dismissed[key] = { at: today(), reason: i >= 0 ? D.settings.dismissReasons[i] : "" };
  closeSheet(); save(); toast("Dismissed" + (i >= 0 ? ": " + D.settings.dismissReasons[i] : ""));
}
// Everything that needs you, sorted: 3 = Do first, 2 = Soon, 1 = When you have time (the admin: filling in and tidying up).
// Client check-ins aren't in here: they reach Home only when all of this is done. Money only shows when it's pressing.
// Home shows the top 3 of each level; the Needs you page (More › Needs you, tab key "admin") has all of it, by area.
const AREAS = [["gigs", "Gigs"], ["people", "People"], ["money", "Money"], ["loose", "Loose ends"]];
// All of it: Home's list plus everything about money and the check-ins. One number, wherever it's shown.
const allNeeds = () => [...needsYou().filter(x => !x.press), ...moneyNeeds(VG()).map(x => ({ ...x, area: "money" })), ...marketingNeeds().map(x => ({ ...x, area: "people" }))];
function needsYou() {
  const t = today();
  // Needs you, by priority: getting booked first, then getting paid, then admin.
  // Within a level: most urgent first, then quickest. Volume alone never makes something important.
  const N = [], add = (pri, urg, ease, html, key, title, area = "gigs", o) => { if (!key || !D.dismissed[key]) N.push({ pri, urg, ease, html, key, title, area, ...o }); }, docOf = c => `<span class="ring r-none doc" data-c="${c}"><span>${ICON.doc}</span></span>`, doc = docOf("more");
  D.gigs.filter(g => g.status === "inquiry" && g.date >= t).forEach(g => {
    const c = client(g.clientId), dd = diff(g.date, t);
    add(3, -dd, 1, `<div class="row">${ring(c ? c.name : g.title, tierOf(g.clientId))}<div class="grow"><div class="t1">Lock in ${gno(g)}${esc(g.title)}</div><div class="t2">Inquiry · ${fshort(g.date)} · ${relDays(g.date)}</div></div><button class="btn sm" onclick="openGig('${g.id}')">Go to</button></div>`, "lock:" + g.id + ":" + g.date, "Lock in " + (g.no ? "#" + g.no + " " : "") + g.title);
  });
  // Money stays in the Money tab. Home only says so when something is pressing: payments 30 or more days late.
  const press = moneyNeeds(VG()).filter(x => x.key.startsWith("late:") && x.pri === 2);
  if (press.length) { const sum = press.reduce((a, x) => a + owed(gig(x.key.slice(5))), 0); add(2, 0, 1, `<div class="row">${docOf("money")}<div class="grow"><div class="t1">${press.length} payment${press.length === 1 ? " is" : "s are"} 30+ days late</div><div class="t2">${money(sum)} · see everyone who owes you, mark them paid in one go</div></div><button class="btn sm" onclick="seeUnpaid()">Go to unpaid</button></div>`, "", "", "money", { press: 1 }); }
  // Calendar events still waiting for "gig or not": the ones the AI couldn't call are named first.
  if (CALQ && CALQ.length) { const un = CALQ.filter(isUnsure).length, n = CALQ.length;
    add(1, 1, 2, `<div class="row">${doc}<div class="grow"><div class="t1">${un ? `Resume sorting <span class="cnt">${un}</span>` : `${n} calendar event${n === 1 ? "" : "s"} to sort`}</div><div class="t2">${un ? `${un} calendar event${un === 1 ? "" : "s"} the AI wasn't sure about. Gig or not?${n > un ? ` · ${n - un} more to sort` : ""}` : "Gig or not?"}</div></div><button class="btn2 sm" onclick="calSort()">Sort</button></div>`, "", "", "loose"); }
  // What gigs still need, one row per need, most important first: a client, who played, the pay, paid or not, a venue.
  // Swipe left (or open the row) to stop being asked: for gigs that really have no client, were free, or had no venue.
  needRows(VG(), t).forEach((r, i) => { const can = NEED_SKIPS.includes(r.k), title = needTitle(r.n, r.what);
    add(1, 0.9 - i / 100, 2, `<div class="row">${docOf("gigs")}<div class="grow"><div class="t1">${title}</div><div class="t2">${NEED_WHY[r.k]}</div></div><button class="btn2 sm" onclick="needGo('${r.k}')">Fill in</button></div>`, can ? "need:" + r.k : "", title); });
  // A booked gig in the next 30 days with no start time or venue: you have to show up, so it's Soon, not admin.
  VG().forEach(g => {
    const what = showUpNeeds(g, t); if (!what) return; const c = client(g.clientId);
    add(2, 40 - diff(g.date, t), 1, `<div class="row">${ring(c ? c.name : g.title, tierOf(g.clientId))}<div class="grow"><div class="t1">${gno(g)}${esc(g.title)} needs ${what}</div><div class="t2">${fshort(g.date)} · ${relDays(g.date)}</div></div><button class="btn sm" onclick="openGig('${g.id}');spot('${g.start ? "[data-r=venue]" : "[data-r=when]"}')">Go to</button></div>`, "info:" + g.id + ":" + g.date, (g.no ? "#" + g.no + " " : "") + g.title + " needs " + what);
  });
  const cn = contactNeeds().length;
  if (cn) add(1, 0.5, 2, `<div class="row">${docOf("people")}<div class="grow"><div class="t1">${cn} client${cn === 1 ? " needs" : "s need"} a contact</div><div class="t2">Someone to call, text and invoice</div></div><button class="btn2 sm" onclick="contactSheet()">Add</button></div>`, "", "", "people");
  const nl = D.gigs.filter(g => g.later && g.status !== "cancelled").length;
  if (nl) add(1, -1, 3, `<div class="row">${doc}<div class="grow"><div class="t1">${nl} complicated gig${nl === 1 ? "" : "s"}</div><div class="t2">Set aside: subs, odd splits, things to dig up</div></div><button class="btn2 sm" onclick="laterSheet()">See</button></div>`, "", "", "loose");
  // Same name, same client, three or more times: probably one gig over and over. Offer to link them.
  const grp = {}; D.gigs.forEach(g => { if (g.linkId || g.status === "cancelled" || g.needsInfo) return; const k = normTitle(g.title) + "|" + (g.clientId || ""); (grp[k] = grp[k] || []).push(g); });
  Object.entries(grp).filter(([k, gs]) => gs.length >= 3 && k[0] !== "|").forEach(([k, gs]) => add(1, -0.5, 1, `<div class="row">${doc}<div class="grow"><div class="t1">Link ${gs.length} “${esc(gs[0].title)}” gigs?</div><div class="t2">Edit them in one place; changes apply everywhere</div></div><button class="btn2 sm" onclick="linkGroup('${esc(k)}')">Link</button></div>`, "link:" + k, `Link ${gs.length} “${gs[0].title}” gigs?`, "loose"));
  const te = VG().filter(g => g.tips == null && tipEst(g) > 0).length;
  if (te) add(1, -2, 2, `<div class="row">${docOf("money")}<div class="grow"><div class="t1">${te} tip estimate${te === 1 ? "" : "s"} to check</div><div class="t2">Filled in from your usual. Verify, fix, or leave them</div></div><button class="btn2 sm" onclick="tipVerify()">Check</button></div>`, "", "", "money");
  N.sort((a, b) => b.pri - a.pri || b.urg - a.urg || a.ease - b.ease);
  return N;
}
// The Next gig card. Swipe it for the gigs around it: earlier to the left, later to the right. Home always opens on the next one.
const homeSeq = () => VG().filter(g => g.status !== "cancelled").sort((a, b) => (a.date + (a.start || "")).localeCompare(b.date + (b.start || "")));
function nextDeck(next) {
  const seq = homeSeq(), at = Math.max(0, seq.findIndex(g => g.id === (seq.some(g => g.id === ui.homeGig) ? ui.homeGig : next.id))), side = d => { const g = seq[at + d]; return g ? `<div class="hsw-x ${d < 0 ? "hsw-p" : "hsw-n"}" aria-hidden="true" inert>${homeCard(g, next, true)}</div>` : ""; };
  return `<div class="hclip nclip" data-sw="gig" data-home="1" data-gap="9"><div class="hsw" id="hsw">${homeCard(seq[at], next)}${side(-1)}${side(1)}</div></div>` + (seq[at].id !== next.id ? `<button class="back ng-back" onclick="ui.homeGig='';render()">Back to your next gig</button>` : "");
}
function homeStep(d, dx = 0) {
  const seq = homeSeq(), cur = $("#hsw .ngig"), i = seq.findIndex(g => g.id === cur.dataset.id), to = seq[i + d]; if (!to) return;
  swiped(d); const W = $("#hsw").offsetWidth + 9; ui.homeGig = to.id; render(); slideIn($("#hsw"), d * W + dx);
}
// The month's color runs across the top with the date, so the card needs no heading and no date box.
function homeCard(g, next, side) {
  const t = today(), past = g.date < t, c = client(g.clientId), lu = lineup(g), th = takeHome(g), split = payoutTotal(g) > 0, nd = pd(g.date), mc = MPAL[nd.getMonth()], to = addressOf(g) || venueLabel(g);
  const st = (k, l, v, s = "") => v ? `<div class="stat s-${k}"><div class="k">${l}</div><div class="v num">${ftime(v)}</div>${s}</div>` : "";
  const tiles = st("call", "Call", g.call) + st("load", "Load-in", g.loadIn) + st("play", past ? "Played" : "Plays", g.start, g.end ? `<div class="s">until ${ftime(g.end)}</div>` : "") + driveStat(g, side || past);
  return `<div class="metal-card ngig" data-id="${g.id}"><div><button class="mq" style="--mc:${mc[0]};color:${mc[1]}" onclick="openGig('${g.id}')"><h2>${g.id === next.id ? "Next gig: " : ""}${DOW[nd.getDay()]}, ${MON[nd.getMonth()]} ${nd.getDate()}</h2><b>${relDays(g.date)}</b></button><div class="ng-b">
      <button class="ng-t" onclick="openGig('${g.id}')"><span class="grow"><span class="ng-n">${gno(g)}${esc(g.title)}</span><span class="t2"><b>${esc(actName(g))}${lu ? " · " + esc(lu.name) : ""}</b></span><span class="t2" style="font-weight:600">${c ? cname(c) : esc(venueLabel(g))}</span></span><span class="ng-p">${pill(th, gigTier(th))}<span class="t2">${split ? `yours of <b class="num">${money(g.pay)}</b>` : "all yours"}</span></span></button>
      ${tiles ? `<div class="ng-s">${tiles}</div>` : `<div style="height:10px"></div>`}
      <div class="btns">${past ? `<button class="btn2" onclick="openMoney('gigexp','${g.id}')">Expenses</button>` : to ? `<a class="btn2" href="https://maps.apple.com/?daddr=${encodeURIComponent(to)}&dirflg=d" target="_blank" rel="noopener">${ICON.pin} Directions</a>` : ""}<button class="btn" onclick="openGig('${g.id}')">Go to gig</button></div></div></div></div>`;
}
VIEWS.home = () => {
  const t = today(), d = new Date(), s = D.settings;
  const next = D.gigs.filter(g => g.date >= t && ["booked", "invoiced", "paid"].includes(g.status)).sort((a, b) => (a.date + a.start).localeCompare(b.date + b.start))[0];
  const ym = t.slice(0, 7);
  const earned = D.gigs.flatMap(g => g.payments || []).filter(p => p.date.slice(0, 7) === ym).reduce((a, p) => a + +p.amount, 0);
  const owing = D.gigs.filter(g => owed(g) > 0), owedSum = owing.reduce((a, g) => a + owed(g), 0), late = owing.filter(isLate).length;
  let h = night(`<div class="kicker" style="margin-top:6px">${DOW[d.getDay()]}, ${MON[d.getMonth()]} ${d.getDate()}</div><div data-guide style="display:flex;justify-content:space-between;align-items:center;gap:10px;margin-bottom:0"><h1 style="margin:0;min-width:0" class="grow">Hey ${esc(s.name || "there")}</h1><button class="plus alt" style="flex:none" aria-label="Search" onclick="searchSheet()">${ICON.search}</button><button class="plus big" aria-label="Add a gig" onclick="gigForm()">${ICON.plus}</button></div>`);
  if (s.sample) h += `<div class="banner"><b>This is sample data.</b> Play around: nothing here is real. <button class="btn" style="width:100%;margin-top:12px" onclick="suFromSample()">Looks great, let's get started</button></div>`;
  h += setupRow();
  // No gigs yet: the way in stays put until there is one, with anything waiting on you under it.
  if (!D.gigs.length) {
    const W = needsYou(); NEEDS = {}; W.forEach(x => { if (x.key) NEEDS[x.key] = x; });
    return h + firstGig() + (W.length ? `<div id="needs">${sec("Needs you", W.length)}</div><div class="card">${W.map(needRow).join("")}</div>` : "");
  }
  if (next) h += nextDeck(next);
  let N = needsYou(); const quiet = !N.length; if (quiet) N = marketingNeeds();   // all caught up: only then the check-ins
  NEEDS = {}; N.forEach(x => { if (x.key) NEEDS[x.key] = x; });
  const nAll = allNeeds().length;
  h += `<div id="needs">${sec("Needs you", nAll ? `<button class="back seeall" onclick="needsGo()">See all ${nAll} ›</button>` : "", "home")}</div>`;
  if (!N.length) h += `<div class="card">${empty(nAll ? "Nothing pressing right now." : "Nothing needs you right now.")}</div>`;
  const LV = { 3: "Do first", 2: "Soon", 1: "When you have time" };
  // Fixed previews, nothing scrolls inside: the top 3 of each level, then a row that goes to the Needs you page (the whole list).
  [3, 2, 1].forEach(pri => {
    const items = N.filter(x => x.pri === pri); if (!items.length) return;
    h += `<div class="kicker" style="margin:12px 6px 6px">${LV[pri]}</div><div class="card">${capList("need" + pri, items.map(needRow), "", { n: 3, more: moreRow("Go to Needs you", "needsGo()") })}</div>`;
  });
  // Money sits under what needs you: a glance, not a to-do.
  h += sec("Money", MON[d.getMonth()], "money", "h_money");
  h += `<div class="tiles"><button class="tile gl-green" onclick="tab('money')"><div class="k">Earned in ${MON[d.getMonth()]}</div><div class="v num">${money(earned)}</div><div class="s">${D.gigs.filter(g => g.date.slice(0, 7) === ym && counts(g)).length} gigs this month</div></button>
  <button class="tile ${owedSum ? "gl-navy" : "gl-gray"}" onclick="tab('money')"><div class="k">Owed to you</div><div class="v num">${money(owedSum)}</div><div class="s">${owedSum ? `${owing.length} gig${owing.length === 1 ? "" : "s"}${late ? " · " + late + " late" : ""}` : "All paid up"}</div></button></div>`;
  // Coming up: a handful of cards fixed in the page. Everything else is in the Gigs tab.
  const allUp = VG().filter(g => g.date >= t && g.status !== "cancelled").sort((a, b) => (a.date + a.start).localeCompare(b.date + b.start)), up = allUp.filter(g => !next || g.id !== next.id);
  if (up.length) h += sec("Coming up", `${allUp.length} gig${allUp.length === 1 ? "" : "s"}`, "gigs", "h_up") + gigCards(up, { n: 5, more: ["Go to Gigs ›", "tab('gigs')"] });
  return h;
};
// ---- Needs you: filling in what gigs are missing, or saying a blank is on purpose ----
const NEED_WHY = { client: "Who it was for. Your money reports hang on it", who: "Solo or a band, a set at a time", pay: "What the gig paid", paid: "Got the money or still waiting", venue: "Where it was" };
const NEED_NONE = { client: "No client / not applicable", pay: "Free gig / not applicable", venue: "No venue / not applicable" };
const needGigs = k => { const r = needRows(VG()).find(x => x.k === k); return r ? r.ids.map(gig) : []; };
// Gigs fresh from the calendar go through the importer's details sheets (everything at once, a set at a time).
// Gigs you'd already filled in get a short sheet for just the one thing.
function needGo(k) { const gs = needGigs(k); if (!gs.length) return render(); if (gs.some(g => g.needsInfo)) { BSKIP = new Set(); batchFill(); } else needSheet(k); }
async function needStop(k) {
  const gs = needGigs(k).filter(g => !g.needsInfo), fresh = needGigs(k).length - gs.length;
  if (!gs.length) return toast("These are fresh from your calendar: fill them in first (It's complicated is fine)");
  if (!await ask(`Stop asking about ${NEED_WORDS[k]}?`, `For ${gs.length === 1 ? "this gig" : `these ${gs.length} gigs`}.${fresh ? ` ${fresh} fresh from your calendar still need filling in.` : ""}\nYou can still add ${k === "pay" ? "it" : "one"} on any gig${k === "client" ? "; they're listed under People › Clients › No client" : ""}.`, { yes: "Stop asking" })) return;
  skipNeed(gs, k); closeSheet(); save(); toast(`Stopped asking about ${NEED_WORDS[k]}`);
}
let NS = null;
// One answer per gig name (same name = usually the same answer). Blank = keep asking; "not applicable" = stop asking.
function needSheet(k) {
  const by = new Map(); needGigs(k).forEach(g => { const t = normTitle(g.title); if (!by.has(t)) by.set(t, []); by.get(t).push(g); });
  const sets = [...by.values()].map(l => l.sort((a, b) => a.date.localeCompare(b.date))).sort((a, b) => b.length - a.length); NS = { k, sets };
  const n = sets.reduce((a, l) => a + l.length, 0), list = k === "client" ? D.clients : D.venues, word = k === "client" ? "client" : "venue";
  const box = (l, i) => k === "pay"
    ? `${field("Gig pay", moneyIn("nd_" + i, "", 'placeholder="Don\'t know yet"'))}<label class="check" style="padding:8px 0 0"><input type="checkbox" id="nd_x_${i}"><div class="grow t2">${NEED_NONE.pay}</div></label>`
    : field(k === "client" ? "Client" : "Venue", select("nd_" + i, [["", "Don't know yet"], ["__new", `+ New ${word}…`], ...list.slice().sort((a, b) => a.name.localeCompare(b.name)).map(x => [x.id, x.name]), ["__none", NEED_NONE[k]]], "", `onchange="showNew('nd_nw_${i}',this.value==='__new','nd_n_${i}')"`)) +
      `<div id="nd_nw_${i}" style="display:none">${field(`New ${word}'s name`, input("nd_n_" + i, nameCase(l[0].title)))}</div>`;
  pushSheet(shead(needTitle(n, NEED_WORDS[k])) + `<p class="hint" style="margin:0 4px">Gigs with the same name get one answer. Leave any blank and it'll keep asking; pick “not applicable” and it won't.</p>` +
    sets.map((l, i) => `<div class="card pad" style="margin-top:12px"><div class="t1" style="font-weight:800;overflow-wrap:anywhere">${esc(l[0].title)}</div><div class="t2">${l.length === 1 ? fdate(l[0].date) : `${l.length} gigs · ${fshort(l[0].date)} – ${fshort(l[l.length - 1].date)}, ${l[l.length - 1].date.slice(0, 4)}`}</div>${box(l, i)}</div>`).join("") +
    `<button class="lnk" style="margin-top:14px" onclick="needStop('${k}')">Stop asking about ${n === 1 ? "this one" : `all ${n}`}</button>
    <button class="btn sbtn" onclick="needSave()">Save</button>`);
}
function needSave() {
  const { k, sets } = NS; let done = 0;
  for (let i = 0; i < sets.length; i++) {
    const l = sets[i];
    if (k === "pay") { const p = num(val("nd_" + i)); if (p) { l.forEach(g => g.pay = p); done += l.length; } else if ($("#nd_x_" + i).checked) { skipNeed(l, "pay"); done += l.length; } continue; }
    let v = val("nd_" + i); if (!v) continue;
    if (v === "__none") { skipNeed(l, k); done += l.length; continue; }
    if (v === "__new") { const name = val("nd_n_" + i); if (!name) return toast(`Name the new ${k}`);
      if (k === "client") { v = "c_" + uid(); D.clients.push({ id: v, name, kind: "", city: "", contacts: [], notes: "" }); } else { const nv = newVenue({ name }); D.venues.push(nv); v = nv.id; } }
    l.forEach(g => g[k + "Id"] = v); done += l.length;
  }
  NS = null; closeSheet(); save(); toast(done ? `${done} gig${done === 1 ? "" : "s"} sorted` : "Nothing changed");
}
function laterSheet() {
  const gs = D.gigs.filter(g => g.later && g.status !== "cancelled").sort((a, b) => b.date.localeCompare(a.date));
  if (!gs.length) { closeSheet(); return render(); }
  openSheet(shead("Set aside for later") + `<p class="hint" style="margin:0 4px">Open one, fix what you can, then tap Done. No rush: this is admin.</p>
    <div class="card" style="margin-top:10px">${gs.slice(0, STEP).map(g => `<button class="row" onclick="closeSheet();openGig('${g.id}')">${cal(g.date)}<div class="grow" style="min-width:0"><div class="t1 ell">${gno(g)}${esc(g.title)}</div><div class="t2">${g.later === "split" ? "Needs its pay split" : "Details to sort out"}</div></div>${ICON.chev || ""}</button>`).join("")}</div>${gs.length > STEP ? `<p class="hint" style="margin:8px 4px 0">The ${STEP} most recent of ${gs.length}. The rest move up as you finish these.</p>` : ""}`);
}
function clearLater(id) { const g = gig(id); delete g.later; delete g.needsInfo; save(); toast("Done ✓"); }
function setLater(id, why) { const g = gig(id); g.later = why || "details"; store(JSON.stringify(D)); schedulePush(); }
// --- tip estimates: check them in one go
function tipVerify() {
  const gs = VG().filter(g => g.tips == null && tipEst(g) > 0).sort((a, b) => b.date.localeCompare(a.date)), show = gs.slice(0, STEP);
  if (!gs.length) { closeSheet(); return toast("No tip estimates to check"); }
  openSheet(shead("Tip estimates") + `<p class="hint" style="margin:0 4px">${gs.length} played gig${gs.length === 1 ? "" : "s"} with no tips written down, filled in from your usual. Fix any you remember, then verify. Not sure? Leave them: estimates still count, marked “est.”</p>
    <div class="card" style="margin-top:10px">${show.map(g => `<div class="row" style="gap:8px">${cal(g.date)}<div class="grow" style="min-width:0"><div class="t1 ell">${gno(g)}${esc(g.title)}</div><div class="t2 ell">${esc(subName(g) || (client(g.clientId) || {}).name || "")}</div></div><div style="flex:0 0 96px"><span class="mi sm"><b>$</b><input class="in tv" data-id="${g.id}" value="${tipEst(g)}" inputmode="decimal" aria-label="Tips for ${esc(g.title)}, ${fshort(g.date)}"></span></div></div>`).join("")}</div>
    <button class="btn sbtn" data-keep="tips" onclick="tipVerifySave()">Verify these ${show.length}</button>`);
}
// typed = you left without tapping Verify: only the ones you changed count as checked.
function tipVerifySave(typed) { let n = 0; document.querySelectorAll(".tv").forEach(i => { if (typed && i.value === i.defaultValue) return; const g = gig(i.dataset.id); if (g) { g.tips = num(i.value); n++; } }); closeSheet(); save(); toast(`Verified tips on ${n} gig${n === 1 ? "" : "s"}`); }
