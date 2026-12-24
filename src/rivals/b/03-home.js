// Home: tonight (or the next one), did you get paid, who owes you, what's coming up. Each part shows only if you track it and there's something in it.
const rb_place = g => [venueLabel(g), addressOf(g)].filter((x, i, a) => x && a.indexOf(x) === i);
const rb_maps = g => { const to = addressOf(g) || venueLabel(g); return to ? `https://maps.apple.com/?daddr=${encodeURIComponent(to)}&dirflg=d` : ""; };
// The Next gig card. Same card and same swipe as today's; the place is on it now, and the parts you don't track aren't.
function rb_homeCard(g, next, side) {
  const t = today(), past = g.date < t, c = rb_on("clients") && client(g.clientId), pay = rb_on("pay"), th = takeHome(g), split = pay && payoutTotal(g) > 0, nd = pd(g.date), mc = MPAL[nd.getMonth()], maps = rb_maps(g), pl = rb_place(g);
  const st = (k, l, v, s = "") => v ? `<div class="stat s-${k}"><div class="k">${l}</div><div class="v num">${ftime(v)}</div>${s}</div>` : "";
  const tiles = st("call", "Call", g.call) + st("load", "Load-in", g.loadIn) + st("play", past ? "Played" : "Plays", g.start, g.end ? `<div class="s">until ${ftime(g.end)}</div>` : "") + (D.settings.home ? rb_was.driveStat(g, side || past) : "");
  const n = diff(g.date, t), day = `${DOW[nd.getDay()]}, ${MON[nd.getMonth()]} ${nd.getDate()}`, big = n === 0 ? "Tonight" : n === 1 ? "Tomorrow" : g.id === next.id ? "Next gig" : day, small = big === day ? relDays(g.date) : n < 2 ? day : `${day} · ${relDays(g.date)}`;
  const who = [c && cname(c), rb_on("bands") && band(g.act) && esc(actName(g))].filter(Boolean).join(" · ");
  return `<div class="metal-card ngig rb-ng" data-id="${g.id}"><div><button class="mq" style="--mc:${mc[0]};color:${mc[1]}" onclick="openGig('${g.id}')"><h2>${big}</h2><b>${small}</b></button><div class="ng-b">
      <button class="ng-t" onclick="openGig('${g.id}')"><span class="grow"><span class="ng-n">${esc(g.title)}</span>${who ? `<span class="t2" style="font-weight:600">${who}</span>` : ""}</span>${pay && (+g.pay || th) ? `<span class="ng-p">${pill(th, gigTier(th))}<span class="t2">${split ? `yours of <b class="num">${money(g.pay)}</b>` : ""}</span></span>` : ""}</button>
      ${pl.length ? `<div class="rb-where">${ICON.pin}<span><b>${esc(pl[0])}</b>${pl[1] ? `<br>${esc(pl[1])}` : ""}</span></div>` : past ? "" : `<button class="rb-where lnk" onclick="openGig('${g.id}');gigEdit('${g.id}','venue')">${ICON.pin}<span>Where is it?</span></button>`}
      ${tiles ? `<div class="ng-s">${tiles}</div>` : past ? `<div style="height:10px"></div>` : `<button class="rb-where lnk" onclick="openGig('${g.id}');gigEdit('${g.id}','when')"><span>+ Add a start time</span></button>`}
      <div class="btns">${past ? "" : maps ? `<a class="btn2" href="${maps}" target="_blank" rel="noopener">${ICON.pin} Directions</a>` : ""}<button class="btn" onclick="openGig('${g.id}')">Go to gig</button></div></div></div></div>`;
}
// A gig from the last three nights that isn't marked paid yet: one row, one tap.
const rb_justPlayed = () => VG().filter(g => { const n = diff(today(), g.date); return n > 0 && n < 4 && ["booked", "invoiced"].includes(g.status) && (rb_bal(g) > 0 || !+g.pay && !(g.skip && g.skip.pay)); }).sort((a, b) => b.date.localeCompare(a.date));
function rb_home() {
  const t = today(), d = new Date(), s = D.settings, pay = rb_on("pay");
  let h = night(`<div class="kicker" style="margin-top:6px">${DOW[d.getDay()]}, ${MON[d.getMonth()]} ${d.getDate()}</div><div data-guide style="display:flex;justify-content:space-between;align-items:center;gap:10px;margin-bottom:0"><h1 style="margin:0;min-width:0" class="grow">Hey ${esc(s.name || "there")}</h1><button class="plus alt" style="flex:none" aria-label="Search" onclick="searchSheet()">${ICON.search}</button><button class="plus big" aria-label="Add a gig" onclick="gigForm()">${ICON.plus}</button></div>`);
  if (s.sample) h += `<div class="banner"><b>This is sample data.</b> Play around: nothing here is real. <button class="btn" style="width:100%;margin-top:12px" onclick="suFromSample()">Looks great, let's get started</button></div>`;
  h += setupRow();
  if (!D.gigs.length) { const W = needsYou(); rb_fillNeeds(W); return h + firstGig() + (W.length ? `<div id="needs">${rb_head("Needs you", "", "home", "", "home:needs")}</div><div class="card">${W.map(x => rb_needRow(x)).join("")}</div>` : ""); }
  const next = D.gigs.filter(g => g.date >= t && ["booked", "invoiced", "paid"].includes(g.status)).sort((a, b) => (a.date + a.start).localeCompare(b.date + b.start))[0];
  h += next ? nextDeck(next) : `<div class="card pad rb-quietline"><span class="grow">Nothing booked ahead.</span><button class="btn sm" onclick="gigForm()">Add a gig</button></div>`;
  const just = pay ? rb_justPlayed() : [], ji = new Set(rb_hid("home:just") ? [] : just.slice(0, 2).map(g => g.id)), oweAll = pay ? rb_owing() : [], owe = oweAll.filter(g => !ji.has(g.id)), up = VG().filter(g => g.date >= t && g.status !== "cancelled" && (!next || g.id !== next.id)).sort((a, b) => (a.date + a.start).localeCompare(b.date + b.start));
  const N = allNeeds().filter(x => x.area !== "money" && !(x.key || "").startsWith("check:")); rb_fillNeeds(N);
  const P = {};
  if (just.length && !rb_hid("home:just")) P.just = rb_head(just[0].date === addD(t, -1) ? "Last night" : "Just played", "", "money", "pay", "home:just") + just.slice(0, 2).map(g => `<div class="card rb-just"><button class="grow" onclick="openGig('${g.id}')"><span class="t1 ell">${esc(g.title)}</span><span class="t2">${just[0].date === addD(t, -1) && g === just[0] ? "" : fdate(g.date) + " · "}${rb_bal(g) ? `<b class="num">${money(rb_bal(g))}</b> not in yet` : "No pay written down"}</span></button><button class="btn" onclick="rb_paid('${g.id}')">Got paid</button></div>`).join("");
  if (owe.length && !rb_hid("home:owed")) P.owed = `<div id="owes">${rb_head("Who owes you", `<b class="num">${money(oweAll.reduce((a, g) => a + owed(g), 0))}</b>`, "money", "pay", "home:owed")}</div><div class="card">${owe.slice(0, 2).map(rb_oweRow).join("")}${oweAll.length > 2 ? `<button class="row more" onclick="markOrigin();ui.moneyAct='all';tab2('money');rb_at('#owes')">${oweAll.length - Math.min(2, owe.length)} more · Go to Money ›</button>` : ""}</div>`;
  if (up.length && !rb_hid("home:up")) { const m = up.filter(g => g.date.slice(0, 7) === t.slice(0, 7)).length; P.up = rb_head("Coming up", m ? `${m} more in ${MONTHS[d.getMonth()]}` : "", "gigs", "", "home:up") + gigCards(up, { n: 4, more: ["Go to Gigs ›", "tab('gigs')"] }); }
  if (N.length && !rb_hid("home:needs")) P.needs = `<div id="needs">${rb_head("Needs you", allNeeds().length > Math.min(N.length, 3) ? `<button class="back seeall" onclick="needsGo()">See all ${allNeeds().length} ›</button>` : "", "home", "", "home:needs")}</div><div class="card">${N.sort((a, b) => b.pri - a.pri || b.urg - a.urg).slice(0, 3).map(x => rb_needRow(x)).join("")}</div>`;
  const q = rb_on("marketing") && !rb_hid("home:quiet") ? rb_quiet() : [];
  if (q.length) P.quiet = rb_head("Been a while", "", "people", "marketing", "home:quiet") + `<div class="card">${q.slice(0, 2).map(rb_quietRow).join("")}${q.length > 2 ? `<button class="row more" onclick="rb_goPeople()">${q.length - 2} more · Go to People ›</button>` : ""}</div>`;
  if (!rb_hid("home:month")) { const v = rb_monthCard(); if (v) P.month = rb_head("This month", "", "money", "", "home:month") + v; }
  // What you use comes first. Settled when Home opens, then left alone until you leave it.
  if (!ui.rbOrder) { const u = rb_uses(), base = rb_simple() ? ["up", "owed", "needs", "month", "quiet"] : ["owed", "up", "needs", "quiet", "month"], rank = k => (u[k] || 0) >= 3 ? u[k] : 0; ui.rbOrder = ["just", ...(N.some(x => x.fresh) ? ["needs"] : []), ...base.map((k, i) => [k, i]).sort((a, b) => rank(b[0]) - rank(a[0]) || a[1] - b[1]).map(x => x[0])].filter((k, i, a) => a.indexOf(k) === i); }
  return h + ui.rbOrder.map(k => P[k] ? `<div class="rb-s" data-s="${k}">${P[k]}</div>` : "").join("");
}
// Which part of Home you tap, counted on this phone only. Three taps and it starts to climb; at 24 everything halves, so old habits fade.
const RB_USE = "gig-app-rb-uses", rb_uses = () => { try { return JSON.parse(lsGet(RB_USE)) || {}; } catch (e) { return {}; } };
addEventListener("click", e => { const s = e.target.closest && e.target.closest(".rb-s"); if (!s || !e.target.closest("button,a,.row") || e.target.closest(".rb-dots")) return; const u = rb_uses(), k = s.dataset.s; u[k] = (u[k] || 0) + 1; if (u[k] > 24) Object.keys(u).forEach(x => u[x] = Math.floor(u[x] / 2)); lsSet(RB_USE, JSON.stringify(u)); }, true);
// This month, counted the way Money counts it (fk_monthNums): your take-home by the night you played, paid or not, with what's still
// booked as the pale end of the bar. With no pay written down it counts gigs.
function rb_monthCard() {
  const m = fk_monthNums("all"); if (!m.a && !m.b && !m.c) return "";
  const top = Math.max(m.a + m.c, m.b, 1), f = v => m.paid ? money(v) : v, mc = ym => MCOL[+ym.slice(5) - 1], d = pd(m.ym + "-01"); d.setMonth(d.getMonth() - 1);
  const bar = (l, ym, v, c) => `<span class="rb-bar"><span class="t2">${l}</span><i style="--w:${Math.max(3, Math.round((v + c) / top * 100))}%;--f:${c ? Math.round(v / (v + c) * 100) : 100}%;--mc:${mc(ym)}"></i><b class="num">${f(v)}</b></span>`;
  return `<button class="card pad rb-vs" onclick="markOrigin();${m.paid ? "ui.moneyAct='all';tab2('money');rb_at('#m_year')" : "tab2('gigs')"}"><span class="rb-vs-t">${fk_monthHead(m)}</span>${bar(`${m.name} so far`, m.ym, m.a, m.c)}${bar(m.last, iso(d).slice(0, 7), m.b, 0)}<span class="t2 rb-vs-n">${m.paid ? "Your take-home by the night you played" : "Gigs on the calendar"}${m.c ? ". The pale part is still to come" : ""}</span></button>`;
}
function rb_goPeople() { markOrigin(); ui.people = "clients"; tab2("people"); }
const rb_at = sel => { const e = $(sel); if (e) e.scrollIntoView({ block: "center" }); };
