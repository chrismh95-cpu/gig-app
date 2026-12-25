// Days to pay on an invoice: the terms you picked plus any extra days given on this gig.
const invDays = v => (+v.terms || 0) + (+v.extra || 0);
// Invoices: quick invoice, the builder, the PDF, emailing, texting a reminder.
const smsHref = (phone, body) => `sms:${encodeURIComponent(phone)}${body ? "&body=" + encodeURIComponent(body) : ""}`;
// Who the invoice is from and how to pay: your profile, or what Money › Invoices › the cog says instead.
const invMe = () => Object.fromEntries(["business", "email", "phone", "venmo", "zelle", "checkTo", "note"].map(k => [k, invSet(k)]));
function payHow() { const s = invMe(); return [s.venmo && "Venmo " + s.venmo, s.zelle && "Zelle " + s.zelle, s.checkTo && "check to " + s.checkTo].filter(Boolean).join(", or "); }
function textReminder(id) {
  const g = gig(id), c = client(g.clientId), k = c && billTo(c);
  if (!k || !k.phone) return toast("Add a phone number for this client's contact first");
  const how = payHow();
  location.href = smsHref(k.phone, `Hi ${k.name.split(" ")[0]}! Friendly reminder about the ${money(owed(g))} for ${g.title} on ${fshort(g.date)}.${how ? " " + how + " works great." : ""} Thanks so much!`);
}
// An invoice you really sent (not "they pay without one", not "already invoiced"): the day it first went out.
const sentDay = g => { const i = g.invoice; return i && i.sentAt && !i.auto && !i.manual ? i.sentAt : ""; };
function invFor(g) {
  const c = client(g.clientId), k = c ? billTo(c) : null, s = D.settings, inv = g.invoice || {};
  const where = venueLabel(g) ? " at " + venueLabel(g) : "";
  return {
    number: inv.number || g.no || s.nextInv, date: sentDay(g) || today(), from: inv.from || defaultFrom(g), terms: inv.terms != null ? +inv.terms : termsOf(g), extra: extraDays(g),
    to: (() => { const em = invEmailsFor(c), who = c && c.contacts.find(x => em.some(e => emailsOf(x).includes(e))) || k; return { name: c ? c.name : "", contact: who ? who.name : "", emails: em, email: em.join(", ") }; })(),
    items: inv.items && inv.items.length ? inv.items.map(x => ({ ...x })) : [{ desc: `Live music: ${g.title}, ${fdate(g.date)}${where}`, qty: 1, rate: +g.pay }],
    paid: paidTotal(g), notes: inv.notes != null ? inv.notes : invSet("note"),
  };
}
let IV = null; // the invoice being edited: { gid, v }
function paperHTML(v) {
  const s = { ...invMe(), name: D.settings.name }, tot = invTotal(v);
  return `<div class="paper"><div class="ph"><div><div style="font-weight:800;font-size:15px">${esc(v.from || s.business || s.name)}</div><div class="hint" style="font-size:11px">${esc([s.email, s.phone].filter(Boolean).join(" · "))}</div></div><div style="text-align:right"><div style="font-weight:800;letter-spacing:.08em">INVOICE</div><div class="hint" style="font-size:11px">#${v.number} · due ${invDays(v) ? fshort(addD(v.date, invDays(v))) : "on receipt"}</div></div></div>
   <div style="margin-top:10px"><span class="hint" style="font-size:10px;font-weight:700;letter-spacing:.06em">BILL TO</span><div style="font-weight:700">${esc(v.to.name)}</div>${v.to.contact ? `<div class="hint" style="font-size:11px">${esc(v.to.contact)}${v.to.email ? " · " + esc(v.to.email) : ""}</div>` : ""}</div>
   <div style="margin-top:8px">${v.items.map(x => `<div style="display:flex;justify-content:space-between;gap:8px;padding:3px 0"><span>${esc(x.desc)}${+x.qty !== 1 ? ` × ${+x.qty || 0}` : ""}</span><span class="num">${money((+x.qty || 0) * (+x.rate || 0))}</span></div>`).join("")}</div>
   ${v.paid ? `<div style="display:flex;justify-content:space-between" class="hint"><span>Already paid</span><span class="num">−${money(v.paid)}</span></div>` : ""}
   <div class="tot"><span>Total due</span><span class="num">${money(tot - v.paid)}</span></div>${payHow() ? `<div class="hint" style="font-size:11px;margin-top:6px">Pay by ${esc(payHow())}</div>` : ""}</div>`;
}
// What a draft remembers. Leaving with any of it changed keeps a draft; nothing is ever sent by leaving.
const ivKey = v => JSON.stringify([+v.number, v.from || "", +v.terms, v.items.map(x => [x.desc, +x.qty || 0, +x.rate || 0]), v.notes || ""]);
const ivClose = `<button class="back" onclick="leaveTop()">Close</button>`;
// back = coming back from the full builder: what you did there stays.
function quickInvoice(id, back) {
  const g = gig(id); if (!back || !IV) { const v = invFor(g); IV = { gid: id, v, base: ivKey(v) }; }
  const c = client(g.clientId), contacts = c ? c.contacts : [];
  const v = IV.v;
  openSheet(shead("Quick invoice", ivClose) + (!invSet("business") && !invSet("email") ? `<p class="hint" style="margin:0 4px 10px">It has no name or email of yours on it yet. <button class="lnk" style="padding:0" onclick="goSpot('profile','#s_business')">Add them ›</button></p>` : "") + `<div id="qi_paper">${paperHTML(v)}</div>` + (fromNames().length > 1 ? field("From", select("qi_from", [...new Set([v.from, ...fromNames()])].map(n => [n, n]), v.from, 'onchange="qiUpdate()"')) : "") +
    `<div class="f2">${field("Amount", moneyIn("qi_amt", v.items.length === 1 ? v.items[0].rate : invTotal(v), `${v.items.length > 1 ? "disabled" : ""} oninput="qiUpdate()"`))}${field(v.extra ? `Due (+${v.extra} extra days)` : "Due", select("qi_terms", TERMS, v.terms, 'onchange="qiUpdate()"'))}</div>` +
    (() => { const all = contacts.flatMap(k => emailsOf(k).map(e => ({ e, k }))); return all.length ? `<label class="f"><span>Send to</span></label><div class="card" id="qi_to">${all.map(({ e, k }) => `<label class="check"><input type="checkbox" value="${esc(e)}" data-k="${k.id}" ${v.to.emails.includes(e) ? "checked" : ""} onchange="qiUpdate()"><div class="grow" style="min-width:0"><div class="t1 ell">${esc(e)}</div><div class="t2">${esc(k.name)}${(k.invEmails || []).includes(e) ? " · gets invoices" : ""}</div></div></label>`).join("")}</div>` : `<p class="hint" style="margin:10px 4px 0">${contacts.length ? "No emails for this client yet. Add one to a contact." : "This client has no contacts yet. Add one to fill in who it's for."}</p>`; })() +
    `<button class="btn sbtn" data-keep="draft" onclick="sendInvoice('email')">${ICON.mail} Email it (PDF attached)</button>
     <div class="btns" style="margin-top:10px"><button class="btn2" onclick="sendInvoice('pdf')">${ICON.doc} Save / print PDF</button><button class="btn2" onclick="sendInvoice('text')">${ICON.msg} Text a reminder</button></div>
     <button class="back" style="width:100%;justify-content:center;margin-top:12px" onclick="invoiceBuilder()">Open full invoice builder ›</button>`);
}
function qiUpdate() {
  const v = IV.v, g = gig(IV.gid), c = client(g.clientId);
  if (v.items.length === 1 && $("#qi_amt") && !$("#qi_amt").disabled) v.items[0].rate = num(val("qi_amt")) || 0;
  v.terms = +val("qi_terms"); if ($("#qi_from")) v.from = val("qi_from");
  if ($("#qi_to")) { const on = [...document.querySelectorAll("#qi_to input:checked")], k = on[0] && c.contacts.find(x => x.id === on[0].dataset.k); v.to.emails = on.map(i => i.value); v.to.email = v.to.emails.join(", "); if (k) v.to.contact = k.name; }
  $("#qi_paper").innerHTML = paperHTML(v);
}
function invoiceBuilder() {
  const v = IV.v;
  openSheet(shead("Invoice #" + v.number, `<button class="back" onclick="ibRead();quickInvoice('${IV.gid}',1)">Quick</button>`) +
    field("From", select("ib_from", [...new Set([v.from, ...fromNames()])].map(n => [n, n]), v.from, 'onchange="ibRead()"')) +
    `<div class="f2">${field("Invoice #", input("ib_num", v.number, 'type="number" inputmode="numeric" oninput="ibRead()"'))}${field(v.extra ? `Due (+${v.extra} extra days)` : "Due", select("ib_terms", TERMS, v.terms, 'onchange="ibRead()"'))}</div>` +
    `<div class="f2">${field("Bill to", input("ib_to", v.to.name, 'oninput="ibRead()"'))}${field("Attn.", input("ib_contact", v.to.contact, 'oninput="ibRead()"'))}</div>` +
    field("Their email", input("ib_email", v.to.email, 'type="email" multiple oninput="ibRead()"')) +
    `<label class="f"><span>Lines</span></label><div id="ib_items"></div><button class="back" onclick="ibRead();IV.v.items.push({desc:'',qty:1,rate:0});ibItems()">+ Add a line</button>` +
    field("Note on the invoice", `<textarea id="ib_notes" rows="2" oninput="ibRead()" placeholder="Thanks for having us!">${esc(v.notes)}</textarea>`) +
    `<label class="f"><span>Preview</span></label><div id="ib_paper"></div>` +
    `<button class="btn sbtn" data-keep="draft" onclick="ibRead();sendInvoice('email')">${ICON.mail} Email it (PDF attached)</button>
     <div class="btns" style="margin-top:10px"><button class="btn2" onclick="ibRead();sendInvoice('pdf')">${ICON.doc} Save / print PDF</button><button class="btn2" onclick="ibRead();saveDraft()">Save draft</button></div>`);
  ibItems();
}
function ibItems() {
  $("#ib_items").innerHTML = IV.v.items.map((x, i) => `<div class="card pad" style="margin-bottom:8px;padding:10px 12px">${field("What", `<input class="ib_d" value="${esc(x.desc)}" oninput="ibRead()">`)}<div class="f2" style="align-items:flex-end">${field("Qty", `<input class="ib_q" type="number" inputmode="decimal" value="${esc(x.qty)}" oninput="ibRead()">`)}${field("Rate $", `<input class="ib_r" type="number" inputmode="decimal" value="${esc(x.rate)}" oninput="ibRead()">`)}<button class="btn2 sm danger" style="flex:0 0 auto;margin-bottom:4px" onclick="ibRead();IV.v.items.splice(${i},1);ibItems()" aria-label="Remove line">Remove</button></div></div>`).join("");
  ibRead();
}
function ibRead() {
  const v = IV.v;
  if (!$("#ib_num")) return;
  v.from = val("ib_from") || v.from; v.number = +val("ib_num") || v.number; v.terms = +val("ib_terms"); v.to.name = val("ib_to"); v.to.contact = val("ib_contact"); v.to.email = val("ib_email"); v.to.emails = v.to.email.split(/[,;\s]+/).filter(Boolean); v.notes = val("ib_notes");
  const d = [...document.querySelectorAll(".ib_d")], q = [...document.querySelectorAll(".ib_q")], r = [...document.querySelectorAll(".ib_r")];
  v.items = d.map((e, i) => ({ desc: e.value, qty: +q[i].value || 0, rate: +r[i].value || 0 }));
  $("#ib_paper").innerHTML = paperHTML(v);
}
function saveDraft() { const g = gig(IV.gid); g.invoice = { ...(g.invoice || {}), number: IV.v.number, from: IV.v.from, terms: IV.v.terms, items: IV.v.items, notes: IV.v.notes }; save(); closeSheet(); toast("Draft saved"); }
function markSent(v) {
  const g = gig(IV.gid), s = D.settings;
  // Sending it again is a reminder, not a new invoice: it keeps the day it first went out, so a late one stays late.
  const first = sentDay(g);
  g.invoice = { number: v.number, from: v.from, sentAt: first || today(), ...(first && first !== today() ? { resentAt: today() } : {}), terms: v.terms, items: v.items, notes: v.notes };
  if (g.status !== "paid") g.status = "invoiced";
  if (v.number >= s.nextInv) s.nextInv = v.number + 1;
  save();
}
async function sendInvoice(how) {
  const v = IV.v, g = gig(IV.gid);
  if (how === "text") { closeSheet(); return textReminder(g.id); }
  const s = D.settings, total = invTotal(v) - v.paid;
  const file = new File([makePDF(v)], `Invoice-${v.number}-${(v.to.name || "client").replace(/[^A-Za-z0-9]+/g, "-")}.pdf`, { type: "application/pdf" });
  const body = `Hi ${(v.to.contact || "").split(" ")[0] || "there"},\n\nHere's invoice #${v.number} for ${g.title} on ${fdate(g.date)}: ${money(total)}, due ${invDays(v) ? fshort(addD(v.date, invDays(v))) : "on receipt"}.${payHow() ? "\n\nYou can pay by " + payHow() + "." : ""}\n\nThanks!\n${s.name}${v.from && v.from !== s.name ? "\n" + v.from : ""}`;
  const subject = `Invoice #${v.number} from ${v.from || s.name}`;
  const to = (v.to.emails && v.to.emails.length ? v.to.emails : [v.to.email]).filter(Boolean);
  if (how === "email" && navigator.canShare && navigator.canShare({ files: [file] })) {
    // The share sheet can't fill in who it's to, so the addresses go on the clipboard: paste them into To.
    if (to.length && navigator.clipboard) { navigator.clipboard.writeText(to.join(", ")).then(() => toast(`Copied ${to.length === 1 ? "their email" : to.length + " emails"}: paste into To`), () => {}); }
    try { await navigator.share({ files: [file], title: subject, text: body }); markSent(v); closeSheet(); toast("Marked as invoiced"); } catch (e) { /* cancelled */ }
    return;
  }
  if (how === "email") {
    download(file);
    location.href = `mailto:${to.map(encodeURIComponent).join(",")}?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(body + "\n\n(PDF attached)")}`;
    if (await ask("Did you send it?", "The PDF was saved: attach it to the email. Once it's sent, this gig is marked Invoiced.", { yes: "Sent it", no: "Not yet" })) { markSent(v); closeSheet(); }
    return;
  }
  // Save / print PDF
  if (navigator.canShare && navigator.canShare({ files: [file] })) { try { await navigator.share({ files: [file] }); } catch (e) {} }
  else download(file);
}
function download(file) { const a = document.createElement("a"); a.href = URL.createObjectURL(file); a.download = file.name; document.body.appendChild(a); a.click(); setTimeout(() => { URL.revokeObjectURL(a.href); a.remove(); }, 4000); }
// A tiny PDF writer: one Letter page, Helvetica, text and lines. No library needed.
function makePDF(v) {
  const s = { ...invMe(), name: D.settings.name };
  const clean = t => String(t ?? "").replace(/[–—−]/g, "-").replace(/[·•]/g, "-").replace(/[‘’]/g, "'").replace(/[“”]/g, '"').replace(/×/g, "x").replace(/[^\x20-\x7E\xA0-\xFF]/g, "").replace(/([\\()])/g, "\\$1")
    .replace(/[\xA0-\xFF]/g, ch => "\\" + ch.charCodeAt(0).toString(8));   // accented letters (é, ñ, ö…) go in as the font's own codes; anything further out is left off
  const W = { " ": .278, ",": .278, ".": .278, "$": .556, "-": .333, "#": .556, ":": .278, "/": .278, "@": 1.015 };
  const width = (t, sz, bold) => [...String(t)].reduce((a, ch) => a + (W[ch] || (/[0-9]/.test(ch) ? .556 : /[A-Z]/.test(ch) ? (bold ? .72 : .67) : /[iljtf]/.test(ch) ? .28 : /[mw]/.test(ch) ? .83 : .53)), 0) * sz;
  let c = "";
  const T = (x, y, sz, t, o = {}) => { t = String(t); if (o.right) x -= width(t, sz, o.bold); c += `${o.gray ? "0.42 0.42 0.46 rg" : "0.09 0.09 0.11 rg"} BT /${o.bold ? "F2" : "F1"} ${sz} Tf ${x.toFixed(1)} ${y} Td (${clean(t)}) Tj ET\n`; };
  const L = (y, g = 0.85, w = 0.8) => c += `${g} G ${w} w 54 ${y} m 558 ${y} l S\n`;
  const due = invDays(v) ? fshort(addD(v.date, invDays(v))) + ", " + addD(v.date, invDays(v)).slice(0, 4) : "On receipt";
  T(54, 728, 22, v.from || s.business || s.name, { bold: true });
  T(54, 710, 10, [s.email, s.phone].filter(Boolean).join("  -  "), { gray: true });
  T(558, 728, 24, "INVOICE", { bold: true, right: true });
  T(558, 708, 10, "Invoice #" + v.number, { right: true });
  T(558, 694, 10, "Date: " + fshort(v.date) + ", " + v.date.slice(0, 4), { right: true, gray: true });
  T(558, 680, 10, "Due: " + due, { right: true, gray: true });
  T(54, 640, 9, "BILL TO", { gray: true, bold: true });
  T(54, 624, 13, v.to.name, { bold: true });
  let y = 609;
  if (v.to.contact) { T(54, y, 10, "Attn: " + v.to.contact); y -= 14; }
  if (v.to.email) { T(54, y, 10, v.to.email, { gray: true }); y -= 14; }
  y = Math.min(y, 572) - 14;
  T(54, y, 9, "DESCRIPTION", { gray: true, bold: true }); T(400, y, 9, "QTY", { gray: true, bold: true, right: true }); T(480, y, 9, "RATE", { gray: true, bold: true, right: true }); T(558, y, 9, "AMOUNT", { gray: true, bold: true, right: true });
  y -= 8; L(y); y -= 18;
  v.items.forEach(x => {
    let d = String(x.desc || ""); while (d.length && width(d, 11) > 320) d = d.slice(0, -1);
    T(54, y, 11, d + (d !== String(x.desc || "") ? "..." : "")); T(400, y, 11, x.qty, { right: true }); T(480, y, 11, money(x.rate), { right: true }); T(558, y, 11, money((+x.qty || 0) * (+x.rate || 0)), { right: true });
    y -= 22;
  });
  L(y + 8); y -= 12;
  const tot = invTotal(v);
  if (v.paid) { T(480, y, 11, "Subtotal", { right: true, gray: true }); T(558, y, 11, money(tot), { right: true }); y -= 18; T(480, y, 11, "Already paid", { right: true, gray: true }); T(558, y, 11, "-" + money(v.paid), { right: true }); y -= 22; }
  T(480, y, 14, "Total due", { right: true, bold: true }); T(558, y, 14, money(tot - v.paid), { right: true, bold: true });
  y -= 44;
  const ways = [s.venmo && "Venmo: " + s.venmo, s.zelle && "Zelle: " + s.zelle, s.checkTo && "Check payable to: " + s.checkTo].filter(Boolean);
  if (ways.length) { T(54, y, 9, "HOW TO PAY", { gray: true, bold: true }); y -= 16; ways.forEach(w => { T(54, y, 11, w); y -= 15; }); y -= 10; }
  if (v.notes) { T(54, y, 9, "NOTE", { gray: true, bold: true }); y -= 16; String(v.notes).split(/\n/).forEach(line => { T(54, y, 11, line); y -= 15; }); }
  T(54, 60, 10, "Thank you!", { gray: true });
  const objs = ["<< /Type /Catalog /Pages 2 0 R >>", "<< /Type /Pages /Kids [3 0 R] /Count 1 >>",
    "<< /Type /Page /Parent 2 0 R /MediaBox [0 0 612 792] /Resources << /Font << /F1 4 0 R /F2 5 0 R >> >> /Contents 6 0 R >>",
    "<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica /Encoding /WinAnsiEncoding >>", "<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica-Bold /Encoding /WinAnsiEncoding >>",
    `<< /Length ${c.length} >>\nstream\n${c}endstream`];
  let out = "%PDF-1.4\n"; const offs = [];
  objs.forEach((o, i) => { offs.push(out.length); out += `${i + 1} 0 obj\n${o}\nendobj\n`; });
  const xref = out.length;
  out += `xref\n0 ${objs.length + 1}\n0000000000 65535 f \n` + offs.map(o => String(o).padStart(10, "0") + " 00000 n \n").join("") + `trailer\n<< /Size ${objs.length + 1} /Root 1 0 R >>\nstartxref\n${xref}\n%%EOF`;
  return new TextEncoder().encode(out);
}
