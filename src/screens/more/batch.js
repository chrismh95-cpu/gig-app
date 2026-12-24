// The batcher: fill in imported gigs a group at a time.
// One sheet per set of gigs that look alike. First the client and venue for all of them (what matters most for past gigs,
// with who played and the pay), then who played and the money: same for all, or tick the few that were different.
let BG = null, BSKIP = new Set(), BRUN = null;
const bProgress = () => { const left = VG().filter(g => g.needsInfo).length; if (!BRUN || BRUN.total < left) BRUN = { total: left }; const done = BRUN.total - left; return `<div class="kicker" style="margin:0 4px 6px">Filling in details · ${done} of ${BRUN.total} gigs done</div>`; };
const STOPW = new Set(["the", "and", "gig", "at", "with", "for", "show", "set", "live", "music", "night", "a", "an", "of", "in", "on"]);
const tokens = g => { const own = new Set([...D.bands.map(b => b.name), D.settings.name || ""].flatMap(n => normTitle(n).split(" "))); return new Set(normTitle(g.title).split(" ").filter(w => w.length > 1 && !STOPW.has(w) && !own.has(w))); };
const jac = (a, b) => { if (!a.size && !b.size) return 1; let n = 0; a.forEach(x => b.has(x) && n++); return n / (a.size + b.size - n); };
function alike(a, b, ta, tb) {
  if ((a.bsplit || 0) !== (b.bsplit || 0)) return false;
  if (a.aiGroup && b.aiGroup) return a.aiGroup === b.aiGroup;
  if (normTitle(a.title) === normTitle(b.title) && (a.venueId || "") === (b.venueId || "")) return true;
  const j = jac(ta, tb);
  return a.venueId && a.venueId === b.venueId ? j >= 0.25 : j >= 0.6;
}
const lvl = l => Math.min(...l.map(g => needLevel(g)));
function batchGroups() {
  const gs = VG().filter(g => g.needsInfo && !g.later && !BSKIP.has(g.id)), tk = gs.map(tokens), par = gs.map((_, i) => i);
  const root = i => par[i] === i ? i : (par[i] = root(par[i]));
  for (let i = 0; i < gs.length; i++) for (let j = i + 1; j < gs.length; j++) if (root(i) !== root(j) && alike(gs[i], gs[j], tk[i], tk[j])) par[root(i)] = root(j);
  const m = {}; gs.forEach((g, i) => (m[root(i)] = m[root(i)] || []).push(g));
  return Object.values(m).map(l => l.sort((a, b) => a.date.localeCompare(b.date))).sort((a, b) => lvl(a) - lvl(b) || b.length - a.length);   // sets missing the most important thing first (no client), then the biggest
}
function batchFill() {
  const gr = batchGroups();
  if (!gr.length) { const left = D.gigs.some(g => g.needsInfo); BSKIP = new Set(); BRUN = null; sortLeave(); return toast(left ? "Skipped ones wait in Needs you" : "All details filled in ✓"); }
  const o = topLayer(); if (o) o.was = undefined; BG = gr[0]; BG.left = gr.length; BG.off = new Set(); BG.all = false;
  batchDetails();
  const sh = $("#sheet .ov:last-child .sheet"); if (sh) sh.scrollTop = 0;   // each new set starts at the top
}
// Not a gig after all: out of the app, and remembered so the calendar doesn't offer it again.
async function bNotGig() {
  const n = BG.length; if (!await ask(n === 1 ? "Not a gig?" : "Not gigs?", n === 1 ? `“${BG[0].title}” is taken out of the app.` : `All ${n} “${BG[0].title}” are taken out of the app.`, { yes: "Take out", danger: true })) return;
  const ids = new Set(BG.map(g => g.id)); BG.forEach(g => { if (g.calKey) D.cal.seen[g.calKey] = "no"; });
  D.gigs = D.gigs.filter(g => !ids.has(g.id)); clearTimeout(TIMER); save(); toast(n === 1 ? "Removed: not a gig" : `Removed ${n}: not gigs`); batchFill();
}
// The dates in this set, right under the name: one plain line each, with Cancel for a night that didn't happen.
// Cancelled ones are crossed out until you save (Undo brings them back), then kept in the app as Cancelled: they don't
// count in your money, and the calendar doesn't offer them again.
function bDates() {
  const box = $("#b_dates"); if (!box) return; const cut = 5, l = BG.all || BG.length <= cut + 1 ? BG : BG.slice(0, cut);
  box.innerHTML = `<div class="kicker" style="margin:14px 4px 6px">The dates${BG.off.size ? ` · ${BG.off.size} cancelled` : ""}</div><div class="card dlist">${l.map((g, i) => { const off = BG.off.has(g.id); return `<div class="dli${off ? " off" : ""}"><span class="grow"><b>${fdate(g.date)}</b> <span class="t2">${g.date.slice(0, 4)}${g.start ? " · " + ftime(g.start) : ""}</span></span><button class="lnk${off ? "" : " danger"}" data-i="${i}" onclick="bOff(${i})" aria-label="${off ? "Undo cancelling" : "Cancel"} ${fshort(g.date)}">${off ? "Undo" : "Cancel"}</button></div>`; }).join("")}${l.length < BG.length ? `<button class="row more" onclick="BG.all=true;bDates()">Show all ${BG.length} dates</button>` : ""}</div>`;
  const on = BG.filter(g => !BG.off.has(g.id)), t = today(), old = addD(t, -60), set = (id, n) => { const e = $("#" + id); if (e) { e.textContent = n; const c = e.closest(".check,.hint"); if (c) c.style.display = n ? "" : "none"; } };
  set("b_nold", on.filter(g => g.date < old).length); set("b_nrec", on.filter(g => g.date >= old && g.date < t).length); set("b_nup", on.filter(g => g.date >= t).length);
  $("#b_save").textContent = on.length ? `Save ${on.length} gig${on.length === 1 ? "" : "s"}` : "Save as cancelled";
  document.querySelectorAll(".b_d").forEach(c => c.closest(".row").style.display = BG.off.has(BG[+c.dataset.i].id) ? "none" : "");   // not in the Some different list either
}
function bOff(i) { const id = BG[i].id; BG.off.has(id) ? BG.off.delete(id) : BG.off.add(id); bDates(); }
function batchDetails() {
  REOPEN = batchDetails;
  const n = BG.length, f = BG[0], t = today(), old = addD(t, -60);
  const prev = D.gigs.filter(g => !g.needsInfo && g.status !== "cancelled" && groupKey(g) === groupKey(f)).sort((a, b) => b.date.localeCompare(a.date))[0];
  const ai = (D.cal.aiGroups || {})[f.aiGroup] || {};
  // Your own list first: what the AI named, then what the title and place say (no AI needed). Only a clear, single match counts.
  const own = guessGig(f), aiClient = matchIn(ai.client, D.clients) || client(own.clientId), aiVenue = matchIn(ai.venue, D.venues) || venue(own.venueId), aiBand = matchIn(ai.band, D.bands) || band(own.act);
  const pay = mode(BG.map(g => g.pay || "")) || (prev ? prev.pay : "") || ai.pay || "";
  const clientId = prev ? prev.clientId : aiClient ? aiClient.id : ai.client ? "__new" : "";
  const venueId = f.venueId || (aiVenue ? aiVenue.id : "");
  const act = prev ? prev.act : aiBand ? aiBand.id : f.act;
  const found = prev ? [] : [...new Set([client(clientId), venue(venueId), aiBand].filter(Boolean).map(x => x.name))];
  const nOld = BG.filter(g => g.date < old).length, nRecent = BG.filter(g => g.date >= old && g.date < t).length, nUp = BG.filter(g => g.date >= t).length;
  const clients = [["", "Don't know yet"], ["__new", "+ New client…"], ...D.clients.slice().sort((a, b) => a.name.localeCompare(b.name)).map(c => [c.id, c.name]), ["__none", "No client / not applicable"]];
  const ck = (id, on, a, b) => `<label class="check" style="padding:10px 0 0"><input type="checkbox" id="${id}" ${on ? "checked" : ""}><div class="grow"><div class="t1">${a}</div>${b ? `<div class="t2">${b}</div>` : ""}</div></label>`;
  const acts = actOpts().filter(([v]) => v !== "__new");
  openSheet(shead("The details", `<button class="back" onclick="bLeave()">Later</button>`) + bProgress() +
    `<div class="card pad"><div style="display:flex;gap:10px;justify-content:space-between"><div style="display:flex;gap:6px;align-items:flex-start;min-width:0"><div class="t1" id="b_titlet" style="font-size:19px;font-weight:800;min-width:0;overflow-wrap:anywhere">${esc(f.title)}</div><button class="pencil sm" id="b_pen" onclick="bRename()" aria-label="Rename">${PENCIL}</button></div><button class="back ngbtn" onclick="bNotGig()">✕ Not a gig</button></div>
      <div id="b_ren" class="f2" style="display:none;align-items:flex-end">${field(n > 1 ? `New name, all ${n}` : "New name", input("b_title", f.title, 'data-own enterkeyhint="done" onblur="bRenamed()" onkeydown="if(event.key===\'Enter\')this.blur()"'))}<button class="btn" style="flex:0 0 auto;margin-bottom:3px" onclick="bRenamed()">Done</button></div>
      <div class="t2">${n} gig${n === 1 ? "" : "s"} · ${n > 1 ? fshort(f.date) + " – " + fshort(BG[n - 1].date) + ", " + BG[n - 1].date.slice(0, 4) : fdate(f.date)}${BG.left > 1 ? ` · ${BG.left - 1} more set${BG.left === 2 ? "" : "s"} after this` : ""}</div>
      ${prev ? `<span class="tag ap" style="margin-top:8px">Filled in from your last one (${fshort(prev.date)})</span>` : found.length ? `<span class="tag ap" style="margin-top:8px">Matched to yours: ${esc(found.join(", "))}</span>` : ai.note ? `<span class="tag primary" style="margin-top:8px">AI: ${esc(ai.note)}</span>` : ""}</div>` +
    (n > 1 ? `<div id="b_dates"></div>` : "") +
    (n > 1 ? `<div class="kicker" style="margin:14px 4px 0">First: who it's for and where · all ${n}</div>` : "") +
    field("Client", select("b_client", clients, clientId, `onchange="showNew('b_newc',this.value==='__new','b_newname')"`)) +
    `<div id="b_newc" style="display:${clientId === "__new" ? "block" : "none"}">${field("New client's name", input("b_newname", nameCase(ai.client || f.title || "")))}</div>` +
    field("Venue", select("b_venue", [["", "Don't know yet"], ["__new", "+ New venue…"], ...D.venues.slice().sort((a, b) => a.name.localeCompare(b.name)).map(v => [v.id, v.name]), ["__none", "No venue / not applicable"]], venueId, `onchange="bVenue(1)"`)) +
    `<div id="b_newv" style="display:none">${field("New venue's name", input("b_newvname", nameCase(ai.venue || f.title || "")))}</div>` +
    `<div id="b_roomw"><button class="lnk" id="b_roombtn" onclick="bRoom(true)">+ Add a room (lobby bar, patio…)</button><div id="b_roomf" style="display:none">${field("Room", input("b_room", "", 'list="b_rooms" placeholder="Lobby bar"'))}<datalist id="b_rooms"></datalist></div></div>` +
    // Who played + pay: one decision, three ways to answer it.
    (n > 1 ? `<div class="kicker" style="margin:18px 4px 8px">Then: who played and the money</div>` : "") +
    (n > 1 ? "" : `<label class="f"><span>Who played &amp; the money</span></label>`) +
    `    <div class="seg" id="b_seg">${(n > 1 ? [["same", "Same for all"], ["diff", "Some different"], ["cx", "It's complicated"]] : [["same", "Simple"], ["cx", "It's complicated"]]).map(([k, l], i) => `<button class="${i ? "" : "on"}" data-k="${k}" onclick="bMode(this)">${l}</button>`).join("")}</div>
    <div id="b_tipbox"></div>
    <div id="b_same">${field("Who played", select("b_act", actOpts(), act, 'onchange="actPick(this)||bAct()"'))}
      <label class="check" id="b_usualw" style="padding:6px 0 0"><input type="checkbox" id="b_usual" checked><div class="grow"><div class="t1" id="b_usualt"></div><div class="t2">Uncheck if someone subbed or the money went differently. Those go to your later pile.</div></div></label>
      ${field(n > 1 ? "Gig pay, each" : "Gig pay", moneyIn("b_pay", pay, 'placeholder="Don\'t know"'))}</div>
    <div id="b_diff" style="display:none"><p class="hint" style="margin:10px 4px 0">Tick the ones that were different (holiday pay, a sub, another lineup) and fill in just those. The rest get what's above.</p><div class="card" style="margin-top:8px">${BG.map((g, i) => `<div class="row" style="min-height:60px;gap:8px"><label style="display:flex;align-items:center;gap:10px;flex:0 0 96px;min-height:44px;cursor:pointer"><input type="checkbox" class="b_d" data-i="${i}" style="width:22px;height:22px;flex:none;accent-color:var(--ink)" aria-label="${fshort(g.date)} was different" onchange="document.getElementById('b_dx_${i}').style.visibility=this.checked?'visible':'hidden'"><span><span class="t1" style="font-size:15px;display:block">${fshort(g.date)}</span><span class="t2">${g.date.slice(0, 4)}</span></span></label><div id="b_dx_${i}" style="display:flex;gap:8px;flex:1;min-width:0;visibility:hidden"><div class="grow" style="min-width:0"><select id="b_a_${i}" class="in" style="min-height:44px;padding:9px 30px 9px 10px;font-size:15px;background-image:linear-gradient(45deg,transparent 50%,#8A8A93 50%),linear-gradient(135deg,#8A8A93 50%,transparent 50%);background-position:calc(100% - 16px) 52%,calc(100% - 11px) 52%;background-size:5px 5px;background-repeat:no-repeat" aria-label="Who played ${fshort(g.date)}" onchange="this.dataset.touched=1">${acts.map(([v, l]) => `<option value="${esc(v)}"${v === (g.act || act) ? " selected" : ""}>${esc(l)}</option>`).join("")}</select></div><div style="flex:0 0 104px;min-width:0;max-width:104px">${moneyIn("b_p_" + i, g.pay || "", `aria-label="Gig pay ${fshort(g.date)}" placeholder="Pay" style="width:100%;min-width:0"`).replace('class="mi"', 'class="mi sm"')}</div></div></div>`).join("")}</div></div>
    <div id="b_cx" style="display:none">
      <div class="f2">${field("Your take-home", moneyIn("b_cut", "", 'placeholder="0"'))}${field("Gig pay", moneyIn("b_cxpay", pay, 'placeholder="If you know"'))}</div>
      <p class="hint" style="margin:6px 4px 0">* ${n > 1 ? `Both are for each gig, not all ${n} together. ` : ""}Your take-home is what you kept. That's what counts for your money and taxes. Who played and who got what can be sorted out later if you ever want to; it changes nothing that matters. Gig pay helps when you're matching checks.</p></div>` +
    `<div class="f2">${field("Usually starts", input("b_start", mode(BG.map(g => g.start)), 'type="time"'))}${field("Ends", input("b_end", mode(BG.map(g => g.end)), 'type="time"'))}</div>
    <p class="hint" style="margin:4px 4px 0">* Gigs keep the times from your calendar. This fills in any without a time and goes on the template. For past gigs it hardly matters.</p>` +
    (nOld ? ck("b_old", true, `Paid: the <span id="b_nold">${nOld}</span> older than 60 days`, "") : "") +
    (nRecent ? ck("b_recent", false, `Paid: the <span id="b_nrec">${nRecent}</span> from the last 60 days`, "Leave unchecked if you're still waiting on any. You can mark them one by one later.") : "") +
    (nUp ? `<p class="hint" style="margin:10px 4px 0">Upcoming, so they stay Booked: <span id="b_nup">${nUp}</span>.</p>` : "") +
    (BG.every(g => g.linkId) ? "" : ck("b_link", n >= 2, "Link these gigs", "These and future ones can be edited in one place, and changes apply everywhere.")) +
    `<p class="hint" style="margin:12px 4px 0">* Don't know something? Leave it blank. It's not the end of the world, but your money reports will be less accurate without it.</p>
    <div class="btns sbar"><button class="btn2" onclick="BG.forEach(g=>BSKIP.add(g.id));batchFill()">Skip for now</button><button class="btn" id="b_save" data-keep="batch" onclick="batchSave()">Save ${n} gig${n === 1 ? "" : "s"}</button></div>`);
  // Lots of gigs: say up front that the lineup doesn't have to be perfect.
  if (n >= 10) $("#b_tipbox").innerHTML = tip("bx-many", `${n} gigs is a lot to sort one by one. If the lineup changed and you can't tell which was which, tap <b>It's complicated</b> and just put in your take-home. <button class="lnk" style="padding:0" onclick="bMode($('#b_seg [data-k=cx]'))">Use It's complicated</button>`);
  // Stuck for a while? Offer the shortcut.
  slowTip(Math.min(180, 90 + 3 * n) * 1000, "bx-slow", `Taking a while? No stress. Get the basics in, your take-home, and move on: <button class="lnk" style="padding:0" onclick="bMode($('#b_seg [data-k=cx]'))">It's complicated</button> or <button class="lnk" style="padding:0" onclick="BG.forEach(g=>BSKIP.add(g.id));batchFill()">skip for now</button>.`, "b_tipbox");
  bAct(); bVenue(); bDates();
}
function bAct() { const b = band(val("b_act")), w = $("#b_usualw"); if (!w) return; w.style.display = b ? "" : "none"; if (b) $("#b_usualt").textContent = `Paid out the usual ${b.name} split`; }
function bVenue(picked) {
  const v = val("b_venue"); if (picked) showNew("b_newv", v === "__new", "b_newvname"); else $("#b_newv").style.display = v === "__new" ? "block" : "none";
  $("#b_roomw").style.display = v && v !== "__none" ? "" : "none";
  const rooms = (venue(v) || { rooms: [] }).rooms || [];
  $("#b_rooms").innerHTML = rooms.map(r => `<option value="${esc(r.name)}">`).join("");
  const cur = BG && BG[0] && BG[0].venueId === v && BG[0].roomId && rooms.find(r => r.id === BG[0].roomId);
  if (cur) { $("#b_room").value = cur.name; bRoom(true); }
}
function bRoom(on) { $("#b_roomf").style.display = on ? "" : "none"; $("#b_roombtn").style.display = on ? "none" : ""; if (on) centerOn("b_room"); }
// The pencil by the name: rename these gigs (the calendar's title is often just the venue). Nothing else changes.
function bRename() { const b = $("#b_ren"); if (b.style.display !== "none") return bRenamed(); b.style.display = "flex"; focusEnd("b_title"); }
function bRenamed() {
  const v = val("b_title"), old = BG[0].title; if (!v) { $("#b_title").value = old; return; }
  if (v !== old) {
    BG.forEach(g => g.title = v); store(JSON.stringify(D)); schedulePush();
    $("#b_titlet").textContent = v; toast(BG.length === 1 ? "Renamed" : `Renamed all ${BG.length}`);
    // A new client's or venue's suggested name follows, unless you'd already typed your own.
    ["b_newname", "b_newvname"].forEach(id => { const e = $("#" + id); if (e && normTitle(e.value) === normTitle(old)) e.value = v; });
  }
  $("#b_ren").style.display = "none";
}
function bMode(b) {
  if (!b) return;
  [...b.parentNode.children].forEach(x => x.classList.toggle("on", x === b));
  const k = b.dataset.k; ["same", "diff", "cx"].forEach(x => { const e = $("#b_" + x); if (e) e.style.display = x === k || (x === "same" && k === "diff") ? "block" : "none"; });
  document.querySelectorAll("#b_same label.f > span").forEach(sp => { if (/^Gig pay/.test(sp.textContent)) sp.textContent = BG.length > 1 ? (k === "diff" ? "Gig pay, the rest" : "Gig pay, each") : "Gig pay"; });
  if (k === "cx") { clearTimeout(TIMER); document.querySelectorAll("#b_tipbox .tip").forEach(t => t.remove()); }
  if (k === "diff") { const a = val("b_act"); if (a && a !== "__new") document.querySelectorAll("[id^=b_a_]").forEach(s => { if (!s.dataset.touched) s.value = a; }); }
}
// Leaving a set with something filled in. Saving finishes the whole set (maybe 50 gigs), so this one asks.
async function bLeave() {
  const was = BG, n = BG.length; leaveBox();
  if (typedIn(topLayer()) && await ask("Save what you filled in?", `It goes on ${n === 1 ? "this gig" : `all ${n} gigs`} called “${BG[0].title}”.`, { yes: "Save", no: "Don't save", must: true })) { batchSave(); if (BG === was && $("#b_save")) return; }
  sortLeave();
}
function batchSave() {
  let clientId = val("b_client"), venueId = val("b_venue");
  // A question that was taken off the pop-up (data-off: something this person doesn't keep track of) answers nothing: each gig keeps what it had.
  const offQ = id => { const e = $("#" + id); return !!(e && e.closest("[data-off]")); }, cOff = offQ("b_client"), vOff = offQ("b_venue"), aOff = offQ("b_act"), pOff = offQ("b_pay");
  if (cOff) clientId = ""; if (vOff) venueId = "";
  // "Not applicable" = blank on purpose: Needs you won't ask about it. "Don't know yet" = blank for now: it will.
  const noC = clientId === "__none", noV = venueId === "__none"; if (noC) clientId = ""; if (noV) venueId = "";
  if (clientId === "__new") { const name = val("b_newname"); if (!name) return toast("Name the new client"); clientId = "c_" + uid(); D.clients.push({ id: clientId, name, kind: "", city: "", contacts: [], notes: "" }); }
  if (venueId === "__new") { const name = val("b_newvname"); if (!name) return toast("Name the new venue"); const v = newVenue({ name }); D.venues.push(v); venueId = v.id; }
  let roomId = "";
  const rn = val("b_room");
  if (venueId && rn && $("#b_roomf").style.display !== "none") {
    const v = venue(venueId); v.rooms = v.rooms || [];
    const r = v.rooms.find(x => x.name.toLowerCase() === rn.toLowerCase()) || (() => { const x = { id: "r_" + uid(), name: rn, notes: "" }; v.rooms.push(x); return x; })();
    roomId = r.id;
  }
  const k = $("#b_seg .on").dataset.k, same = num(val("b_pay"));
  const cut = num(val("b_cut")), cxPay = num(val("b_cxpay"));
  if (k === "cx" && !cut && !cxPay) return toast("Put in your take-home (or leave it complicated and skip for now)");
  const act = k === "cx" ? (val("b_act") === "__new" ? "solo" : val("b_act")) : val("b_act"), st = val("b_start"), en = val("b_end"), t = today(), old = addD(t, -60), on = id => !!$("#" + id) && $("#" + id).checked, pOld = on("b_old"), pRec = on("b_recent");
  const odd = i => k === "diff" && !!document.querySelector(`.b_d[data-i="${i}"]:checked`);   // ticked as different
  BG.forEach((g, i) => {
    const a = aOff ? g.act || "solo" : odd(i) ? val("b_a_" + i) || act : act;
    if (g.act !== a) g.lineupId = "";
    if (!vOff && g.venueId !== venueId) g.roomId = "";
    Object.assign(g, { act: a }, cOff ? {} : { clientId }, vOff ? {} : { venueId });
    if (roomId) g.roomId = roomId;
    if (k === "cx") {
      // It's complicated: your take-home is the fact that matters. Everyone else's share is one line, sort it out later if ever.
      g.pay = cxPay || cut; g.cx = true;
      g.payouts = cxPay > cut && cut ? [{ name: "Everyone else", amount: Math.round((cxPay - cut) * 100) / 100, rough: true }] : [];
    } else if (!pOff) {
      g.pay = odd(i) ? num(val("b_p_" + i)) : same; delete g.cx;
      if (band(a) && !aOff && !odd(i) && !on("b_usual")) { g.payouts = []; g.later = "split"; } else g.payouts = rulePayouts(g) || [];
    }
    if (!g.start && st) { g.start = st; g.end = en; }
    delete g.needsInfo; delete g.bsplit;
    if (BG.off.has(g.id)) { g.status = "cancelled"; delete g.later; return; }   // crossed out in The dates
    if (noC) skipNeed([g], "client"); if (noV) skipNeed([g], "venue");
    if (!pOff) setPaid(g, g.date < old ? pOld : g.date < t ? pRec : false);
  });
  if (on("b_link")) {
    const gs = BG.filter(g => !g.linkId && !BG.off.has(g.id)); if (gs.length) { const l = makeLink(gs, BG[0].title); Object.assign(l.d, cOff ? {} : { clientId }, vOff ? {} : { venueId, roomId }, aOff ? {} : { act }); if (st) { l.d.start = st; l.d.end = en; } if (!pOff) l.d.pay = k === "cx" ? (cxPay || cut) : same; }
  }
  clearTimeout(TIMER);
  const off = BG.off.size, n = BG.length - off; save(); toast(`${n} gig${n === 1 ? "" : "s"} updated${off ? `, ${off} cancelled` : ""}`); batchFill();
}
