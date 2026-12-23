// A gig's page: the same dark card as Home (when, where, what it pays, its one question), and the details under it.
// Drummer Mode stops there. Manager Mode carries on with everything today's page has.
const ra_gigHero0 = gigHero, ra_gig0 = VIEWS.gig;
function ra_gigHero(g) {
  const st = g.status === "paid" ? "Paid" : g.status === "cancelled" ? "Cancelled" : ra_left(g) && isLate(g) ? "Late" : g.status === "inquiry" ? "Not booked yet" : ra_left(g) ? "Not paid yet" : "";
  return `<div class="ra-card" style="--mc:${ra_mc(g)}">${ra_stage(g, `<div class="ra-top"><h1>${ra_day(g)}</h1>${st ? `<b class="ra-st">${st}</b>` : ""}</div>`).replaceAll(`onclick="openGig('${g.id}')"`, `onclick="gigEdit('${g.id}','when')"`).replace(/class="ra-pay" onclick="gigEdit\('([^']+)','when'\)"/, `class="ra-pay" onclick="gigEdit('$1','pay')"`)}${ra_ask(g)}</div>`;
}
function ra_gig(id) {
  const g = gig(id); if (!g) return ra_gig0(id);
  if (!ra_simple()) return ra_full(g);
  const seq = gigSeq(), i = seq.findIndex(y => y.id === id), row = (l, v, fn) => prow(l, v, fn), v = venue(g.venueId), c = client(g.clientId), add = t => `<span class="add">+ ${t}</span>`;
  let h = backBtn(nav.stack.length > 1 ? "Back" : "Gigs") + ra_swipe(g, seq, i);
  h += `<div class="card pad dcard ra-rows">${row("Name", esc(g.title), `gigEdit('${id}','title')`)}${row("When", `${fdate(g.date)}${g.start ? ", " + ftime(g.start) : ""}`, `gigEdit('${id}','when')`)}${row("Where", v ? esc(venueLabel(g)) : add("Add a place"), `gigEdit('${id}','venue')`)}${row("Client", c ? esc(c.name) : add("Who's it for"), `gigEdit('${id}','client')`)}${D.bands.length ? row("Playing", esc(actName(g)), `gigEdit('${id}','who')`) : ""}${row("Pay", g.pay ? money(g.pay) : add("Add the pay"), `gigEdit('${id}','pay')`)}${row("Status", (STATUSES.find(x => x[0] === g.status) || [])[1], `ra_status('${id}')`)}${row("Notes", g.notes ? esc(g.notes) : add("Add notes"), `gigEdit('${id}','notes')`)}</div>`;
  const pays = g.payments || [], th = takeHome(g);
  if (pays.length || g.pay && ra_played(g) && g.status !== "cancelled") h += `<div class="card ra-rows">${pays.map((p, n) => `<button class="row" onclick="payForm('${id}',${n})"><span style="color:var(--green)">${ICON.check}</span><div class="grow"><div class="t1">${money(p.amount)} paid</div><div class="t2">${esc(p.method)}, ${fdate(p.date)}</div></div>${ICON.chev}</button>`).join("")}${trackOff("tips") ? "" : `<button class="row" onclick="tipsForm('${id}')"><div class="grow t1">Tips</div><span class="num t2">${tipsOf(g) ? "+" + money(tipsOf(g)) : "+ Add"}</span></button>`}${payoutTotal(g) || tipsOf(g) ? `<div class="row"><div class="grow t1">Your take-home</div>${pill(th, gigTier(th))}</div>` : ""}</div>`;
  return h + `<div class="btns" style="margin-top:20px"><button class="btn2 danger" onclick="delGig('${id}')">Delete gig</button></div>`;
}
const ra_swipe = (g, seq, i) => `<div class="hclip" data-sw="gig"><div class="hsw" id="hsw">${ra_gigHero(g)}${[-1, 1].map(d => seq[i + d] && i >= 0 ? `<div class="hsw-x ${d < 0 ? "hsw-p" : "hsw-n"}" aria-hidden="true" inert>${ra_gigHero(seq[i + d])}</div>` : "").join("")}</div></div>`;
// Manager Mode: today's page, with the dark card on top and the old card (status, client, band, links, notes) as the details.
function ra_full(g) {
  let h = ra_gig0(g.id); const at = h.search(/<div class="sec"[^>]*>(?:<span>)?Getting paid/);
  const det = `<div class="ra-det">${ra_gigHero0(g).replace(/<div class="btns" style="margin-top:12px"><a class="btn2" href="https:\/\/maps[\s\S]*?<\/a><\/div>/, "")}</div>`;
  if (at > 0) h = h.slice(0, at) + det + h.slice(at); else h += det;
  // The card on top already asks if it's paid: under Getting paid, only what the card can't do.
  if (ra_step(g) === "paid") h = h.replace(/<div class="btns" style="margin-top:12px">(?:(?!<\/div>)[\s\S])*payForm[\s\S]*?<\/div>\s*<div class="btns"[\s\S]*?<\/div>\s*<button class="btn2" id="g_ext"[\s\S]*?<\/button>/, () => `<div class="ra-more4">${ra_b(`ra_nudge('${g.id}')`, "Nudge them")}${ra_b(`payForm('${g.id}')`, "Paid another way")}${shows("invoices") ? ra_b(`quickInvoice('${g.id}')`, g.invoice && g.invoice.sentAt ? "Resend invoice" : "Send invoice") : ""}<button type="button" class="btn2" id="g_ext" onclick="payExtend('${g.id}',30)">+30 days to pay</button></div>`);
  if (!shows("expenses")) h = h.replace(/<div class="card" style="margin-top:12px"><button class="row" id="g_exp"[\s\S]*?<\/button><\/div>/, "");
  if (!shows("invoices")) h = h.replace(/<button class="btn2?" onclick="quickInvoice\([\s\S]*?<\/button>/g, "").replace(/<div class="row"><div class="grow"><div class="t1">Invoice<\/div>[\s\S]*?<\/div><\/div>[\s\S]*?<\/div>/, "").replace(/<button role="radio"[^>]*'invoiced'\)">Invoiced<\/button>/g, "");
  if (trackOff("tips")) h = h.replace(/<button class="row" onclick="tipsForm\('[^']+'\)"><div class="grow"><div class="t1">Tips<[\s\S]*?<\/button>/, "");
  return h;
}
function ra_status(id) {
  const g = gig(id); pushSheet(shead("Status") + `<div class="card">${STATUSES.filter(x => x[0] !== "invoiced" || g.status === "invoiced").map(([k, l, col]) => `<button class="row" onclick="closeSheet();setStatus('${id}','${k}')"><span class="dot d-${col === "ink" ? "green" : col}"></span><div class="grow t1">${l}</div>${g.status === k ? ICON.check : ""}</button>`).join("")}</div>`);
}
piece("a", "gig", { label: "The big card", note: "When, where, what it pays and its one question on top. Drummer Mode stops there.", views: { gig: ra_gig }, fns: { gigHero: ra_gigHero } });
