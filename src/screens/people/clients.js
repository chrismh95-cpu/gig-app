// A client's page, its editors, contacts.
VIEWS.client = id => {
  const c = client(id); if (!c) return backBtn("Back") + empty("This client was deleted.");
  const s = stats(id), cut = D.settings.cut, p = primary(c), t = today();
  let h = backBtn(nav.stack.length > 1 ? "Back" : "Clients");
  h += `<div class="metal-card r-${s.tier || "none"}" style="margin-top:8px"><div>
   <div style="display:flex;align-items:center;gap:14px">${ring(c.name, s.tier, 64)}<button class="grow" style="text-align:left;min-width:0" onclick="clientEdit('${c.id}','name')"><h2>${esc(c.name)}</h2><div class="t2" style="font-size:14px">${esc(c.kind || "Tap to rename")}</div></button></div>
   <div style="display:flex;gap:8px;margin-top:14px">${statBtn("c30", "30 days", money(s.d30))}${statBtn("cytd", "This year", money(s.ytd))}${statBtn("cowe", "Owed", money(s.owe), s.owe ? "color:var(--red)" : "")}</div>${statHelp(["c30", "cytd", "cowe"])}
   <label class="check" style="padding:12px 2px 0;min-height:0;cursor:pointer"><span class="switch"><input type="checkbox" role="switch" ${c.autoInvoice ? "checked" : ""} onchange="setAutoInv('${c.id}',this.checked)"><i></i></span><div class="grow"><div class="t1" style="font-size:15px">Auto invoice</div><div class="t2">They pay without an invoice from me</div></div></label>
   <button class="dl" id="c_due" style="border-top:1px solid var(--line);margin-top:12px;width:100%" onclick="clientEdit('${c.id}','terms')"><span class="k">Payment due</span><span class="v">${c.terms != null && c.terms !== "" ? termsTxt(+c.terms) : `${termsTxt(+D.settings.terms || 0)} <span class="t2">(your usual)</span>`}</span></button>
   <button class="dl" style="border-top:1px solid var(--line);width:100%" onclick="clientEdit('${c.id}','notes')"><span class="k">Notes</span><span class="v">${c.notes ? esc(c.notes) : `<span class="t2">Add notes</span>`}</span></button>
   <div class="btns cbtns" style="margin-top:10px">${p && p.phone ? `<a class="btn2" href="tel:${esc(p.phone)}">Call</a><a class="btn2" href="${smsHref(p.phone, "")}">Text</a>` : ""}${mailFor(c).length ? `<a class="btn2" href="mailto:${mailFor(c).map(encodeURIComponent).join(",")}">Email</a>` : ""}<button class="btn" onclick="gigForm(null,'${c.id}')">New gig</button></div>
  </div></div>`;
  h += sec("Contacts", `<button class="back" id="c_ctadd" style="padding:0" onclick="contactForm('${c.id}')">+ Add</button>`, "", "c_ct");
  h += `<div class="card">${capList("cc:" + id, c.contacts.map(k => contactRow(c.id, k)), empty("No contacts yet."))}</div>`;
  if (c.contacts.some(k => emailsOf(k).length)) h += `<button class="btn2 gomore" id="c_mail" onclick="mailSheet('${c.id}')">Who gets which emails ›</button>`;
  // Gigs: History (played) or Upcoming. Select lets you mark many paid / invoiced / a status at once.
  const mine = VG().filter(g => g.clientId === id), hist = mine.filter(g => g.date < t).sort((a, b) => b.date.localeCompare(a.date)), up = mine.filter(g => g.date >= t).sort((a, b) => a.date.localeCompare(b.date));
  const seg = (ui.cseg[id] || "hist") === "up" && up.length ? "up" : "hist", rows = seg === "up" ? up : hist;
  // A preview of a few cards: tap a gig and it opens in the Gigs tab, filtered to this client. "Go to Gigs" opens that filtered list (batch changes live there).
  h += sec("Gigs", "", "", "c_gigs");
  h += `<div class="seg" style="margin:0 0 10px">${[["hist", "History · " + hist.length], ["up", "Upcoming · " + up.length]].map(([k, l]) => `<button class="${seg === k ? "on" : ""}" ${k === "up" && !up.length ? "disabled" : ""} onclick="ui.cseg['${id}']='${k}';render()">${l}</button>`).join("")}</div>`;
  h += rows.length ? gigCards(rows, { history: true, ctx: ["client", id], n: 4, more: [rows.length > 4 ? `${rows.length - 4} more · Go to Gigs ›` : "Go to Gigs ›", `seeGigs('client','${id}','${seg === "up" ? "up" : "past"}')`] }) : `<div class="card">${empty(seg === "up" ? "Nothing coming up." : "No gigs played yet.")}</div>`;
  // The venues they book you at: worked out from the gigs (plus any you add), each opens its venue page.
  const vids = [...new Set([...mine.map(g => g.venueId), ...(c.venueIds || [])].filter(x => x && venue(x)))];
  h += sec("Venues", `<button class="back" style="padding:0" onclick="clientVenueAdd('${id}')">+ Add</button>`, "", "c_vn");
  h += `<div class="card">${capList("cv:" + id, vids.map(vid => { const v = venue(vid), n = mine.filter(g => g.venueId === vid).length; return `<button class="row" onclick="go('venue','${vid}')"><span class="ring r-${venueTier(vid) || "none"}"><span>${ICON.pin}</span></span><div class="grow"><div class="t1 ell">${esc(v.name)}</div><div class="t2 ell">${esc([v.rooms.length ? v.rooms.map(r => r.name).join(", ") : "", n + " gig" + (n === 1 ? "" : "s")].filter(Boolean).join(" · "))}</div></div>${ICON.chev}</button>`; }), empty("No venues yet."))}</div>`;
  h += sentHTML(id);
  // Marketing & follow-up: what kind of client, and where you found them.
  h += `<div id="c_mk">${sec("Marketing & follow-up")}</div>`;
  h += `<div class="card pad" style="padding-top:4px;padding-bottom:4px">
    <button class="dl" style="width:100%" onclick="clientEdit('${id}','kind')"><span class="k">Kind</span><span class="v">${c.kind ? esc(c.kind) : `<span class="t2">Bar, hotel, planner…</span>`}</span></button>
    <button class="dl" style="width:100%;border-top:1px solid var(--line)" onclick="clientEdit('${id}','lead')"><span class="k">Found via</span><span class="v">${leadName(c) ? esc(leadName(c)) : `<span class="t2">Where you found this client</span>`}</span></button>
    <button class="dl" style="width:100%;border-top:1px solid var(--line)" id="c_camp" onclick="campPick('${id}')"><span class="k">Campaign</span><span class="v">${ownCamp(id) ? esc(ownCamp(id).name) : `Steady clients <span class="t2">(default)</span>`}</span></button>
    <button class="dl" style="width:100%;border-top:1px solid var(--line)" onclick="reachedOut('${id}')"><span class="k">In touch</span><span class="v">${c.reached ? fdate(c.reached) : `<span class="t2">Tap when you've reached out</span>`}</span></button>
    <label class="check" style="padding:10px 0;border-top:1px solid var(--line);cursor:pointer"><span class="switch"><input type="checkbox" role="switch" ${c.diamond ? "checked" : ""} onchange="client('${id}').diamond=this.checked;save()"><i></i></span><div class="grow"><div class="t1" style="font-size:15px">Diamond by hand</div><div class="t2">Treat them as Diamond, whatever the numbers say</div></div></label></div>`;
  // Down at the bottom, tucked away: the fun stuff. Averages, your take-home by month, and why they're the tier they are.
  if (s.n) {
    h += sec("Fun stats", "", "", "c_fun");
    h += `<div style="display:flex;gap:8px">${statBtn("cavg", "Avg take-home", money(Math.round(s.avg)), "", 1)}${statBtn("cpm", "Per month", money(Math.round(s.perMonth)), "", 1)}${statBtn("cp12", "Played, 12 mo", s.played, "", 1)}</div>${statHelp(["cavg", "cpm", "cp12"])}`;
    const hr = hourlyOf(mine.filter(g => counts(g) && g.date >= addD(t, -365) && g.date <= t), driveKnown);
    if (hr) h += `<div style="display:flex;gap:8px;margin-top:8px">${statBtn("chr", "Per hour", money(Math.round(hr.rate)), "", 1)}${statBtn("chrs", "Hours, door to door", fmtMin(Math.round(hr.hours * 60)), "font-size:18px", 1)}</div>${statHelp(["chr", "chrs"])}`;
    const months = []; const d0 = pd(t); d0.setDate(1);
    for (let i = 11; i >= 0; i--) { const d = new Date(d0); d.setMonth(d.getMonth() - i); months.push(iso(d).slice(0, 7)); }
    const per = months.map(m => hist.filter(g => counts(g) && g.date.slice(0, 7) === m).reduce((a, g) => a + takeHome(g), 0)), mx = Math.max(1, ...per);
    h += sec("Your take-home by month", "last 12");
    h += `<div class="card pad"><div class="bars">${months.map((m, i) => `<div><i style="height:${Math.round(per[i] / mx * 86)}%;background:${per[i] ? MCOL[+m.slice(5) - 1] : "var(--track,#E4E4EA)"};opacity:.85" title="${money(per[i])}"></i>${MON[+m.slice(5) - 1][0]}</div>`).join("")}</div></div>`;
  }
  if (s.tier) {
    const pos = Math.min(98, Math.max(1, (s.best / (cut.gold * 1.6)) * 100));
    h += `<details class="card pad" style="margin-top:12px"><summary class="t1" style="cursor:pointer">Why <span class="c-${s.tier}">${TNAME[s.tier]}</span>?</summary>
      <div style="margin-top:10px;font-size:15px">${whyText(s)}</div>
      <div class="scale"><div style="background:var(--g-bronze)"></div><div style="background:var(--g-silver)"></div><div style="background:var(--g-gold)"></div><span class="mark" style="left:calc(${pos}% - 2px)"></span></div><div style="display:flex;justify-content:space-between" class="hint num"><span>$0</span><span>${money(cut.silver)}</span><span>${money(cut.gold)}+</span></div></details>`;
  }
  h += `<button class="btn2 danger" style="width:100%;margin-top:20px" onclick="delClient('${id}')">Delete client</button>`;
  return h;
};
// Auto invoice on: every past unpaid gig of theirs is "awaiting payment" (autoInvoice() does it on save). Off: those go back to "not invoiced".
// Either way it changes gigs they've already played, so it asks first, with the count (autoInvAsk). No gigs to change = no question.
const autoInvGigs = (cid, on) => { const t = today(); return D.gigs.filter(g => g.clientId === cid && (on ? g.status === "booked" && g.date < t && !(g.invoice && g.invoice.sentAt) : g.status === "invoiced" && g.invoice && g.invoice.auto)).length; };
const autoInvAsk = (cid, on) => { const n = autoInvGigs(cid, on); return passAsk(n, plural(n, "played gig"), [on ? `${n === 1 ? "It's" : "They're"} marked as awaiting payment, as if invoiced the day of the gig.` : `${n === 1 ? "It goes" : "They go"} back to not invoiced.`, on ? "Gigs that are paid or already invoiced don't change." : "Gigs you invoiced yourself, and paid ones, don't change."]); };
async function setAutoInv(cid, on) {
  if (!await autoInvAsk(cid, on)) { const e = $(`#app [onchange^="setAutoInv('${cid}'"]`); if (e) e.checked = !on; return; }
  const c = client(cid); c.autoInvoice = on;
  if (!on) D.gigs.forEach(g => { if (g.clientId === cid && g.invoice && g.invoice.auto && g.status === "invoiced") { delete g.invoice.sentAt; delete g.invoice.auto; g.status = "booked"; } });
  save(); const n = D.gigs.filter(g => g.clientId === cid && g.invoice && g.invoice.auto && g.status === "invoiced").length;
  toast(on ? `Auto invoice on${n ? ": " + n + " gig" + (n === 1 ? "" : "s") + " awaiting payment" : ""}` : "Auto invoice off");
}
function whyText(s) {
  const c = D.settings.cut;
  if (!s.tier) return "No booked gigs in the last 12 months yet.";
  if (s.tier === "diamond") return s.manual ? "you picked them by hand." : s.big ? `a gig where your take-home was <b>${money(c.diamondGig)}</b> or more.` : `<b>${s.golds} gold gigs</b> in 12 months (3 make Diamond).`;
  let t = `their best gig in 12 months: a take-home of <b>${money(Math.round(s.best))}</b> (${s.n} gig${s.n === 1 ? "" : "s"})`;
  return t + ".";
}
const contactRow = (oid, k, type = "c") => `<button class="row" onclick="contactForm('${oid}','${k.id}'${type === "v" ? ",'v'" : ""})">${ring(k.name)}<div class="grow"><div class="t1">${esc(k.name)}</div><div class="t2">${esc([k.role, k.note, phonesOf(k)[0], phonesOf(k).length > 1 ? "+" + (phonesOf(k).length - 1) + " phone" : "", emailsOf(k).length ? emailsOf(k).length + " email" + (emailsOf(k).length === 1 ? "" : "s") : ""].filter(Boolean).join(" · "))}</div><div>${(k.tags || []).map(tagHTML).join("")}</div></div>${ICON.chev}</button>`;
const phonesOf = k => (k.phones && k.phones.length ? k.phones : [k.phone]).filter(Boolean);
const emailsOf = k => (k.emails && k.emails.length ? k.emails : [k.email]).filter(Boolean);
const tagHTML = t => t === "Primary" ? `<span class="tag primary">★ Primary</span>` : t === "Invoicing" ? `<span class="tag ap">$ Invoicing</span>` : `<span class="tag">${esc(t)}</span>`;
const primary = c => c.contacts.find(k => (k.tags || []).includes("Primary")) || c.contacts[0];
const billTo = c => c.contacts.find(k => (k.tags || []).includes("Invoicing")) || primary(c);
const YN = { yes: "Yes", no: "No", "": "Not sure" };
function clientForm(id) {
  const c = id ? client(id) : { name: "", kind: "", city: "", diamond: false, autoInvoice: false, notes: "" };
  openSheet(shead(id ? "Edit client" : "New client") + (id ? "" : `<button type="button" class="btn2" style="width:100%;margin-bottom:6px" onclick="quickClients()">Add a few at once${readsOn("files") ? ", or from a photo" : ""}</button>`) + field("Name", input("c_name", c.name, 'placeholder="The Driftwood Bar"')) +
    `<div class="f2">${field("Kind", select("c_kind", [["", "—"], ...KINDS.map(k => [k, k])], c.kind))}${field("Found via", leadPick("c_lead", c))}</div>${leadNew("c_lead")}` +
    `<label class="check card" style="margin-top:12px"><input type="checkbox" id="c_auto" ${c.autoInvoice ? "checked" : ""}><div class="grow"><div class="t1">They pay without an invoice from me</div><div class="t2">For clients with their own system (auto-invoices, payroll). After each gig it shows as awaiting payment, and they're never in your "Invoice" to-dos.</div></div></label>` +
    `<label class="check card" style="margin-top:12px"><input type="checkbox" id="c_dia" ${c.diamond ? "checked" : ""}><div class="grow"><div class="t1">Make them Diamond</div><div class="t2">Picked by hand, whatever the numbers say.</div></div></label>` +
    field("Notes", `<textarea id="c_notes" rows="3">${esc(c.notes)}</textarea>`) +
    `<button class="btn sbtn" onclick="saveClient(${id ? `'${id}'` : "null"})">${id ? "Save" : "Add client"}</button>` +
    (id ? `<button class="btn2 danger" style="width:100%;margin-top:10px" onclick="delClient('${id}')">Delete client</button>` : ""));
}
async function saveClient(id) {
  const name = val("c_name"); if (!name) return toast("Add a name");
  if (id && $("#c_auto").checked !== !!client(id).autoInvoice && !await autoInvAsk(id, $("#c_auto").checked)) return;
  const c = id ? client(id) : { id: "c_" + uid(), contacts: [] };
  const was = c.autoInvoice, no = leadSet(c, val("c_lead"), val("c_lead_name")); if (no) return toast(no);
  Object.assign(c, { name, kind: val("c_kind"), diamond: $("#c_dia").checked, autoInvoice: $("#c_auto").checked, notes: val("c_notes") });
  if (!id) D.clients.push(c);
  if (id && was && !c.autoInvoice) D.gigs.forEach(g => { if (g.clientId === id && g.invoice && g.invoice.auto && g.status === "invoiced") { delete g.invoice.sentAt; delete g.invoice.auto; g.status = "booked"; } });
  closeSheet(); save(); if (!id) go("client", c.id);
}
// Edit one piece of a client from its page.
const KINDS = ["Bar", "Restaurant", "Hotel", "Winery", "Brewery", "Casino", "Agency", "Planner", "Private", "Corporate", "Festival", "Church", "Other"];
function clientEdit(id, part) {
  const c = client(id);
  const P = {
    name: ["Client name", () => field("Name", input("c_name", c.name))],
    notes: ["Notes", () => field("Notes", `<textarea id="c_notes" rows="6" placeholder="Who to ask for, what they like, anything worth remembering">${esc(c.notes)}</textarea>`)],
    kind: ["Kind of client", () => field("Kind", select("c_kind", [["", "—"], ...KINDS.map(k => [k, k])], c.kind))],
    terms: ["Payment due", () => field("Payment due", select("c_terms", [["", `Your usual (${termsTxt(+D.settings.terms || 0)})`], ...TERMS], c.terms != null ? c.terms : "")) +
      `<p class="hint" style="margin:8px 4px 0">Every gig with ${esc(c.name)} follows this, past and upcoming, except gigs you've locked (${ICON.lock}). Invoices already sent keep the terms printed on them.</p>`],
    lead: ["Found via", () => field("Where you found this client", leadPick("c_lead", c)) + leadNew("c_lead")],
  }[part];
  pushSheet(shead(P[0]) + P[1]() + `<button class="btn sbtn" onclick="clientSavePart('${id}')">Save</button>`);
}
// Changing a client's payment terms changes when their unpaid gigs are due (the ones without terms of their own): asked first, with the count.
function termsAsk(c, tv) {
  const days = v => v == null || v === "" ? +D.settings.terms || 0 : +v, a = days(c.terms), b = days(tv);
  const n = a === b ? 0 : D.gigs.filter(g => g.clientId === c.id && !["paid", "cancelled"].includes(g.status) && !lockedTerms(g) && inhTerms(g).level !== "link" && !(g.invoice && g.invoice.sentAt && !g.invoice.auto && !g.invoice.manual)).length;
  return passAsk(n, `when ${plural(n, "gig")} ${n === 1 ? "is" : "are"} due`, [`${n === 1 ? "An unpaid gig" : "Unpaid gigs"} with ${c.name} ${n === 1 ? "goes" : "go"} from due ${termsTxt(a)} to due ${termsTxt(b)}.`, "Invoices already sent keep the terms printed on them. Gigs with their own terms (locked) don't change."]);
}
async function clientSavePart(id) {
  const c = client(id), has = k => !!document.getElementById(k);
  if (has("c_terms") && !await termsAsk(c, val("c_terms"))) return;
  if (has("c_name")) { const n = val("c_name"); if (!n) return toast("Add a name"); c.name = n; }
  if (has("c_notes")) c.notes = val("c_notes");
  if (has("c_kind")) c.kind = val("c_kind");
  if (has("c_lead")) { const no = leadSet(c, val("c_lead"), val("c_lead_name")); if (no) return toast(no); }
  if (has("c_terms")) { const tv = val("c_terms"); if (tv === "") delete c.terms; else c.terms = +tv; closeSheet(); save(); const gs = D.gigs.filter(g => g.clientId === id), lk = gs.filter(lockedTerms).length; return toast(`${gs.length - lk} gigs follow${lk ? `, ${lk} keep their own` : ""}`); }
  closeSheet(); save(); toast("Saved");
}
function clientVenueAdd(id) {
  const c = client(id), have = new Set(c.venueIds || []);
  pushSheet(shead("Add a venue") + field("Venue", select("cv_pick", [["", "Pick one…"], ["__new", "+ New venue…"], ...D.venues.filter(v => !have.has(v.id)).sort((a, b) => a.name.localeCompare(b.name)).map(v => [v.id, v.name])], "", `onchange="showNew('cv_new',this.value==='__new','cv_name')"`)) +
    `<div id="cv_new" style="display:none">${field("New venue's name", input("cv_name", ""))}${field("Address (for directions)", input("cv_addr", ""))}</div>` +
    `<button class="btn sbtn" onclick="clientVenueSave('${id}')">Add venue</button>`);
}
function clientVenueSave(id) {
  const c = client(id); let v = val("cv_pick");
  if (v === "__new") { const n = val("cv_name"); if (!n) return toast("Name the venue"); const nv = newVenue({ name: n, address: val("cv_addr") }); D.venues.push(nv); v = nv.id; }
  if (!v) return toast("Pick a venue");
  c.venueIds = [...new Set([...(c.venueIds || []), v])]; closeSheet(); save(); toast("Venue added");
}
async function delClient(id) {
  const n = D.gigs.filter(g => g.clientId === id).length;
  if (!await ask("Delete this client?", n ? `Their ${n} gig${n === 1 ? " stays" : "s stay"}, with no client.` : "", { yes: "Delete", danger: true })) return;
  D.clients = D.clients.filter(c => c.id !== id); forgetClient(id); D.gigs.forEach(g => { if (g.clientId === id) g.clientId = ""; }); closeSheet(); save(); back();
}
const ownerOf = (type, id) => type === "v" ? venue(id) : client(id);
// A contact can have several phones and emails. On a client, an email marked "Invoices" gets every quick invoice
// (e.g. a casino's bookkeeping office with the two addresses they want invoices sent to).
let KF = null, CNEXT = false;   // CNEXT = came from "N clients need a contact": go back to that list after saving
function contactForm(cid, kid, type = "c") {
  CNEXT = false;
  const c = ownerOf(type, cid), k = kid ? c.contacts.find(x => x.id === kid) : { name: "", role: "", note: "", tags: c.contacts.length ? [] : ["Primary"] };
  KF = { type, phones: phonesOf(k).slice(), emails: emailsOf(k).map(e => ({ v: e, inv: (k.invEmails || []).includes(e) })) };
  if (!KF.phones.length) KF.phones.push("");
  if (!KF.emails.length) KF.emails.push({ v: "", inv: false });
  const inv = rb_on("invoices"), tags = [...new Set([...D.settings.tags, ...(k.tags || [])])];
  openSheet(shead(kid ? "Edit contact" : "New contact") + field("Name", input("k_name", k.name, 'placeholder="Jess Moreno, or the billing office"')) + `<div class="f2">${field("Role", input("k_role", k.role, 'placeholder="Owner"'))}${field("Note", input("k_note", k.note, 'placeholder="prefers text"'))}</div>` +
    `<label class="f"><span>Phone</span></label><div id="k_phones"></div><button class="lnk" onclick="kfRead();KF.phones.push('');kfDraw()">+ Another phone</button>` +
    `<label class="f"><span>Email</span></label><div id="k_emails"></div><button class="lnk" onclick="kfRead();KF.emails.push({v:'',inv:false});kfDraw()">+ Another email</button>` +
    (type === "c" && inv ? `<p class="hint" style="margin:6px 4px 0">Tap <b>Invoices</b> on an email and every quick invoice for this client goes there. Mark as many as they want.</p>` : "") +
    `<label class="f"><span>Tags</span></label><div class="card" id="k_tags">${tags.map(t => `<label class="check"${t === "Invoicing" && !inv ? ' style="display:none"' : ""}><input type="checkbox" value="${esc(t)}" ${(k.tags || []).includes(t) ? "checked" : ""}><div class="grow">${tagHTML(t)}</div></label>`).join("")}</div>` +
    field("New tag", input("k_newtag", "", 'placeholder="e.g. Sound contact"')) +
    `<p class="hint" style="margin:6px 4px 0"><b>Primary</b> gets your calls and texts.${inv ? " <b>Invoicing</b> gets your invoices. One person can be both. Mark an email Invoices to send them there and nowhere else." : ""}</p>` +
    `<button class="btn sbtn" onclick="saveContact('${cid}',${kid ? `'${kid}'` : "null"},'${type}')">${kid ? "Save" : "Add contact"}</button>` +
    (kid ? `<button class="btn2 danger" style="width:100%;margin-top:10px" onclick="delContact('${cid}','${kid}','${type}')">Delete contact</button>` : ""));
  kfDraw();
}
function kfDraw() {
  const x = (i, list) => KF[list].length > 1 ? `<button class="btn2 sm danger" style="flex:none" onclick="kfRead();KF.${list}.splice(${i},1);kfDraw()" aria-label="Remove">✕</button>` : "";
  $("#k_phones").innerHTML = KF.phones.map((p, i) => `<div class="em"><input class="in kf_p" type="tel" autocomplete="tel" value="${esc(p)}" placeholder="530-555-0100" aria-label="Phone ${i + 1}">${x(i, "phones")}</div>`).join("");
  $("#k_emails").innerHTML = KF.emails.map((e, i) => `<div class="em"><input class="in kf_e" type="email" autocapitalize="off" autocomplete="email" value="${esc(e.v)}" placeholder="name@example.com" aria-label="Email ${i + 1}">${KF.type === "c" && rb_on("invoices") ? `<button type="button" class="invt ${e.inv ? "on" : ""}" aria-pressed="${e.inv}" onclick="kfRead();KF.emails[${i}].inv=!KF.emails[${i}].inv;kfDraw()">${e.inv ? "✓ " : ""}Invoices</button>` : ""}${x(i, "emails")}</div>`).join("");
}
function kfRead() { document.querySelectorAll(".kf_p").forEach((e, i) => KF.phones[i] = e.value.trim()); document.querySelectorAll(".kf_e").forEach((e, i) => KF.emails[i].v = e.value.trim()); }
function saveContact(cid, kid, type = "c") {
  const c = ownerOf(type, cid), name = val("k_name"); if (!name) return toast("Add a name");
  kfRead();
  const tags = [...document.querySelectorAll("#k_tags input:checked")].map(i => i.value), nt = val("k_newtag");
  if (nt) { tags.push(nt); if (!D.settings.tags.includes(nt)) D.settings.tags.push(nt); }
  // Only one Primary and one Invoicing per client.
  ["Primary", "Invoicing"].forEach(t => { if (tags.includes(t)) c.contacts.forEach(x => { if (x.id !== kid) x.tags = (x.tags || []).filter(y => y !== t); }); });
  const phones = [...new Set(KF.phones.filter(Boolean))], emails = KF.emails.filter(e => e.v);
  const k = kid ? c.contacts.find(x => x.id === kid) : { id: uid() };
  Object.assign(k, { name, role: val("k_role"), note: val("k_note"), phones, emails: [...new Set(emails.map(e => e.v))], invEmails: [...new Set(emails.filter(e => e.inv).map(e => e.v))], phone: phones[0] || "", email: (emails[0] || {}).v || "", tags });
  delete k.raw;   // looked after by hand now: no box or calendar check moves it
  if (k.otherEmails) k.otherEmails = k.otherEmails.filter(e => k.emails.includes(e));
  if (!kid) c.contacts.push(k);
  const more = CNEXT; closeSheet(); save(); if (more && contactNeeds().length) contactSheet();
}
// Where a client's invoices go: every email marked Invoices; if none, the Invoicing (or Primary) contact's first email.
function invEmailsFor(c) {
  if (!c) return [];
  const marked = [...new Set(c.contacts.flatMap(k => (k.invEmails || []).filter(e => emailsOf(k).includes(e))))];
  if (marked.length) return marked;
  const k = billTo(c); return k ? emailsOf(k).slice(0, 1) : [];
}
async function delContact(cid, kid, type = "c") { if (!await ask("Delete this contact?", "", { yes: "Delete", danger: true })) return; const c = ownerOf(type, cid); c.contacts = c.contacts.filter(x => x.id !== kid); closeSheet(); save(); }
// Everything that isn't an invoice (the client page's Email button): the emails ticked for it; if none, the Primary contact's first.
function mailFor(c) {
  const marked = [...new Set(c.contacts.flatMap(k => (k.otherEmails || []).filter(e => emailsOf(k).includes(e))))];
  if (marked.length) return marked;
  const k = primary(c); return k ? emailsOf(k).slice(0, 1) : [];
}
// Who gets which emails, all of a client's contacts at once. "All emails" ticks everything above it.
let MS = [];
function mailSheet(cid) {
  const c = client(cid), inv = invEmailsFor(c), oth = mailFor(c);
  MS = c.contacts.flatMap(k => emailsOf(k).map(e => ({ k: k.id, name: k.name, e, inv: inv.includes(e), oth: oth.includes(e) })));
  pushSheet(shead("Who gets which emails") + pickySays("Calls and texts always go to your ★ Primary contact. Emails go to whoever you tick here.", "hi") +
    MS.map((m, i) => `<div class="card pad" style="margin-top:12px;padding-bottom:4px"><div class="t1">${esc(m.name)}</div><div class="t2 ell">${esc(m.e)}</div>${[["inv", "Invoices"], ["oth", "Everything else"], ["all", "All emails"]].map(([k, l]) => `<label class="check" style="padding:8px 0;min-height:46px"><input type="checkbox" id="ms_${k}${i}" onchange="mailTick(${i},'${k}',this.checked)"><span class="grow t1" style="font-weight:${k === "all" ? 700 : 500}">${l}</span></label>`).join("")}</div>`).join("") +
    `<p class="hint" id="ms_note" style="margin:10px 4px 0" role="status"></p><button class="btn sbtn" onclick="mailSave('${cid}')">Save</button>`);
  mailDraw();
}
function mailDraw() {
  MS.forEach((m, i) => { $("#ms_inv" + i).checked = m.inv; $("#ms_oth" + i).checked = m.oth; $("#ms_all" + i).checked = m.inv && m.oth; });
  $("#ms_note").textContent = !MS.some(m => m.inv) ? "Nobody's ticked for invoices, so they'd go to your Invoicing contact, or Primary if there isn't one." : !MS.some(m => m.oth) ? "Nobody's ticked for everything else, so that goes to your Primary contact." : "";
}
function mailTick(i, k, on) { if (k === "all") MS[i].inv = MS[i].oth = on; else MS[i][k] = on; mailDraw(); }
function mailSave(cid) {
  client(cid).contacts.forEach(k => { const l = MS.filter(m => m.k === k.id); k.invEmails = l.filter(m => m.inv).map(m => m.e); k.otherEmails = l.filter(m => m.oth).map(m => m.e); });
  closeSheet(); save(); toast("Saved");
}
// ---- Clients you've got no way to reach (Needs you › People) ----
// Only ones you're working with: a gig in the last year or coming up. "Skip" on one = stop asking about it.
const reachable = c => c.contacts.some(k => phonesOf(k).length || emailsOf(k).length);
function contactNeeds() {
  const from = addD(today(), -365), live = new Set(VG().filter(g => g.status !== "cancelled" && g.date >= from).map(g => g.clientId));
  return D.clients.filter(c => live.has(c.id) && !c.noContact && !reachable(c)).sort((a, b) => a.name.localeCompare(b.name));
}
function contactSheet() {
  const l = contactNeeds(); if (!l.length) { closeSheet(); return toast("Everyone has a contact"); }
  const html = shead("Who do you call?") + pickySays("Add one person per client. Your ★ Primary contact gets the calls and texts. Invoices go to them too, unless someone else is tagged Invoicing, like a bookkeeper.", "hi") +
    `<div class="card" id="cn_list" style="margin-top:14px">${l.map(c => { const k = c.contacts[0]; return `<div class="row"><div class="grow"><div class="t1 ell">${esc(c.name)}</div><div class="t2">${k ? `${esc(k.name)} has no phone or email` : "No contact yet"}</div></div><button class="lnk" style="padding:12px 10px;color:var(--mute)" onclick="contactSkip('${c.id}')">Skip</button><button class="btn sm" onclick="contactAsk('${c.id}'${k ? `,'${k.id}'` : ""})">Add</button></div>`; }).join("")}</div>`;
  $("#cn_list") ? openSheet(html) : pushSheet(html);
}
function contactAsk(cid, kid) { pushSheet(shead("Contact")); contactForm(cid, kid); CNEXT = true; }
function contactSkip(cid) { client(cid).noContact = true; save(); contactSheet(); }
