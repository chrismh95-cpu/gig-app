// Home: next gig, money tiles, Needs you (and dismissing), Coming up, the later pile, tip estimates to check.
// Needs you rows: tap one for more, or swipe it left to dismiss it with a reason (presets you can edit).
let NEEDS = {};
const needRow = x => !x.key ? x.html : `<div class="swipe"><div class="sw-in">${x.html.replace('<div class="row">', `<div class="row" role="button" tabindex="0" onclick="if(!event.target.closest('button,a'))needOpen('${esc(x.key)}')">`)}<button class="sw-x" onclick="dismissForm('${esc(x.key)}')">Dismiss</button></div></div>`;
function needOpen(key) {
  const x = NEEDS[key]; if (!x) return;
  pushSheet(shead(esc(x.title)) + `<div class="card">${x.html}</div>` +
    (() => {
      const [kind, ref] = key.split(":"), B = (fn, l, main) => `<button class="${main ? "btn" : "btn2"}" style="width:100%;margin-top:${main ? 12 : 8}px" onclick="${fn}">${l}</button>`;
      if (["lock", "inv", "late", "info"].includes(kind) && gig(ref)) { const g = gig(ref), c = client(g.clientId); return B(`openGig('${ref}')`, `Go to gig ${g.no ? "#" + g.no : ""} ›`, 1) + (c ? B(`openPeople('client','${c.id}')`, `Go to ${esc(c.name)} ›`) : ""); }
      return kind === "check" && client(ref) ? B(`openPeople('client','${ref}')`, `Go to ${esc(client(ref).name)} ›`, 1) : "";
    })() +
    `<p class="hint" style="margin:14px 4px 0">Not something you need to do? Dismiss it and it won't come back${key.startsWith("check:") ? " until there's a new gig with them" : ""}.</p>` +
    `<button class="btn2" style="width:100%;margin-top:10px" onclick="dismissForm('${esc(key)}')">Dismiss…</button>`);
}
function dismissForm(key, editing) {
  const x = NEEDS[key], rs = D.settings.dismissReasons;
  const body = shead("Dismiss: why?", `<button class="back" onclick="closeTop()">Cancel</button>`) + (x ? `<p class="hint" style="margin:0 4px">${esc(x.title)}</p>` : "") +
    `<div class="card" style="margin-top:12px">${rs.map((r, i) => editing
      ? `<div class="row"><div class="grow t1">${esc(r)}</div><button class="btn2 sm danger" onclick="D.settings.dismissReasons.splice(${i},1);save();dismissForm('${esc(key)}',1)" aria-label="Delete ${esc(r)}">✕</button></div>`
      : `<button class="row" onclick="dismissIt('${esc(key)}',${i})"><div class="grow t1">${esc(r)}</div>${ICON.chev}</button>`).join("") || empty("No reasons yet. Add one below.")}</div>` +
    (editing ? `<div class="f2" style="align-items:flex-end;margin-top:10px">${field("New reason", input("dr_new", "", 'placeholder="Books through an agent now"'))}<button class="btn" style="flex:0 0 auto;margin-bottom:3px" onclick="const v=val('dr_new');if(v){D.settings.dismissReasons.push(v);save();dismissForm('${esc(key)}',1)}">Add</button></div>
      <button class="lnk" onclick="dismissForm('${esc(key)}')">Done editing</button>`
      : `<div class="btns" style="margin-top:12px"><button class="btn2" onclick="dismissIt('${esc(key)}',-1)">No reason</button><button class="btn2" onclick="dismissForm('${esc(key)}',1)">Edit reasons</button></div>`);
  if ($("#sheet").innerHTML && $(".ov:last-child h2") && /^Dismiss/.test($(".ov:last-child h2").textContent)) openSheet(body); else pushSheet(body);
}
function dismissIt(key, i) {
  D.dismissed[key] = { at: today(), reason: i >= 0 ? D.settings.dismissReasons[i] : "" };
  closeSheet(); save(); toast("Dismissed" + (i >= 0 ? ": " + D.settings.dismissReasons[i] : ""));
}
VIEWS.home = () => {
  const t = today(), d = new Date(), s = D.settings;
  const next = D.gigs.filter(g => g.date >= t && ["booked", "hold"].includes(g.status)).sort((a, b) => (a.date + a.start).localeCompare(b.date + b.start))[0];
  const ym = t.slice(0, 7);
  const earned = D.gigs.flatMap(g => g.payments || []).filter(p => p.date.slice(0, 7) === ym).reduce((a, p) => a + +p.amount, 0);
  const owing = D.gigs.filter(g => owed(g) > 0), owedSum = owing.reduce((a, g) => a + owed(g), 0), late = owing.filter(isLate).length;
  let h = `<div class="kicker" style="margin-top:6px">${DOW[d.getDay()]}, ${MON[d.getMonth()]} ${d.getDate()}</div><div style="display:flex;justify-content:space-between;align-items:center;gap:10px;margin-bottom:16px"><h1 style="margin:0;min-width:0">Hey ${esc(s.name || "there")}</h1><button class="plus alt" style="flex:none" aria-label="Search" onclick="searchSheet()">${ICON.search}</button></div>`;
  if (s.sample) h += `<div class="banner"><b>This is sample data.</b> Play around: nothing here is real. When you're ready, More › Start fresh.</div>`;
  if (next) {
    const c = client(next.clientId), ct = tierOf(next.clientId), lu = lineup(next);
    h += sec("Next gig", diff(next.date, t) === 0 ? "Today" : diff(next.date, t) === 1 ? "Tomorrow" : "In " + diff(next.date, t) + " days");
    const th = takeHome(next), split = payoutTotal(next) > 0;
    h += `<div class="metal-card r-${gigTier(th)}"><div><button style="display:flex;gap:12px;align-items:flex-start;width:100%;text-align:left" onclick="openGig('${next.id}')">${cal(next.date)}<div class="grow"><div class="t1" style="font-family:var(--hf);font-size:20px;font-weight:800">${gno(next)}${esc(next.title)}</div>
      <div class="t2" style="font-weight:700;color:var(--ink)">${esc(actName(next))}${lu ? " · " + esc(lu.name) : ""}</div><div class="t2" style="font-weight:600">${c ? cname(c) : esc(venueLabel(next))}</div></div>
      <div style="text-align:right;flex:none">${pill(th, gigTier(th))}<div class="t2" style="margin-top:8px">${split ? `yours of <b class="num" style="color:var(--ink)">${money(next.pay)}</b>` : "all yours"}</div></div></button>
    <div style="display:flex;gap:8px;margin:14px 0">${next.call ? `<div class="stat"><div class="k">Call</div><div class="v num" style="font-size:18px">${ftime(next.call)}</div></div>` : ""}${next.loadIn ? `<div class="stat"><div class="k">Load-in</div><div class="v num" style="font-size:18px">${ftime(next.loadIn)}</div></div>` : ""}<div class="stat"><div class="k">Plays</div><div class="v num" style="font-size:18px">${ftime(next.start)}</div>${next.end ? `<div class="s">until ${ftime(next.end)}</div>` : ""}</div>${driveStat(next)}</div>
    <div class="btns">${addressOf(next) || venueLabel(next) ? `<a class="btn2" href="https://maps.apple.com/?daddr=${encodeURIComponent(addressOf(next) || venueLabel(next))}&dirflg=d" target="_blank" rel="noopener">${ICON.pin} Directions</a>` : ""}<button class="btn" onclick="openGig('${next.id}')">Go to gig</button></div></div></div>`;
  }
  h += sec("Money", MON[d.getMonth()]);
  h += `<div class="tiles"><button class="tile gl-green" onclick="tab('money')"><div class="k">Earned in ${MON[d.getMonth()]}</div><div class="v num">${money(earned)}</div><div class="s">${D.gigs.filter(g => g.date.slice(0, 7) === ym && counts(g)).length} gigs this month</div></button>
  <button class="tile ${owedSum ? "gl-red" : "gl-gray"}" onclick="tab('money')"><div class="k">Owed to you</div><div class="v num">${money(owedSum)}</div><div class="s">${owedSum ? `${owing.length} gig${owing.length === 1 ? "" : "s"}${late ? " · " + late + " late" : ""}` : "All paid up"}</div></button></div>`;
  // Needs you, by priority: getting booked first, then getting paid, then admin.
  // Within a level: most urgent first, then quickest. Volume alone never makes something important.
  const N = [], add = (pri, urg, ease, html, key, title) => { if (!key || !D.dismissed[key]) N.push({ pri, urg, ease, html, key, title }); }, doc = `<span class="ring r-none"><span>${ICON.doc}</span></span>`;
  D.gigs.filter(g => ["inquiry", "hold"].includes(g.status) && g.date >= t).forEach(g => {
    const c = client(g.clientId), dd = diff(g.date, t);
    add(3, -dd, 1, `<div class="row">${ring(c ? c.name : g.title, tierOf(g.clientId))}<div class="grow"><div class="t1">Lock in ${gno(g)}${esc(g.title)}</div><div class="t2">${g.status === "hold" ? "On hold" : "Inquiry"} · ${fshort(g.date)} · ${relDays(g.date)}</div></div><button class="btn sm" onclick="openGig('${g.id}')">Go to</button></div>`, "lock:" + g.id + ":" + g.date, "Lock in " + (g.no ? "#" + g.no + " " : "") + g.title);
  });
  D.gigs.filter(g => g.status === "booked" && g.date < t && owed(g) > 0 && !g.later).forEach(g => {
    const c = client(g.clientId), ago = diff(t, g.date), fresh = ago <= 45;
    add(fresh ? 2 : 1, fresh ? ago : -ago, 1, `<div class="row">${ring(c ? c.name : "?", tierOf(g.clientId))}<div class="grow"><div class="t1">Invoice ${gno(g)}${esc(g.title)}</div><div class="t2">${esc(c ? c.name + " · " : "")}${fshort(g.date)} · ${money(owed(g))}</div></div><button class="btn sm" onclick="quickInvoice('${g.id}')">Invoice</button></div>`, "inv:" + g.id, "Invoice " + (g.no ? "#" + g.no + " " : "") + g.title);
  });
  D.gigs.filter(isLate).forEach(g => {
    const c = client(g.clientId), late = diff(t, dueDate(g));
    add(late >= 30 ? 2 : 1, late, 1, `<div class="row">${ring(c ? c.name : "?", tierOf(g.clientId))}<div class="grow"><div class="t1">${esc(c ? c.name : g.title)} hasn't paid</div><div class="t2">${gno(g)}${money(owed(g))} · ${late} day${late === 1 ? "" : "s"} late</div></div><button class="btn2 sm" onclick="textReminder('${g.id}')">Text</button></div>`, "late:" + g.id, (c ? c.name : g.title) + " hasn't paid");
  });
  D.clients.forEach(c => {
    const s = stats(c.id);
    if (s.n >= 5 && !s.next && s.last && diff(t, s.last) > 60) {
      const p = primary(c);
      add(2, -diff(t, s.last), 1, `<div class="row">${ring(c.name, s.tier)}<div class="grow"><div class="t1">Check in with ${esc(c.name)}</div><div class="t2">Steady client, quiet since ${fshort(s.last)}</div></div>${p && p.phone ? `<a class="btn2 sm" href="${smsHref(p.phone, `Hi ${p.name.split(" ")[0]}! Hope things are good at ${c.name}. Want to get some dates on the calendar?`)}">Text</a>` : ""}</div>`, "check:" + c.id + ":" + s.last, "Check in with " + c.name);
    }
  });
  if (CALQ && CALQ.length) add(1, 1, 2, `<div class="row">${doc}<div class="grow"><div class="t1">${CALQ.length} calendar event${CALQ.length === 1 ? "" : "s"} to sort</div><div class="t2">Gig or not?</div></div><button class="btn2 sm" onclick="calSort()">Sort</button></div>`);
  // Imported gigs waiting for details: said by what they need, most important first (client, then who played and the pay, then paid or not, then venue and time).
  const nt = needsText(VG().filter(g => g.needsInfo && !g.later), t);
  if (nt.t1) add(1, 0, 2, `<div class="row">${doc}<div class="grow"><div class="t1">${nt.t1}</div>${nt.t2 ? `<div class="t2">${nt.t2}</div>` : ""}</div><button class="btn2 sm" onclick="batchFill()">Fill in</button></div>`);
  // A booked gig in the next 30 days with no start time or venue: you have to show up, so it's Soon, not admin.
  VG().forEach(g => {
    const what = showUpNeeds(g, t); if (!what) return; const c = client(g.clientId);
    add(2, 40 - diff(g.date, t), 1, `<div class="row">${ring(c ? c.name : g.title, tierOf(g.clientId))}<div class="grow"><div class="t1">${gno(g)}${esc(g.title)} needs ${what}</div><div class="t2">${fshort(g.date)} · ${relDays(g.date)}</div></div><button class="btn sm" onclick="openGig('${g.id}')">Go to</button></div>`, "info:" + g.id + ":" + g.date, (g.no ? "#" + g.no + " " : "") + g.title + " needs " + what);
  });
  const nl = D.gigs.filter(g => g.later && g.status !== "cancelled").length;
  if (nl) add(1, -1, 3, `<div class="row">${doc}<div class="grow"><div class="t1">${nl} complicated gig${nl === 1 ? "" : "s"}</div><div class="t2">Set aside: subs, odd splits, things to dig up</div></div><button class="btn2 sm" onclick="laterSheet()">See</button></div>`);
  // Same name, same client, three or more times: probably one gig over and over. Offer to link them.
  const grp = {}; D.gigs.forEach(g => { if (g.linkId || g.status === "cancelled" || g.needsInfo) return; const k = normTitle(g.title) + "|" + (g.clientId || ""); (grp[k] = grp[k] || []).push(g); });
  Object.entries(grp).filter(([k, gs]) => gs.length >= 3 && k[0] !== "|").forEach(([k, gs]) => add(1, -0.5, 1, `<div class="row">${doc}<div class="grow"><div class="t1">Link ${gs.length} “${esc(gs[0].title)}” gigs?</div><div class="t2">Edit them in one place; changes apply everywhere</div></div><button class="btn2 sm" onclick="linkGroup('${esc(k)}')">Link</button></div>`, "link:" + k, `Link ${gs.length} “${gs[0].title}” gigs?`));
  const te = VG().filter(g => g.tips == null && tipEst(g) > 0).length;
  if (te) add(1, -2, 2, `<div class="row">${doc}<div class="grow"><div class="t1">${te} tip estimate${te === 1 ? "" : "s"} to check</div><div class="t2">Filled in from your usual. Verify, fix, or leave them</div></div><button class="btn2 sm" onclick="tipVerify()">Check</button></div>`);
  N.sort((a, b) => b.pri - a.pri || b.urg - a.urg || a.ease - b.ease);
  NEEDS = {}; N.forEach(x => { if (x.key) NEEDS[x.key] = x; });
  h += sec("Needs you", N.length ? N.length : "");
  if (!N.length) h += `<div class="card">${empty("Nothing needs you right now.")}</div>`;
  const LV = { 3: "Do first", 2: "Soon", 1: "When you have time" };
  [3, 2, 1].forEach(pri => {
    const items = N.filter(x => x.pri === pri); if (!items.length) return;
    h += `<div class="kicker" style="margin:12px 6px 6px">${LV[pri]}</div><div class="card">${capList("need" + pri, items.map(needRow))}</div>`;
  });
  const up = VG().filter(g => g.date >= t && g.status !== "cancelled" && (!next || g.id !== next.id)).sort((a, b) => (a.date + a.start).localeCompare(b.date + b.start)).slice(0, 12);
  if (up.length) h += sec("Coming up", `<button class="back" style="padding:0" onclick="tab('gigs')">All gigs ›</button>`) + gigReel(up);
  const nUp = VG().filter(g => g.date >= t && g.status !== "cancelled").length;
  h += `<button class="pageend" style="width:calc(100% - 12px)" onclick="tab('gigs')">${nUp} gig${nUp === 1 ? "" : "s"} coming up · All gigs ›</button>`;
  return h;
};
function laterSheet() {
  const gs = D.gigs.filter(g => g.later && g.status !== "cancelled").sort((a, b) => b.date.localeCompare(a.date));
  if (!gs.length) { closeSheet(); return render(); }
  openSheet(shead("Set aside for later") + `<p class="hint" style="margin:0 4px">Open one, fix what you can, then tap Done. No rush: this is admin.</p>
    <div class="card" style="margin-top:10px">${gs.map(g => `<button class="row" onclick="closeSheet();openGig('${g.id}')">${cal(g.date)}<div class="grow" style="min-width:0"><div class="t1 ell">${gno(g)}${esc(g.title)}</div><div class="t2">${g.later === "split" ? "Needs its pay split" : "Details to sort out"}</div></div>${ICON.chev || ""}</button>`).join("")}</div>`);
}
function clearLater(id) { const g = gig(id); delete g.later; delete g.needsInfo; save(); toast("Done ✓"); }
function setLater(id, why) { const g = gig(id); g.later = why || "details"; store(JSON.stringify(D)); schedulePush(); }
// --- tip estimates: check them in one go
function tipVerify() {
  const gs = VG().filter(g => g.tips == null && tipEst(g) > 0).sort((a, b) => b.date.localeCompare(a.date)), show = gs.slice(0, 40);
  if (!gs.length) { closeSheet(); return toast("No tip estimates to check"); }
  openSheet(shead("Tip estimates") + `<p class="hint" style="margin:0 4px">${gs.length} played gig${gs.length === 1 ? "" : "s"} with no tips written down, filled in from your usual. Fix any you remember, then verify. Not sure? Leave them: estimates still count, marked “est.”</p>
    <div class="card" style="margin-top:10px">${show.map(g => `<div class="row" style="gap:8px">${cal(g.date)}<div class="grow" style="min-width:0"><div class="t1 ell">${gno(g)}${esc(g.title)}</div><div class="t2 ell">${esc(subName(g) || (client(g.clientId) || {}).name || "")}</div></div><div style="flex:0 0 96px"><span class="mi sm"><b>$</b><input class="in tv" data-id="${g.id}" value="${tipEst(g)}" inputmode="decimal" aria-label="Tips for ${esc(g.title)}, ${fshort(g.date)}"></span></div></div>`).join("")}</div>
    <button class="btn sbtn" onclick="tipVerifySave()">Verify these ${show.length}</button>`);
}
function tipVerifySave() { let n = 0; document.querySelectorAll(".tv").forEach(i => { const g = gig(i.dataset.id); if (g) { g.tips = num(i.value); n++; } }); closeSheet(); save(); toast(`Verified tips on ${n} gig${n === 1 ? "" : "s"}`); }
