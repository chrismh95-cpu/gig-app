// A gig in a list: the day, the start time and the place first (what every tester looked for), then who's playing and who booked it.
// Never "Solo", never "$0" for a gig with no pay written down.
function fk_gigRow(g, opts = {}) {
  const c = rb_on("clients") && client(g.clientId), v = venueLabel(g), vn = (venue(g.venueId) || {}).name, b = rb_on("bands") && band(g.act), same = (x, y) => !!y && plain(x) === plain(y);
  // The time, who's playing (short), the place, who booked it. It may run to a second line; nothing is cut to a few letters.
  const thisYear = g.date.slice(0, 4) === today().slice(0, 4) || g.date > today() && diff(g.date, today()) < 300;   // this year, or the coming months: the tile says the weekday where the year was, so the line under the name starts with the time
  const when = [!thisYear && DOW[pd(g.date).getDay()], g.start && ftime(g.start)].filter(Boolean).join(" "), bits = [when, b ? esc(bandShort(b)) : "", v && !same(v, g.title) ? esc(v) : "", !opts.history && c && !same(c.name, g.title) && !same(c.name, v) && !same(c.name, vn) ? cname(c) : ""].filter(Boolean);
  let h = rb_gigRow(g, opts).replace(/<div class="t2 ell">[\s\S]*?<\/div>/, () => `<div class="t2 ell fk-t2">${bits.join(" · ") || relDays(g.date)}</div>`);
  if (thisYear) h = h.replace(/<u>\d{4}<\/u>/, `<u>${DOW[pd(g.date).getDay()]}</u>`);
  // A gig that's simply booked and still ahead doesn't need the word, only the dot.
  if (g.status === "booked" && !ra_played(g)) h = h.replace(/(<span class="st"><span class="dot d-[a-z]+"><\/span>)Booked(<\/span>)/, `$1<span class="sr">Booked</span>$2`);
  if (!rb_on("pay")) h = h.replace('<span class="dot d-yellow"></span>Not paid yet', '<span class="dot d-green"></span>Played');   // pay is off: nothing to wait for
  return h;
}
// The Gigs tab: today's list, and its count also says how many of them are still this month.
function fk_gigs() {
  const h = rb_V.gigs(), t = today(), m = t.slice(0, 7); if (ui.gigWhen !== "up") return h;
  return h.replace(/(<span class="lbl" id="gsum">)(\d+) coming up/, (_, a, n) => { const k = VG().filter(g => g.date >= t && g.date.slice(0, 7) === m && g.status !== "cancelled" && gigMatch(g)).length; return `${a}${n} coming up${+n && k !== +n ? ` · ${k || "none"} left in ${MONTHS[+m.slice(5) - 1]}` : ""}`; });
}
// The gig's own page. The card that swipes: the same dark card as Home, its one question, then the status and one line per detail.
function fk_gigHero(g) {
  const id = g.id, c = rb_on("clients") && client(g.clientId), v = venue(g.venueId), b0 = rb_on("bands") && band(g.act), lu = lineup(g), lnk = rb_on("links") && linkOf(g), nl = lnk ? linked(lnk.id).length : 0, th = takeHome(g), inv = rb_on("invoices"), note = !rb_on("pay") || ra_step(g) === "paid" || g.skip && g.skip.pay && !+g.pay ? "" : stNote(g);   // not when pay is off, when the card above is asking, or when the pay was left blank on purpose
  const lki = (...ks) => ks.some(k => fieldLock(g, k)) ? ` <span class="lk" style="margin:0 0 0 4px" title="Changed on this gig only">${ICON.lock}</span>` : "", add = w => `<span class="add">+ ${w}</span>`;
  const row = (k, label, html, fn, extra = "", cls = "") => `<div class="drow${cls}" data-r="${k}"><button class="dl" onclick="${fn}"><span class="k">${label}</span><span class="v">${html}</span></button>${extra}</div>`;
  const chg = (fn, what) => `<button class="dchg ped" onclick="${fn}" aria-label="Change the ${what}${lnk ? " (this gig is linked)" : ""}">${PENCIL}</button>`, yr = g.date.slice(0, 4) !== today().slice(0, 4) ? ", " + g.date.slice(0, 4) : "";
  return `<div class="fk-hero" data-id="${id}"><div class="ra-card" style="--mc:${ra_mc(g)}">${fk_stage(g, `<div class="ra-top"><h1>${ra_day(g)}</h1>${inv ? `<b class="ra-st num">Gig #${g.no || "–"}</b>` : ""}</div>`, true)}${fk_ask(g)}</div>
   <div class="metal-card ghero fk-det"><div>${note || isLocked(g) ? `<div class="fk-note"><span>${note}</span>${lockI(g)}</div>` : ""}${statusBar(g)}
   ${row("name", "Name", esc(g.title) + lki("title"), `gigEdit('${id}','title')`)}
   ${lnk ? `<div class="drow" data-r="linked"><button class="dl" onclick="seeGigs('link','${lnk.id}')"><span class="k">Linked</span><span class="v"><b>${esc(lnk.name)}</b>${subName(g) ? ` · ${esc(subName(g))}` : ""} · ${plural(nl, "gig")}&nbsp;›</span></button><button class="dchg ped" onclick="linkSheet('${lnk.id}')" aria-label="Edit all ${nl} linked gigs">${PENCIL}</button></div>` : ""}
   ${row("when", "When", `${fdate(g.date)}${yr}${g.start ? ` · ${ftime(g.start)}${g.end ? "–" + ftime(g.end) : ""}` : ""}${lki("start", "end", "loadIn", "call")}`, `gigEdit('${id}','when')`)}
   ${rb_on("clients") ? c ? row("client", fk_cl(), `<b>${cname(c)}</b>&nbsp;›${lki("clientId")}`, `openPeople('client','${c.id}')`, chg(`gigEdit('${id}','client')`, "client")) : row("client", fk_cl(), add(rb_simple() ? "Who booked it" : "Add a client"), `gigEdit('${id}','client')`, rb_dots("clients", "", "Client"), " rb-blank") : ""}
   ${rb_on("venues") ? v ? row("venue", "Where", `<b>${esc(venueLabel(g))}</b>&nbsp;›${lki("venueId", "roomId")}`, `openPeople('venue','${v.id}')`, chg(`gigEdit('${id}','venue')`, "venue")) : row("venue", "Where", add("Add the place"), `gigEdit('${id}','venue')`, rb_dots("venues", "", "Venue"), " rb-blank") : row("venue", "Where", v ? esc(venueLabel(g)) + lki("venueId", "roomId") : add("Add the place"), `gigEdit('${id}','venue')`)}
   ${rb_on("bands") ? b0 ? row("playing", "Playing", `<b>${esc(b0.name)}</b>${lu ? ` · ${esc(lu.name)}` : ""}&nbsp;›${lki("act", "lineupId")}`, `openPeople('band','${b0.id}')`, chg(`gigEdit('${id}','who')`, "band")) : row("playing", "Playing", esc(actName(g)) + lki("act"), `gigEdit('${id}','who')`) : ""}
   ${rb_on("pay") ? row("pay", "Pay", (+g.pay ? b0 || payoutTotal(g) ? `<b class="num">${money(g.pay)}</b> ${b0 ? "band pay" : "gig pay"}` : `<b class="num">${money(g.pay)}</b>` : g.skip && g.skip.pay ? "Not written down" : add("Add the pay")) + lki("pay") + (inv && +g.pay ? ` <span class="t2">· due ${termsTxt(termsOf(g))}</span>${termsLock(g) ? ` <span class="lk" style="margin:0 0 0 4px" title="Its own payment terms">${ICON.lock}</span>` : ""}` : ""), `gigEdit('${id}','pay')`) : ""}
   ${g.seriesId ? row("repeats", "Repeats", `↻ ${esc(g.repeat || "Repeats")} · ${D.gigs.filter(x => x.seriesId === g.seriesId).length} gigs`, `toast('Delete one or the rest from Delete below')`) : ""}
   ${lnk ? row("linkednotes", "Linked notes", lnk.notes ? esc(lnk.notes) : add(`Notes for all ${nl} linked gigs`), `linkNotes('${lnk.id}')`) : ""}
   ${row("notes", lnk ? "This gig's notes" : "Notes", g.notes ? esc(g.notes) : add(`Add notes${lnk ? " for this gig only" : ""}`), `gigEdit('${id}','notes')`)}
  </div></div></div>`;
}
// Drummer Mode says "Booked by" and "Where" on the rows, so the pop-ups a tap opens say the same.
const fk_gigEdit0 = gigEdit;
function fk_gigEdit(id, part) {
  fk_gigEdit0(id, part); if (!rb_simple() || part !== "client" && part !== "venue") return;
  const sh = $("#sheet .ov:last-child"); if (!sh) return;
  const W = part === "client" ? [["Client", "Booked by"], ["Pick a client", "Pick who"], ["+ New client…", "+ Someone new…"], ["No client / not applicable", "Nobody / not applicable"], ["New client's name", "Their name"]] : [["Venue", "Where"], ["No venue", "No place"], ["+ New venue…", "+ New place…"], ["New venue's name", "The place's name"]];
  sh.querySelectorAll(".shead h2,.shead .ttl,.shtop h2,label.f>span,option").forEach(e => { const t = e.firstChild && e.firstChild.nodeType === 3 ? e.firstChild : null; if (!t) return; const w = W.find(x => x[0] === t.nodeValue.trim()); if (w) t.nodeValue = t.nodeValue.replace(w[0], w[1]); });
}
// A part that opens and closes in place, and stays the way you left it while you're on the gig.
const fk_fold = (key, sum, body, cls = "card fk-top") => `<details class="fk-fold ${cls}" data-k="${key}" ontoggle="fk_tog(this)"${(ui.fkOpen || {})[key] ? " open" : ""}><summary class="row">${sum}<span class="fk-chev">${ICON.chev}</span></summary><div class="fk-in2">${body}</div></details>`;
function fk_tog(e) { (ui.fkOpen = ui.fkOpen || {})[e.dataset.k] = e.open; tourTick(); }
function fk_gig(id) {
  const g = gig(id); if (!g) return rb_V.gig(id);
  const seq = gigSeq(), i = seq.findIndex(y => y.id === id), pay = rb_on("pay"), inv = rb_on("invoices"), pays = g.payments || [], bal = rb_bal(g), th = takeHome(g), lu = rb_on("bands") && lineup(g), sent = !!(g.invoice && g.invoice.sentAt), live = g.status !== "cancelled", past = ra_played(g), c = client(g.clientId), iv = g.invoice || {};
  let h = backBtn(nav.stack.length > 1 ? "Back" : "Gigs") + gigStrip(id);
  if (g.later) h += `<div class="banner" style="margin-top:8px;display:flex;gap:10px;align-items:center"><div class="grow">Set aside for later: ${g.later === "split" ? "needs its pay split" : "details to sort out"}.</div><button class="btn sm" onclick="clearLater('${id}')">Done</button></div>`;
  else if (g.needsInfo) h += `<div class="banner" style="margin-top:8px">From your calendar. <button class="back" style="padding:0;display:inline" onclick="batchFill()">Fill in the details ›</button></div>`;
  h += `<div class="hclip" data-sw="gig"><div class="hsw" id="hsw">${fk_gigHero(g)}${[-1, 1].map(d => seq[i + d] && i >= 0 ? `<div class="hsw-x ${d < 0 ? "hsw-p" : "hsw-n"}" aria-hidden="true" inert>${fk_gigHero(seq[i + d])}</div>` : "").join("")}</div></div>`;
  // Money, once: what came in, what's still out, the split, tips, what it cost. An upcoming gig in Drummer Mode has nothing to say yet.
  if (pay && (past || !rb_simple() || pays.length || tipsOf(g))) {
    const po = g.payouts || [], splits = rb_on("splits"), tips = rb_on("tips") || tipsOf(g) || g.pool, R = [];
    pays.forEach((p, n) => R.push(`<button class="row" onclick="payForm('${id}',${n})"><span style="color:var(--green)">${ICON.check}</span><div class="grow"><div class="t1"><span class="num">${money(p.amount)}</span> came in${p.note ? ` <span class="t2">${esc(p.note)}</span>` : ""}</div><div class="t2">${esc(p.method)} · ${fdate(p.date)}</div></div>${ICON.chev}</button>`));
    if (live && bal && !(ra_step(g) === "paid" && !inv && !pays.length)) R.push(`<div class="row"><div class="grow"><div class="t1">Still to get</div>${inv ? `<div class="t2">${dueText(g)}</div>` : ""}</div><b class="num">${money(bal)}</b></div>`);
    else if (live && +g.pay && pays.length) R.push(`<div class="row"><div class="grow t1" style="color:var(--green);font-weight:700">${ICON.check} Paid in full</div></div>`);
    if (inv && live && +g.pay) R.push(`<div class="row"><div class="grow"><div class="t1">Invoice</div><div class="t2">${!sent ? g.status === "paid" ? "Paid without one" : c && c.autoInvoice ? "Auto invoice: marked Invoiced after the gig" : "Not sent" : iv.auto ? "Auto invoice · awaiting payment" : iv.manual ? "Invoiced outside the app" : `#${iv.number || g.no} sent ${fshort(iv.sentAt)} · due ${fshort(dueDate(g))}`}</div></div>${bal ? `<button class="btn2 sm" onclick="quickInvoice('${id}')">${sent ? "Resend" : "Send"}</button>` : ""}</div>`);
    let card = R.join("");
    if (splits && po.length) card += fk_fold("split:" + id, `<div class="grow"><div class="t1">The band gets</div><div class="t2">${po.map(p => esc(String(p.name).split(" ")[0])).join(", ")}</div></div><b class="num fk-out">−${money(payoutTotal(g))}</b>`, po.map(p => `<div class="row" style="min-height:48px">${ring(p.name)}<div class="grow"><div class="t1">${esc(p.name)}</div>${p.pct ? `<div class="t2">${p.pct}%</div>` : ""}</div><span class="num" style="color:var(--mute);font-weight:600">−${money(payoutAmt(g, p))}</span></div>`).join("") + `<button class="row more" onclick="payoutForm('${id}')">Edit split</button>`, "fk-row");
    else if (splits && rb_on("bands") && band(g.act) && +g.pay) card += `<button class="row" onclick="payoutForm('${id}')"><div class="grow t1">Paying the band</div><span class="num t2">+ Add</span></button>`;
    if (g.pool) card += `<button class="row" onclick="tipsForm('${id}')"><div class="grow"><div class="t1">Band tip jar</div><div class="t2">${money(g.pool)} pool · ${jarN(g)} ways</div></div><span class="num" style="font-weight:600;color:var(--green)">+${money(jarShare(g))}</span></button>`;
    if (tips) card += `<button class="row" onclick="tipsForm('${id}')"><div class="grow"><div class="t1">Tips</div>${g.tips == null && tipEst(g) ? `<div class="t2">An estimate. Tap to put in the real number</div>` : ""}</div><span class="num" style="font-weight:600;color:${tipsOf(g) && g.tips != null ? "var(--green)" : "var(--mute)"}">${tipsOf(g) ? "+" + money(tipsOf(g)) + (g.tips == null ? " est." : "") : "+ Add"}</span></button>`;
    if (tipsOf(g) || g.pool) card += `<div class="row"><div class="grow"><div class="t1" style="font-weight:800">Your take-home</div>${payoutTotal(g) && +g.pay ? `<div class="t2">${Math.round((th - tipsOf(g) - jarShare(g)) / g.pay * 100)}% of the gig${tipsOf(g) || g.pool ? " + tips" : ""}</div>` : ""}</div>${pill(th, gigTier(th))}</div>`;
    if (rb_on("expenses") && live) { const cost = gigCost(g), tr = tripOf(g); card += `<button class="row" id="g_exp" onclick="openMoney('gigexp','${id}')"><div class="grow"><div class="t1">Expenses</div>${tr.drove && tr.miles ? `<div class="t2">${tr.miles} miles there and back</div>` : ""}</div><span class="num" style="font-weight:600;color:var(--mute)">${cost ? "−" + money(cost) : "+ Add"}</span>${ICON.chev}</button>`; }
    if (card) h += rb_head("Money", "", "money", inv ? "invoices,pay" : "pay", "") + `<div class="card">${card}</div>`;
    // The card on top asks "Got paid?" once it's played. Before that, the same things are here, quietly.
    if (live && bal > 0 && ra_step(g) !== "paid") h += `<div class="btns" style="margin-top:12px"><button class="btn2" onclick="rb_paid('${id}')">${ICON.check} Got paid</button><button class="btn2" onclick="fk_partPay('${id}')">Part of it</button></div>`;
    if (inv && live && bal > 0) h += `<button class="lnk rb-mid" id="g_ext" onclick="payExtend('${id}',30)">+30 days to pay</button>${extraDays(g) ? `<p class="hint" style="margin:4px 6px 0;text-align:center">${extraDays(g)} extra days given on this gig. <button class="lnk" style="padding:0" onclick="payExtend('${id}',0)">Take them back</button></p>` : ""}`;
  }
  if (lu) h += fk_fold("who:" + id, `<div class="grow"><div class="t1">Who's playing</div><div class="t2">${esc(lu.name)}: ${esc(fk_names(lu))}</div></div>`, lu.members.map(mid => { const m = mus(mid); return m ? `<button class="row" onclick="openPeople('musician','${m.id}')">${ring(m.name, m.me ? "ink" : null)}<div class="grow"><div class="t1">${esc(m.name)}${m.me ? " (you)" : ""}</div><div class="t2">${instList(m.inst)}</div></div>${ICON.chev}</button>` : ""; }).join(""));
  const to = addressOf(g), dv = to && D.settings.home ? driveFor(to, true) : null, gm = rb_on("stats") && +g.pay && live ? gigMinutes(g, dv && dv.min != null ? dv.min : null) : null;
  if (gm) {
    const parts = [`playing ${fmtMin(gm.play)}`, `${gm.ownBefore ? (g.loadIn ? "load-in" : "call") : "usual load-in"} ${fmtMin(gm.before)}`, `pack-out ${fmtMin(gm.after)}`, gm.drive ? `driving ${fmtMin(gm.drive)} there and back` : dv && dv.busy ? "drive time on its way" : !D.settings.home ? "no drive time yet" : "no drive time (no address for the venue)"];
    h += fk_fold("stats:" + id, `<div class="grow"><div class="t1">Fun stats</div><div class="t2"><span class="num">${money(Math.round(th / (gm.total / 60)))}</span> an hour, door to door</div></div>`, `<div class="fk-pad"><div style="display:flex;gap:8px">${statBtn("ghr", "Per hour", money(Math.round(th / (gm.total / 60))), "", 1)}${statBtn("ghrs", "Hours, door to door", fmtMin(gm.total), "font-size:18px", 1)}</div>${statHelp(["ghr", "ghrs"])}<p class="hint" style="margin:8px 4px 0">${esc(parts.join(" · "))}${D.settings.home ? "" : ` <button class="lnk" style="padding:0" onclick="goSpot('profile','#s_home')">Add your home address ›</button>`}</p></div>`);
  }
  return h + `<div class="fk-end">${rb_on("links") && !linkOf(g) ? `<button class="lnk" onclick="linkPick('${id}')">Link with other gigs</button>` : ""}<button class="btn2 danger" onclick="delGig('${id}')">Delete gig</button></div>`;
}
