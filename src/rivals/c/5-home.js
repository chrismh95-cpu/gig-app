// Version C's Home: your next gig, one door into the queue, this month in a sentence. The door says what's
// behind it in the person's own words and how long it takes.
// What's waiting, as short lines. Gigs with missing details are one line, however many questions they need.
function rc_lines(L) {
  const out = [], pile = L.cards.filter(c => c.ids && /^(who|paid|client|pay)s?:/.test(c.k)), ids = new Set(pile.flatMap(c => c.ids)); let put = false;
  L.cards.forEach(c => {
    if (pile.includes(c)) { if (!put) out.push({ t: ids.size === 1 ? `${c.name} needs a few details` : `${ids.size} gigs need a few details`, a: "gigs", s: "gigs" }); put = true; return; }
    out.push(c.k.startsWith("owe:") ? { t: c.amt && /^Did/.test(c.q) ? `${c.q.replace(/\?$/, "")} for ${c.n === 1 && !/ gigs for /.test(c.name) ? c.line.replace(/^\w+, /, "") : "your gigs"}?` : c.q, a: "money", s: "money" } : c.k.startsWith("up:") ? { t: `Check in with ${c.name}`, a: "people", s: "people" } : c.k.startsWith("inq:") ? { t: `Is ${c.name} on?`, a: "gigs", s: "gigs" } : c.k.startsWith("cal:") ? { t: `Is “${c.name}” a gig?`, a: "more", s: "gigs" } : { t: `${c.k.startsWith("when:") ? "What time is" : "Where is"} ${c.name}?`, a: "gigs", s: "gigs" });
  });
  return out;
}
function rc_door() {
  rc_waitTidy(); const L = rc_left("all"), l = rc_lines(L);
  if (!l.length) return `<div class="card rc-clear" id="needs"><span class="rc-tick">${ICON.check}</span><span class="t1">Nothing is waiting on you</span></div>`;
  return `<button class="rc-door${l.length > 1 ? " m1" : ""}" id="needs" onclick="rcq_open('all')"><span class="rc-dh"><b>${l.length === 1 ? "One thing needs you" : `${l.length} things need you`}</b><small>${rc_time(L.secs).replace(/^./, x => x.toUpperCase())}</small></span>
    <span class="rc-dl">${l.slice(0, 3).map(x => `<span data-c="${x.a}"><i></i><span>${x.t}</span></span>`).join("")}${l.length > 3 ? `<span class="mo"><i></i><span>and ${l.length - 3} more</span></span>` : ""}</span><span class="rc-go">Start answering</span></button>`;
}
// The Next gig card (it still swipes to the gigs around it): when, where, and what it pays. That's the whole card.
function rc_homeCard(g, next, side) {
  const t = today(), past = g.date < t, c = client(g.clientId), nd = pd(g.date), mc = MPAL[nd.getMonth()], at = addressOf(g), place = venueLabel(g), to = at || place, th = takeHome(g), b = band(g.act);
  const ex = [g.call && `Call ${ftime(g.call)}`, g.loadIn && `Load-in ${ftime(g.loadIn)}`].filter(Boolean).join(", ");
  const what = place && normTitle(place) !== normTitle(g.title) ? g.title : c && normTitle(c.name) !== normTitle(place || g.title) ? "For " + c.name : "";
  return `<div class="metal-card ngig rc-ng" data-id="${g.id}"><div><button class="mq" style="--mc:${mc[0]};color:${mc[1]}" onclick="openGig('${g.id}')"><h2>${g.id === next.id ? "Next gig: " : ""}${DOW[nd.getDay()]}, ${MON[nd.getMonth()]} ${nd.getDate()}</h2><b>${relDays(g.date)}</b></button><div class="ng-b">
      <button class="rc-nw" onclick="openGig('${g.id}')"><span class="ng-n">${esc(place || g.title || "Untitled gig")}</span>${at && normTitle(at) !== normTitle(place) ? `<span class="t2">${esc(at)}</span>` : ""}${what || b ? `<span class="t2">${esc([what, b && "with " + b.name].filter(Boolean).join(", "))}</span>` : ""}
      <span class="rc-tp"><b class="num">${g.start ? ftime(g.start) + (g.end ? ` to ${ftime(g.end)}` : "") : "No start time yet"}</b>${+g.pay ? `<b class="num">${money(th)}${th !== +g.pay ? " yours" : ""}</b>` : `<span class="t2">No pay yet</span>`}</span>${ex ? `<span class="t2">${ex}</span>` : ""}</button>
      ${D.settings.home && to ? `<div class="ng-s">${driveStat(g, side || past)}</div>` : ""}
      <div class="btns">${to && !past ? `<a class="btn2" href="https://maps.apple.com/?daddr=${encodeURIComponent(to)}&dirflg=d" target="_blank" rel="noopener">${ICON.pin} Directions</a>` : ""}<button class="btn" onclick="openGig('${g.id}')">Go to gig</button></div></div></div></div>`;
}
function rc_home() {
  const t = today(), d = new Date(), s = D.settings, ym = t.slice(0, 7);
  const next = D.gigs.filter(g => g.date >= t && ["booked", "invoiced", "paid"].includes(g.status)).sort((a, b) => (a.date + (a.start || "")).localeCompare(b.date + (b.start || "")))[0];
  let h = night(`<div class="kicker" style="margin-top:6px">${DOW[d.getDay()]}, ${MON[d.getMonth()]} ${d.getDate()}</div><div data-guide style="display:flex;justify-content:space-between;align-items:center;gap:10px;margin-bottom:0"><h1 style="margin:0;min-width:0" class="grow">Hey ${esc(s.name || "there")}</h1><button class="plus alt" style="flex:none" aria-label="Search" onclick="searchSheet()">${ICON.search}</button><button class="plus big" aria-label="Add a gig" onclick="gigForm()">${ICON.plus}</button></div>`);
  if (s.sample) h += `<div class="card rc-strip"><span class="grow">These gigs are made up</span><button class="btn sm" onclick="suFromSample()">Start with mine</button></div>`;
  else if (D.setup && !D.setup.done) h += `<div class="card rc-strip"><span class="grow">Finish setting up</span><button class="btn sm" onclick="setupOpen()">Continue</button></div>`;
  if (!D.gigs.length) return h + firstGig();
  if (next) h += nextDeck(next);
  else h += `<div class="card rc-strip"><span class="grow">Nothing booked ahead</span><button class="btn sm" onclick="gigForm()">Add a gig</button></div>`;
  h += rc_door();
  const mh = rc_monthHTML("all", "tab('money')", true); if (mh) h += `<div style="margin-top:14px">${mh}</div>`;
  const up = VG().filter(g => g.date >= t && g.status !== "cancelled" && (!next || g.id !== next.id)), mo = up.filter(g => g.date.slice(0, 7) === ym).length;
  if (up.length) h += `<div class="card" style="margin-top:14px">${kindRow(mo ? `${plural(mo, "more gig")} in ${MONTHS[d.getMonth()]}` : `${plural(up.length, "more gig")} coming up`, mo && up.length > mo ? `${up.length - mo} after that` : "See the whole list", "", "tab('gigs')", "h_gigs")}</div>`;
  return h;
}
piece("c", "home", { label: "One door", note: "Your next gig, one door to what needs you with how long it takes, and this month in a sentence.", views: { home: rc_home }, fns: { homeCard: rc_homeCard } });
