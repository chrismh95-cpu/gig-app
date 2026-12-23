// Add a gig: the text you just got, in the order it says it. A name and a day are enough; the rest can wait.
function rb_gigForm(id, clientId) {
  if (id) return rb_was.gigForm(id, clientId);
  const c = clientId && client(clientId), t = today(), dow = pd(t).getDay(), sat = addD(t, (6 - dow + 7) % 7 || 7), days = [[t, "Today"], [addD(t, 1), "Tomorrow"], ...(diff(sat, t) > 1 ? [[sat, "Saturday"]] : [])];
  openSheet(shead("New gig") +
    rfield("What's the gig?", input("rb_title", "", 'placeholder="Patio set, wedding, bar name" enterkeyhint="next"'), "Call it anything") +
    `<div class="f2 rb-when">${rfield("Day", input("rb_date", "", 'type="date"'), "Which day?")}${field("Starts", input("rb_start", "", 'type="time"'))}</div>
    <div class="rb-pick" id="rb_days">${days.map(([d, l]) => `<button type="button" class="chip" data-v="${d}" onclick="rb_day(this)">${l}</button>`).join("")}</div>` +
    field("Where", input("rb_where", "", 'data-name autocapitalize="words" autocomplete="off" placeholder="The place, or an address"')) + `<div class="rb-pick" id="rb_wheres"></div>` +
    (rb_on("pay") ? field("Pay", moneyIn("rb_pay", "", 'placeholder="Add it later"')) : "") +
    (rb_on("clients") ? field("Who's booking you", input("rb_who", c ? c.name : "", 'data-name autocapitalize="words" autocomplete="off" placeholder="A person, a bar, an agency"')) + `<div class="rb-pick" id="rb_whos"></div>` : "") +
    (rb_on("bands") && D.bands.length ? field("Who's playing", select("rb_act", actOpts().filter(([v]) => v !== "__new"), "solo")) : "") +
    `<label class="f"><span>Is it a yes?</span></label><div class="seg" id="rb_st"><button type="button" class="on" data-k="booked" onclick="rb_seg(this)">Booked</button><button type="button" data-k="inquiry" onclick="rb_seg(this)">Still talking</button></div>` +
    `<details class="rb-more"><summary>Load-in, end time, notes</summary><div class="f2">${field("Load-in", input("rb_load", "", 'type="time"'))}${field("Ends", input("rb_end", "", 'type="time"'))}</div>${field("Notes", `<textarea id="rb_notes" rows="2"></textarea>`)}<button type="button" class="lnk" onclick="rb_long()">It repeats, or has more to it: use the long form ›</button></details>` +
    `<button class="btn sbtn" onclick="rb_addGig()">Add gig</button>`);
}
function rb_seg(b) { [...b.parentNode.children].forEach(x => x.classList.toggle("on", x === b)); }
function rb_day(b) { $("#rb_date").value = b.dataset.v; rb_days(); reqSweep(); }
function rb_days() { document.querySelectorAll("#rb_days .chip").forEach(x => x.classList.toggle("on", x.dataset.v === $("#rb_date").value)); }
// The ones you already have, as you type. A tap fills the box; a new name just gets added.
function rb_suggest(inId, boxId, list) {
  const q = plain($("#" + inId).value), box = $("#" + boxId); if (!box) return;
  const l = q.length < 2 ? [] : list.filter(x => plain(x.name).includes(q) && plain(x.name) !== q).slice(0, 3);
  box.innerHTML = l.map(x => `<button type="button" class="chip" data-in="${inId}" onclick="rb_take(this)">${esc(x.name)}</button>`).join("");
}
function rb_take(b) { const e = $("#" + b.dataset.in); e.value = b.textContent; b.parentNode.innerHTML = ""; }
addEventListener("input", e => { const i = e.target.id; if (i === "rb_where") rb_suggest(i, "rb_wheres", D.venues); else if (i === "rb_who") rb_suggest(i, "rb_whos", D.clients); else if (i === "rb_date") rb_days(); });
// Everything today's form can do, with what you've typed so far carried over.
function rb_long() {
  const v = k => $("#rb_" + k) ? val("rb_" + k) : "", o = { title: v("title"), date: v("date"), start: v("start"), end: v("end"), loadIn: v("load"), pay: v("pay"), notes: v("notes") }, c = v("who") && D.clients.find(x => plain(x.name) === plain(v("who"))), a = v("act");
  rb_was.gigForm(null, c ? c.id : undefined); Object.entries(o).forEach(([k, x]) => { const e = $("#g_" + k); if (x && e) e.value = x; }); if (a && $("#g_act")) { $("#g_act").value = a; fillLineups(); gigCut(); }
}
const rb_named = (list, n) => list.find(x => plain(x.name) === plain(n));
function rb_addGig() {
  if (!checkReq()) return;
  const v = k => $("#rb_" + k) ? val("rb_" + k) : "", where = v("where"), who = v("who"), st = $("#rb_st .on").dataset.k;
  const g = { id: uid(), title: v("title"), date: v("date"), start: v("start"), end: v("end"), loadIn: v("load"), pay: num(v("pay")), clientId: "", venueId: "", roomId: "", status: st, act: v("act") || "solo", lineupId: "", notes: v("notes"), payments: [], invoice: null, payouts: [] };
  if (where) { let p = rb_named(D.venues, where) || D.venues.find(x => x.address && plain(x.address) === plain(where)); if (!p) { p = newVenue({ name: where, address: /^\d+\s+\S+/.test(where) ? where : "" }); D.venues.push(p); } g.venueId = p.id; }
  if (who) { let c = rb_named(D.clients, who); if (!c) { c = { id: "c_" + uid(), name: who, kind: "", city: "", contacts: [], notes: "" }; D.clients.push(c); } g.clientId = c.id; }
  const b = band(g.act); if (b && b.lineups[0]) g.lineupId = b.lineups[0].id;
  if (v("pay") !== "" && !g.pay) skipNeed([g], "pay");
  D.gigs.push(g); g.payouts = rulePayouts(g) || []; closeSheet(); save(); openGig(g.id); toast("Gig added");
}
