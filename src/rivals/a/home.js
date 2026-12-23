// Home is Tonight: the next gig on the dark, readable from where the music stand is. Then the month in words. Then at most three things.
function ra_next() {
  const t = today(), k = g => g.date + (g.start || "99");
  return VG().filter(g => g.date >= t && ["booked", "invoiced", "paid"].includes(g.status) && !(g.date === t && ra_played(g))).sort((a, b) => k(a).localeCompare(k(b)));
}
// The gig on the dark. top = what sits in the first row (Home's buttons, or a page's way back).
function ra_stage(g, top) {
  const th = takeHome(g), split = payoutTotal(g) > 0, w = ra_where(g), a0 = addressOf(g) || "", a = w && a0.toLowerCase().startsWith(w.toLowerCase()) ? a0.slice(w.length).replace(/^[\s,]+/, "") : a0, low = [g.call && `Call ${ftime(g.call)}`, g.loadIn && `Load-in ${ftime(g.loadIn)}`, g.end && `Done by ${ftime(g.end)}`].filter(Boolean);
  return `${top}<button type="button" class="ra-big" onclick="openGig('${g.id}')"><span class="ra-date">${ra_date(g)}</span>
    <span class="ra-time num">${g.start ? ra_t(g.start) : "No time yet"}</span>
    <span class="ra-place">${esc(w || g.title)}</span>${w && plain(w) !== plain(g.title) ? `<span class="ra-sub">${esc(g.title)}</span>` : ""}${a && plain(a) !== plain(w) ? `<span class="ra-sub">${esc(a)}</span>` : ""}${low.length ? `<span class="ra-low">${low.join("<i></i>")}</span>` : ""}</button>
    <div class="ra-foot">${g.pay ? `<button type="button" class="ra-pay" onclick="openGig('${g.id}')"><b class="num">${money(th)}</b><span>${split ? "your take-home" : "for you"}</span></button>` : ""}${ra_dir(g)}</div>`;
}
// The three things. Each is one line and its answer. key = what "Stop asking" turns off (it's listed in Options, one tap brings it back).
function ra_asks() {
  const t = today(), A = [], gc = g => `<div class="card tl-i ra-ask" data-id="${g.id}">${gigRow(g, { reel: 1 })}</div>`, from = addD(t, -30);
  const line = (key, t1, t2, fn, l, stop) => A.push({ key, html: `<div class="card ra-line"><div class="grow"><div class="t1">${t1}</div>${t2 ? `<div class="t2">${t2}</div>` : ""}</div>${stop ? `<button type="button" class="ra-x" aria-label="Stop asking about this" onclick="ra_stop('${stop}')">✕</button>` : ""}<button type="button" class="btn sm" onclick="${fn}">${l}</button></div>` });
  const settled = Object.keys(RA.settled).map(gig).filter(Boolean), fresh = VG().filter(g => ra_step(g) === "paid" && g.date >= from).sort((a, b) => b.date.localeCompare(a.date));
  // Just answered: it keeps its spot, and nothing new moves in until you come back to this page.
  const did = d => settled.filter(g => (g.date >= t && !ra_played(g)) === d), top = did(false).length ? did(false) : fresh.slice(0, 1);
  top.forEach(g => A.push({ key: "g" + g.id, html: gc(g) }));
  const owe = VG().filter(g => ra_step(g) === "paid" && !top.includes(g)).sort((a, b) => a.date.localeCompare(b.date)), sum = owe.reduce((a, g) => a + ra_left(g), 0);
  (did(true).length ? did(true) : VG().filter(g => g.status === "inquiry" && g.date >= t).sort((a, b) => a.date.localeCompare(b.date)).slice(0, 1)).forEach(g => A.push({ key: "g" + g.id, html: gc(g) }));
  if (owe.length) line("owe", `${money(sum)} still owed to you`, owe.length === 1 ? esc(owe[0].title) + ", " + fshort(owe[0].date) : `${owe.length} older gigs`, "ra_owes()", "See who");
  const nf = VG().filter(g => g.needsInfo && !g.later).length;
  if (CALQ && CALQ.length) line("sort", `${plural(CALQ.length, "calendar event")} to sort`, "Which ones are gigs?", "calSort()", "Sort");
  if (nf) line("fill", `${plural(nf, "gig")} from your calendar`, "Say who they're for and what they paid", "ra_pile()", "Tidy up", "fill");
  const mk = marketingNeeds()[0]; if (mk) { const id = mk.key.split(":")[1]; line("mk", mk.title.replace("Check in with", "Say hi to").replace(/</g, "&lt;"), "You haven't played for them in a while", `ra_hello('${id}')`, "Text", "marketing"); }
  needsYou().filter(x => x.key && !/^(lock|need):/.test(x.key)).forEach(x => { NEEDS[x.key] = x; A.push({ key: x.key, html: `<div class="card">${needRow(x)}</div>` }); });
  return A;
}
const ra_owes = () => { ui.moneySide = "in"; markOrigin(); tab2("money"); };
const ra_pile = () => { BSKIP = new Set(); batchFill(); };
// "Stop asking": off everywhere, kept on the list in Options.
function ra_stop(k) { trackSet(k, true); ra_offBar(k); }
function ra_offBar(k) {
  ra_barOff(); const e = document.createElement("div"); e.className = "toast ra-bar"; e.setAttribute("role", "status");
  e.innerHTML = `<span>Off. It's in Options.</span><button type="button" class="btn2 sm" onclick="ra_barOff();trackSet('${k}',false)">Bring back</button>`; document.body.appendChild(e); setTimeout(() => e.remove(), 6000);
}
// The month in words. Tap the first line for the gigs, the second for the money.
function ra_monthCard() {
  const m = ra_month(), v = ra_versus(m); if (!m.n && !m.lastN) return "";
  const a = m.left ? `<b>${plural(m.left, "gig")} left</b> in ${m.name}${m.come ? `, ${money(m.come)} to come` : ""}` : `No more gigs in ${m.name}${m.so ? `, ${money(m.so)} made` : ""}`;
  return `<div class="card ra-mon"><button type="button" class="row" onclick="ra_goMonth()"><span class="grow">${a}</span>${ICON.chev}</button>${v ? `<button type="button" class="row" onclick="ra_owes()"><span class="grow">${v}</span>${ICON.chev}</button>` : ""}</div>`;
}
function ra_goMonth() { gigsReset(); tab("gigs"); }
const ra_btns = () => `<button class="plus alt" aria-label="Search" onclick="searchSheet()">${ICON.search}</button><button class="plus big" aria-label="Add a gig" onclick="gigForm()">${ICON.plus}</button>`;
function ra_home() {
  const s = D.settings, up = ra_next(), g = up[0], same = g ? up.filter(x => x !== g && x.date === g.date) : [];
  const head = (t, sm) => `<div class="ra-top${sm ? " sm" : ""}"><h1>${t}</h1><span>${ra_btns()}</span></div>`;
  let h = g ? night(ra_stage(g, head(ra_day(g))) + same.map(x => `<button type="button" class="ra-then" onclick="openGig('${x.id}')">Then <b>${x.start ? ftime(x.start) : ""}</b> ${esc(ra_where(x) || x.title)} ›</button>`).join("")).replace('class="nh"', `class="nh ra-stage" style="--mc:${ra_mc(g)}"`)
    : night(head(D.gigs.length ? "Nothing Booked" : `Hey ${esc(s.name || "There")}`, 1));
  if (s.sample) h += `<div class="ra-made"><span>These gigs are made up.</span><button type="button" class="btn2 sm" onclick="suFromSample()">Start my own</button></div>`;
  h += setupRow(); NEEDS = {};
  if (!D.gigs.length) { const w = ra_asks(); return h + firstGig() + w.map(x => x.html).join(""); }
  h += ra_monthCard();
  const A = ra_asks(), n = allNeeds().length;
  h += `<div id="needs">${sec("Needs you", n > 3 ? `<button class="back seeall" onclick="needsGo()">See all ${n} ›</button>` : "", "home")}</div>`;
  h += A.length ? `<div class="ra-asks">${A.slice(0, 3).map(x => x.html).join("")}</div>` : `<p class="ra-calm">Nothing. Go practice.</p>`;
  return h;
}
piece("a", "home", { label: "Tonight", note: "Your next gig in big type, the month in one line, and three things at most.", views: { home: ra_home } });
