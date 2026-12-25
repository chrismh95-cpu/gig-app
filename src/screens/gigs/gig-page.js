// A gig's page: the hero card, stepping to the previous / next gig, getting paid, tips, status, deleting.
// The gig's hero card: everything about it, each piece one tap from being edited.
// The five statuses, in the order a gig moves through them. One is always picked; a new gig starts on Booked.
const STATUSES = [["inquiry", "Inquiry", "gray"], ["booked", "Booked", "green"], ["invoiced", "Invoiced", "blue"], ["paid", "Paid", "ink"], ["cancelled", "Cancelled", "red"]];
// Invoiced waits in yellow from the day of the gig until it's invoiced (never for auto-invoice clients, who need no invoice).
const invDue = g => { const c = client(g.clientId); return g.status === "booked" && g.date <= today() && !(c && c.autoInvoice) && (+g.pay || 0) > 0; };
// The status row at the top of a gig's card: tap one to set it.
function statusBar(g) {
  return `<div class="stbar" role="radiogroup" aria-label="Status">${STATUSES.map(([k, l, col]) => `<button role="radio" aria-checked="${g.status === k}" class="${g.status === k ? "on s-" + col : k === "invoiced" && invDue(g) ? "due" : ""}" onclick="setStatus('${g.id}','${k}')">${k === "paid" && g.status === k ? ICON.check : ""}${l}</button>`).join("")}</div>`;
}
// The line above the row: only what the row can't say (late and by how much, awaiting payment, not paid yet).
function stNote(g) { const st = status(g), plain = (STATUSES.find(x => x[0] === g.status) || [])[1]; return st.w === plain ? "" : stHTML(st); }
function gigHero(g) {
  const c = client(g.clientId), lu = lineup(g), th = takeHome(g);
  const inv0 = g.invoice || {}, v = venue(g.venueId), b0 = band(g.act);
  const drow = (label, valueHTML, onclick, extra = "") => `<div class="drow" data-r="${label.split(" ")[0].toLowerCase()}"><button class="dl" onclick="${onclick}"><span class="k">${label}</span><span class="v">${valueHTML}</span></button>${extra}</div>`;
  const lnk = linkOf(g), nl = lnk ? linked(lnk.id).length : 0;
  // Rows that go to another page keep their small ›; a quiet pencil at the end changes them. Every other row: tap it to edit.
  const chg = (fn, what) => `<button class="dchg ped" onclick="${fn}" aria-label="Change the ${what}${lnk ? " (this gig is linked)" : ""}">${PENCIL}</button>`;
  const lki = (...ks) => ks.some(k => fieldLock(g, k)) ? ` <span class="lk" style="margin:0 0 0 4px" title="Changed on this gig only">${ICON.lock}</span>` : "";
  return `<div class="metal-card ghero"><div>
   <div style="display:flex;justify-content:space-between;align-items:center;gap:10px;min-height:22px"><span>${stNote(g)}</span><span style="display:flex;gap:6px;align-items:center">${inv0.number && inv0.sentAt && inv0.number !== g.no ? `<span class="t2">Invoice #${inv0.number}</span>` : ""}${lockI(g)}<span class="gno big" title="Gig number (also its invoice number)">Gig #${g.no || "–"}</span></span></div>
   ${statusBar(g)}
   <button style="display:flex;align-items:center;gap:10px;text-align:left;width:100%" onclick="gigEdit('${g.id}','title')" aria-label="Rename ${esc(g.title)}"><h1 style="font-size:28px;margin:4px 0 8px;min-width:0">${esc(g.title)}${lki("title")}</h1><span class="tpen" aria-hidden="true">${PENCIL}</span></button>
   ${linkRow(g)}
   ${drow("When", `${fdate(g.date)}, ${pd(g.date).getFullYear()}${lki("start", "end", "loadIn", "call")}<br><span class="t2">${ftime(g.start)}${g.end ? "–" + ftime(g.end) : ""}${g.loadIn ? " · load-in " + ftime(g.loadIn) : ""}${g.call ? " · call " + ftime(g.call) : ""}</span>`, `gigEdit('${g.id}','when')`)}
   ${drow("Client", c ? `<b>${cname(c)}</b>&nbsp;›${lki("clientId")}` : `<span class="add">+ Add a client</span>`, c ? `openPeople('client','${c.id}')` : `gigEdit('${g.id}','client')`, c ? chg(`gigEdit('${g.id}','client')`, "client") : "")}
   ${drow("Venue", v ? `<b>${esc(venueLabel(g))}</b>&nbsp;›${lki("venueId", "roomId")}${addressOf(g) ? `<br><span class="t2">${esc(addressOf(g))}</span>` : ""}` : `<span class="add">+ Add a venue</span>`, v ? `openPeople('venue','${v.id}')` : `gigEdit('${g.id}','venue')`, v ? chg(`gigEdit('${g.id}','venue')`, "venue") : "")}
   ${drow("Playing", b0 ? `<b>${esc(b0.name)}</b>&nbsp;›${lki("act", "lineupId")}${lu ? `<br><span class="t2">${esc(lu.name)}</span>` : ""}` : esc(actName(g)) + lki("act"), b0 ? `openPeople('band','${b0.id}')` : `gigEdit('${g.id}','who')`, b0 ? chg(`gigEdit('${g.id}','who')`, "band") : "")}
   ${drow("Pay", `${b0 || payoutTotal(g) ? `<b class="num">${money(th)}</b> yours · <b class="num">${money(g.pay)}</b> ${b0 ? "band pay" : "gig pay"}` : `<b class="num">${money(g.pay)}</b>`}${lki("pay")}<br><span class="t2">due ${termsTxt(termsOf(g))}</span>${termsLock(g) ? ` <span class="lk" style="margin:0 0 0 4px" title="Its own payment terms">${ICON.lock}</span>` : ""}`, `gigEdit('${g.id}','pay')`)}
   ${g.seriesId ? drow("Repeats", `↻ ${esc(g.repeat || "Repeats")} · ${D.gigs.filter(x => x.seriesId === g.seriesId).length} gigs`, `toast('Delete one or the rest from Delete below')`) : ""}
   ${lnk ? drow("Linked notes", lnk.notes ? esc(lnk.notes) : `<span class="add">+ Notes for all ${nl} linked gigs</span>`, `linkNotes('${lnk.id}')`) : ""}
   ${drow(lnk ? "This gig's notes" : "Notes", g.notes ? esc(g.notes) : `<span class="add">+ Add notes${lnk ? " for this gig only" : ""}</span>`, `gigEdit('${g.id}','notes')`)}
   ${addressOf(g) || venueLabel(g) ? `<div class="btns" style="margin-top:12px"><a class="btn2" href="https://maps.apple.com/?daddr=${encodeURIComponent(addressOf(g) || venueLabel(g))}&dirflg=d" target="_blank" rel="noopener">${ICON.pin} Directions</a></div>` : ""}
  </div></div>`;
}
// The gigs a gig page steps through: the Gigs list's filters, in date order.
function gigSeq() {
  const k = g => g.date + (g.start || "");
  return VG().filter(g => gigMatch(g)).sort((a, b) => k(a).localeCompare(k(b)));
}
// Step to an earlier / later gig. dx = where the dragged card was (0 for a tap): the new card slides in from there.
function gigStep(d, dx = 0) {
  const top = nav.stack[nav.stack.length - 1]; if (!top || top.view !== "gig") return;
  const seq = gigSeq(), i = seq.findIndex(g => g.id === top.id), to = seq[i + d]; if (i < 0 || !to) return toast(d > 0 ? "No later gig" : "No earlier gig");
  const W = ($("#hsw") ? $("#hsw").offsetWidth : innerWidth - 32) + 28, sw = $("#gwheel") ? $("#gwheel").offsetWidth / 3 : 0;
  top.id = to.id; ui.focus = to.id; $("#app").style.removeProperty("--swf"); render();
  slideIn($("#hsw"), d * W + dx); slideIn($("#gwheel .w-track"), d * sw + dx * (sw / W));
}
const sdate = g => g ? `${MON[pd(g.date).getMonth()]} ${pd(g.date).getDate()}` : "";
// The gig page's wheel: Previous · this gig's date (in its month's color) · Next.
function gigStrip(id) {
  const seq = gigSeq(), i = seq.findIndex(g => g.id === id); if (i < 0) return "";
  return wheel("gwheel", "gig", [-2, -1, 0, 1, 2].map(p => { const g = seq[i + p]; if (!g) return null; const d = pd(g.date);
    return { p, top: p === -1 ? "Previous" : p === 1 ? "Next" : `${DOW[d.getDay()]} · ${d.getFullYear()}`, main: sdate(g), color: p ? "" : MTXT[d.getMonth()], on: `gigStep(${p})` }; }).filter(Boolean));
}
VIEWS.gig = id => {
  const g = gig(id); if (!g) return backBtn("Back") + empty("This gig was deleted.");
  const c = client(g.clientId), ct = tierOf(g.clientId), lu = lineup(g), paid = paidTotal(g), bal = Math.max(0, g.pay - paid);
  let h = backBtn(nav.stack.length > 1 ? "Back" : "Gigs") + gigStrip(id);
  const th = takeHome(g);
  // The gig page is the one source of truth: every detail shows here, and a tap edits just that piece.
  // Client and venue open their own pages in People (with a way back here).
  h += `<div class="hclip" data-sw="gig"><div class="hsw" id="hsw">${gigHero(g)}${[-1, 1].map(d => { const x = gigSeq()[gigSeq().findIndex(y => y.id === g.id) + d]; return x ? `<div class="hsw-x ${d < 0 ? "hsw-p" : "hsw-n"}" aria-hidden="true" inert>${gigHero(x)}</div>` : ""; }).join("")}</div></div>`;
  h += sec("Getting paid", "", "", "g_paid");
  // Whether it's invoiced is set in the status row on the card. Auto-invoice clients get there on their own ("awaiting payment").
  const sent = !!(g.invoice && g.invoice.sentAt), inv = g.invoice || {};
  const invNote = !sent ? (g.status === "paid" ? "Paid without an invoice" : c && c.autoInvoice ? "Auto invoice: marked Invoiced after the gig" : "Not yet") : inv.auto ? "Auto invoice (they pay without one) · awaiting payment" : inv.manual ? "Invoiced outside the app · awaiting payment" : `#${inv.number} sent ${fshort(inv.sentAt)} · due ${fshort(dueDate(g))}`;
  h += `<div class="card">
   ${g.status !== "cancelled" ? `<div class="row"><div class="grow"><div class="t1">Invoice</div><div class="t2">${invNote}</div></div>${sent ? `<span class="st"><span class="dot d-blue"></span>Invoiced</span>` : ""}</div>` : ""}
   ${(g.payments || []).map((p, i) => `<button class="row" onclick="payForm('${g.id}',${i})"><span style="color:var(--green)">${ICON.check}</span><div class="grow"><div class="t1">${money(p.amount)}${p.note ? ` <span class="t2">${esc(p.note)}</span>` : ""}</div><div class="t2">${esc(p.method)} · ${fdate(p.date)} · tap to edit</div></div>${ICON.chev}</button>`).join("")}
   ${g.status !== "cancelled" ? bal ? `<div class="row"><div class="grow"><div class="t1">Still to get</div><div class="t2">${dueText(g)}</div></div><b class="num">${money(bal)}</b></div>` : g.pay ? `<div class="row"><div class="grow t1" style="color:var(--green);font-weight:700">${ICON.check} Paid in full</div></div>` : "" : ""}
  </div>`;
  if (g.status !== "cancelled" && bal > 0) {
    // 2 × 2: invoice (or remind, once invoiced), record a payment, mark it paid, and the other of invoice/remind.
    h += `<div class="btns" style="margin-top:12px">${sent ? `<button class="btn" onclick="textReminder('${g.id}')">${ICON.msg} Payment reminder</button>` : `<button class="btn" id="g_inv" onclick="quickInvoice('${g.id}')">Quick invoice</button>`}<button class="btn2" id="g_rec" onclick="payForm('${g.id}')">Record payment</button></div>
     <div class="btns" style="margin-top:10px">${sent ? `<button class="btn2" id="g_inv" onclick="quickInvoice('${g.id}')">Resend invoice</button>` : `<button class="btn2" onclick="textReminder('${g.id}')">${ICON.msg} Text a reminder</button>`}<button class="btn2" id="g_mark" onclick="markPaid('${g.id}')">${ICON.check} Mark as paid</button></div>
     <button class="btn2" id="g_ext" style="width:100%;margin-top:10px" onclick="payExtend('${g.id}',30)">+30 days to pay</button>${extraDays(g) ? `<p class="hint" style="margin:8px 6px 0;text-align:center">${extraDays(g)} extra days given on this gig. <button class="lnk" style="padding:0" onclick="payExtend('${g.id}',0)">Take them back</button></p>` : ""}`;
  }
  h += sec("Pay", `<button class="back" id="g_split" style="padding:0" onclick="payoutForm('${g.id}')">${(g.payouts || []).length ? "Edit split" : "+ Pay others"}</button>`);
  h += `<div class="card"><div class="row"><div class="grow"><div class="t1">Gig pays</div><div class="t2">What the client pays</div></div><b class="num" style="font-size:17px">${money(g.pay)}</b></div>
   ${(g.payouts || []).map(p => `<div class="row" style="min-height:48px">${ring(p.name)}<div class="grow"><div class="t1">${esc(p.name)}</div>${p.pct ? `<div class="t2">${p.pct}%</div>` : ""}</div><span class="num" style="color:var(--mute);font-weight:600">−${money(payoutAmt(g, p))}</span></div>`).join("")}
   ${g.pool ? `<button class="row" onclick="tipsForm('${g.id}')"><div class="grow"><div class="t1">Band tip jar</div><div class="t2">${money(g.pool)} pool · ${jarN(g)} ways · ${money(jarShare(g))} each</div></div><span class="num" style="font-weight:600;color:var(--green)">+${money(jarShare(g))}</span></button>` : ""}
   <button class="row" id="g_tips" onclick="tipsForm('${g.id}')"><div class="grow"><div class="t1">Tips</div><div class="t2">${g.tips == null && tipEst(g) ? "An estimate from your usual tips. Tap to put in the real number" : tipsOf(g) ? "Your own tips, added to your take-home" : g.pool ? "Your own tips, on top of the jar" : "Tap to add tips: yours, or the band's jar"}</div></div><span class="num" style="font-weight:600;color:${g.tips == null && tipEst(g) ? "var(--mute)" : tipsOf(g) ? "var(--green)" : "var(--mute)"}">${tipsOf(g) ? "+" + money(tipsOf(g)) + (g.tips == null ? " est." : "") : "+ Add"}</span></button>
   <div class="row"><div class="grow"><div class="t1" style="font-weight:800">Your take-home</div>${payoutTotal(g) ? `<div class="t2">${Math.round((th - tipsOf(g) - jarShare(g)) / (g.pay || 1) * 100)}% of the gig${tipsOf(g) || g.pool ? " + tips" : ""}</div>` : tipsOf(g) || g.pool ? `<div class="t2">Gig pay + tips</div>` : ""}</div>${pill(th, gigTier(th))}</div></div>`;
  // What the gig cost you lives in Money, one tap away.
  if (g.status !== "cancelled") { const cost = gigCost(g), tr = tripOf(g); h += `<div class="card" style="margin-top:12px"><button class="row" id="g_exp" onclick="openMoney('gigexp','${g.id}')"><div class="grow"><div class="t1">Expenses</div><div class="t2">${tr.drove && tr.miles ? `${tr.miles} miles there and back` : cost ? "Getting there, parking, food" : "Did you drive? Parking? Food?"}</div></div><span class="num" style="font-weight:600;color:var(--mute)">${cost ? "−" + money(cost) : "+ Add"}</span>${ICON.chev}</button></div>`; }
  if (lu) {
    h += sec("Who's playing", esc(lu.name), "", "g_who");
    h += `<div class="card">${capList("gw:" + g.id, lu.members.map(mid => { const m = mus(mid); return m ? `<button class="row" onclick="openPeople('musician','${m.id}')">${ring(m.name, m.me ? "ink" : null)}<div class="grow"><div class="t1">${esc(m.name)}${m.me ? " (you)" : ""}</div><div class="t2">${instList(m.inst)}</div></div>${ICON.chev}</button>` : ""; }).filter(Boolean))}</div>`;
  }
  if (g.later) h = h.replace('<div class="hclip"', `<div class="banner" style="margin-top:8px;display:flex;gap:10px;align-items:center"><div class="grow">Set aside for later: ${g.later === "split" ? "needs its pay split" : "details to sort out"}.</div><button class="btn sm" onclick="clearLater('${g.id}')">Done</button></div><div class="hclip"`);
  else if (g.needsInfo) h = h.replace('<div class="hclip"', `<div class="banner" style="margin-top:8px">Imported from your calendar. <button class="back" style="padding:0;display:inline" onclick="batchFill()">Fill in the details</button></div><div class="hclip"`);
  // Down at the bottom, tucked away: what this gig pays per hour once you count everything around it.
  const to = addressOf(g), dv = to && D.settings.home ? driveFor(to, true) : null, gm = gigMinutes(g, dv && dv.min != null ? dv.min : null);
  if (gm && g.status !== "cancelled") {
    const parts = [`playing ${fmtMin(gm.play)}`, `${gm.ownBefore ? (g.loadIn ? "load-in" : "call") : "usual load-in"} ${fmtMin(gm.before)}`, `pack-out ${fmtMin(gm.after)}`, gm.drive ? `driving ${fmtMin(gm.drive)} there and back` : dv && dv.busy ? "drive time on its way (shows next time you open this)" : !D.settings.home ? "no drive time yet" : "no drive time (no address for the venue)"];
    h += sec("Fun stats", "", "", "g_fun") + `<div style="display:flex;gap:8px">${statBtn("ghr", "Per hour", money(Math.round(takeHome(g) / (gm.total / 60))), "", 1)}${statBtn("ghrs", "Hours, door to door", fmtMin(gm.total), "font-size:18px", 1)}</div>${statHelp(["ghr", "ghrs"])}<p class="hint" style="margin:8px 4px 0">${esc(parts.join(" · "))}${D.settings.home ? "" : ` <button class="lnk" style="padding:0" onclick="goSpot('profile','#s_home')">Add your home address ›</button>`}</p>`;
  }
  h += `<div class="btns" style="margin-top:20px"><button class="btn2 danger" onclick="delGig('${g.id}')">Delete gig</button></div>`;
  return h;
};
function unInvoice(id) { const g = gig(id); if (g.invoice) { delete g.invoice.sentAt; delete g.invoice.auto; delete g.invoice.manual; } if (g.status === "invoiced") g.status = "booked"; save(); }
function tipsForm(id) {
  const g = gig(id), n = jarN(g);
  pushSheet(shead("Tips") + `<p class="hint" style="margin:0 4px">${esc(g.title)} · ${fdate(g.date)}. Tips are added to your take-home.</p>` +
    field(g.tips == null && tipEst(g) ? "Your own tips (an estimate: save to verify it)" : "Your own tips", moneyIn("tp_amt", g.tips != null ? String(g.tips) : tipEst(g) || "", 'placeholder="0"')) +
    `<div class="f"><span>Band tip jar (optional)</span><div class="f2" style="align-items:flex-end">${moneyIn("tp_pool", g.pool || "", 'placeholder="Whole jar" oninput="jarPrev()"')}<div style="flex:0 0 42%">${select("tp_n", Array.from({ length: 12 }, (_, i) => [i + 1, (i + 1) + (i ? " ways" : " (just you)")]), n, 'onchange="jarPrev()" aria-label="Split how many ways"')}</div></div></div>
    <p class="hint" id="tp_prev" style="margin:8px 4px 0"></p>` +
    `<button class="btn sbtn" onclick="tipsSave('${id}')">Save tips</button>`);
  jarPrev();
}
function jarPrev() { const p = num(val("tp_pool")), n = +val("tp_n") || 1, e = $("#tp_prev"); if (e) e.innerHTML = p ? `Split evenly: <b>${money(Math.round(p / n * 100) / 100)} each</b> to ${n} player${n === 1 ? "" : "s"}. Your share goes into your take-home.` : "Leading the band? Put the whole jar here and it splits evenly."; }
function tipsSave(id) {
  const g = gig(id), tv = val("tp_amt"); g.pool = num(val("tp_pool")); g.poolN = +val("tp_n") || 1;
  if (tv === "") delete g.tips; else g.tips = num(tv);   // a number you saved is verified, even $0
  if (!g.pool) { delete g.pool; delete g.poolN; }
  closeSheet(); save(); toast("Tips saved");
}
// "10 of 45 days left to pay", "3 days late", or the terms that will apply once it's invoiced.
function dueText(g) {
  const sent = g.invoice && g.invoice.sentAt, terms = payDays(g);
  if (!sent) return terms ? `Due ${terms} days after you invoice` : "Due when you invoice";
  const left = diff(dueDate(g), today());
  if (left < 0) return `<span style="color:var(--red);font-weight:600">${-left} day${left === -1 ? "" : "s"} late</span> · ${terms ? terms + "-day terms" : "due on receipt"}`;
  return terms ? `<b style="color:var(--ink)">${left} of ${terms} days</b> left to pay` : "Due on receipt";
}
// More time to pay, on this gig only: your usual, the client's terms and any linked gigs stay as they are.
function payExtend(id, n) { const g = gig(id); if (n) g.extra = extraDays(g) + n; else delete g.extra; save(); toast(g.invoice && g.invoice.sentAt ? `Now due ${fshort(dueDate(g))}` : n ? `Due ${payDays(g)} days after you invoice` : "Extra days taken back"); }
function markPaid(id) {
  const g = gig(id), bal = Math.max(0, (+g.pay || 0) - paidTotal(g)); if (!bal) return;
  g.payments = g.payments || []; g.payments.push({ amount: bal, method: "Other", date: today(), note: "Marked paid" }); g.status = "paid";
  save(); toast("Paid in full ✓ (" + money(bal) + ")");
}
// Invoiced some other way (their system, a paper invoice, an email from your laptop): mark it so it stops asking.
function alreadyInvoiced(id) { const g = gig(id); g.invoice = { ...(g.invoice || {}), sentAt: g.date < today() ? g.date : today(), terms: termsOf(g), manual: true }; g.status = "invoiced"; save(); toast("Marked invoiced. Waiting on payment."); }
// Tapping a status on the gig's card. Paid records the balance; Invoiced marks it invoiced; going back takes those off again.
async function setStatus(id, s) {
  const g = gig(id); if (!g || g.status === s) return;
  const paid = paidTotal(g), c = client(g.clientId);
  if (s === "paid") { if ((+g.pay || 0) - paid > 0) return markPaid(id); g.status = "paid"; save(); return toast("Paid ✓"); }
  // Leaving Paid for an earlier status: the payments recorded on the gig would say otherwise, so they come off (asked first).
  if (g.status === "paid" && paid > 0 && s !== "cancelled") { if (!await ask("Not paid after all?", `This takes off the ${money(paid)} recorded as paid on this gig.`, { yes: "Take it off" })) return; g.payments = []; }
  if (s === "invoiced") { if (!(g.invoice && g.invoice.sentAt)) return alreadyInvoiced(id); g.status = s; return save(); }
  if (g.invoice && s !== "cancelled") { delete g.invoice.sentAt; delete g.invoice.auto; delete g.invoice.manual; }
  g.status = s; save();
  if (g.status !== s && c && c.autoInvoice) toast(`${c.name} is on auto invoice, so a played gig stays Invoiced`);
}
async function delGig(id) {
  const g = gig(id);
  if (!g.seriesId) { if (!await ask("Delete this gig?", "", { yes: "Delete", danger: true })) return; D.gigs = D.gigs.filter(x => x.id !== id); closeSheet(); save(); back(); return; }
  const later = D.gigs.filter(x => x.seriesId === g.seriesId && x.date > g.date).length;
  openSheet(shead("Delete gig") + `<p style="margin:0 4px 14px">This gig repeats (${esc(g.repeat || "a series")}).</p>
    <button class="btn" style="width:100%" onclick="delSeries('${id}',false)">Delete this gig only</button>
    ${later ? `<button class="btn2 danger" style="width:100%;margin-top:10px" onclick="delSeries('${id}',true)">Delete this and the ${later} after it</button>` : ""}`);
}
function delSeries(id, andLater) {
  const g = gig(id);
  D.gigs = D.gigs.filter(x => !(x.id === id || (andLater && x.seriesId === g.seriesId && x.date > g.date)));
  closeSheet(); save(); back();
}
async function delPayment(id, i) { const g = gig(id); if (!await ask("Remove this payment?", "", { yes: "Remove", danger: true })) return; closeSheet(); g.payments.splice(i, 1); if (g.status === "paid") g.status = g.invoice && g.invoice.sentAt ? "invoiced" : "booked"; save(); }
// Record a payment, or (with i) edit one already logged, "Marked paid" ones included.
function payForm(id, i) {
  const g = gig(id), bal = Math.max(0, g.pay - paidTotal(g)), p = i != null ? g.payments[i] : { amount: bal, date: today(), method: "Venmo", note: "" };
  const how = ["Cash", "Venmo", "Check", "Zelle", "Other"], cur = how.includes(p.method) ? p.method : "Other";
  openSheet(shead(i != null ? "Edit payment" : "Record payment") + `<p class="hint" style="margin:0 4px">${esc(g.title)} · ${fdate(g.date)}</p>` +
    `<div class="f2">${field("Amount", moneyIn("p_amt", p.amount))}${field("Date", input("p_date", p.date, 'type="date"'))}</div>` +
    `<label class="f"><span>How</span></label><div class="seg" id="p_how">${how.map(m => `<button class="${m === cur ? "on" : ""}" onclick="[...this.parentNode.children].forEach(b=>b.classList.remove('on'));this.classList.add('on')">${m}</button>`).join("")}</div>` +
    field("Note (optional)", input("p_note", p.note === "Marked paid" ? "" : p.note || "", 'placeholder="Deposit, balance…"')) +
    `<button class="btn sbtn" onclick="savePayment('${id}'${i != null ? "," + i : ""})">Save payment</button>` +
    (i != null ? `<button class="btn2 danger" style="width:100%;margin-top:10px" onclick="delPayment('${id}',${i})">Remove this payment</button>` : ""));
}
function savePayment(id, i) {
  const g = gig(id), amt = num(val("p_amt"));
  if (!(amt > 0)) return toast("Enter an amount");
  g.payments = g.payments || [];
  const p = { amount: amt, method: $("#p_how .on").textContent, date: val("p_date") || today(), note: val("p_note") };
  if (i != null) g.payments[i] = p; else g.payments.push(p);
  if (paidTotal(g) >= g.pay) g.status = "paid"; else if (g.status === "paid") g.status = g.invoice && g.invoice.sentAt ? "invoiced" : "booked";
  closeSheet(); save(); toast(g.status === "paid" ? "Paid in full ✓" : "Payment saved");
}
