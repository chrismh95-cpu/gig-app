// Several clients at once: one box each, everything you know about them with commas, Next jumps to the next box.
// The free rules in logic/read.ts say what's what; the AI is only offered for the lines they can't call, and for photos
// and files. Used by the startup and by People, "Add a few at once". What was typed stays on the client (c.raw).
let QB = null; // { rows: [{ txt, id?, read: pieces you or the AI settled, done, was }], live: save on leaving a box }
const qbKey = r => r.txt.trim() + "|" + JSON.stringify(r.read);
const qbRead = r => readClient(r.txt, r.read);
function qbOpen(rows, live) {
  QB = { rows: rows.map(r => { const x = { read: [], ...r }; if (x.id) x.done = qbKey(x); return x; }), live };
  QB.rows.push({ txt: "", read: [] }); $("#qb_rows").innerHTML = QB.rows.map((_, i) => qbRow(i)).join(""); document.querySelectorAll("#qb_rows textarea").forEach(qbFit); qbFoot();
}
function qbRow(i) {
  return `<div class="qb"><textarea id="qb_${i}" class="in" rows="2" autocapitalize="words" autocomplete="off" autocorrect="off" enterkeyhint="next" placeholder="${i ? "The next one" : "Bob Jones, 555 5555, Basecamp Pizza, bob@email.com"}" aria-label="Client ${i + 1}" oninput="QB.rows[${i}].txt=this.value;qbFit(this)" onchange="qbLeft(${i})" onkeydown="if(event.key==='Enter'&&!event.isComposing){event.preventDefault();qbNext(${i})}">${esc(QB.rows[i].txt)}</textarea><div id="qbs_${i}">${qbSay(i)}</div></div>`;
}
// The line under a box: how it was read. A tap changes it.
function qbSay(i) {
  const r = QB.rows[i], { p, unsure } = qbRead(r); if (p.length < 2) return "";
  const main = p.find(x => x.k === "client" || x.k === "both"), of = k => p.filter(x => x.k === k).map(x => nameCase(x.t)).join(", "), n = k => p.filter(x => x.k === k).length;
  const bits = [["Client", main ? nameCase(main.t) : ""], ["Contact", of("person")], ["Venue", [main && main.k === "both" ? "same" : "", of("venue")].filter(Boolean).join(", ")]].filter(b => b[1]).map(b => `${b[0]}: <b>${esc(b[1])}</b>`);
  const more = [n("phone") && plural(n("phone"), "phone"), n("email") && plural(n("email"), "email"), n("address") && "address", n("note") && "note"].filter(Boolean).join(", ");
  return `<button type="button" class="qb-s${unsure ? " ask" : ""}" onclick="qbFix(${i})"><span class="grow">${unsure ? "Did I get this right? " : ""}${bits.join(". ")}${more ? `. Plus ${more}` : ""}</span><span class="lnk" style="padding:0">Change</span></button>`;
}
// The box grows with what's in it (iPhones that can't do that on their own get it from here), so nothing is ever cut off.
function qbFit(e) { if (CSS.supports("field-sizing", "content")) return; e.style.height = "auto"; e.style.height = e.scrollHeight + "px"; }
function qbDraw(i) { const e = $("#qbs_" + i); if (e) e.innerHTML = qbSay(i); qbFoot(); }
function qbFoot() {
  const open = QB.rows.filter(r => r.txt.trim() && qbRead(r).unsure).length, b = $("#qb_ai"); if (b) b.innerHTML = open && readsOn("text") ? `<button type="button" class="btn2" style="width:100%;margin-top:12px" onclick="qbAI()">✨ Let AI sort out ${open === 1 ? "the unclear one" : `the ${open} unclear ones`}</button><p class="hint" style="margin:8px 4px 0">${READ_NOTE}</p>` : "";
  const g = $("#qb_go"); if (g) { const n = QB.rows.filter(r => r.txt.trim()).length; g.disabled = !n; g.textContent = n ? `Add ${plural(n, "client")}` : "Nothing to add yet"; } if (WZ) wizFoot();
}
function qbLeft(i) { const r = QB.rows[i], e = $("#qb_" + i); if (!r || !e) return; r.txt = e.value; if (QB.live) QB.live(); qbDraw(i); }
function qbMore() { QB.rows.push({ txt: "", read: [] }); $("#qb_rows").insertAdjacentHTML("beforeend", qbRow(QB.rows.length - 1)); }
// The keyboard's Next key. The keyboard is already up, so it goes straight into the next box.
function qbNext(i) { if (!QB.rows[i].txt.trim()) return; if (i === QB.rows.length - 1) qbMore(); $("#qb_" + (i + 1)).focus(); }
function qbFix(i) {
  const e = $("#qb_" + i); if (e) QB.rows[i].txt = e.value; const { p } = qbRead(QB.rows[i]);
  pushSheet(shead("What's what?", `<button class="back" onclick="closeTop()">Done</button>`) + `<p class="hint" style="margin:0 4px 6px">The client is whoever pays you.</p>${p.map((x, j) => field(esc(x.t), select("qf_" + j, PIECES, x.k, `onchange="qbKind(${i},${j},this.value)"`))).join("")}`);
}
function qbKind(i, j, k) {
  const r = QB.rows[i], { p } = qbRead(r), pays = x => x.k === "client" || x.k === "both";
  // Only one of them pays: the old one steps down to a contact, or stays on as the venue it was.
  if (k === "client" || k === "both") p.forEach((x, n) => { if (n !== j && pays(x)) { x.k = x.k === "both" ? "venue" : "person"; const s = $("#qf_" + n); if (s) s.value = x.k; } });
  p[j].k = k; r.read = p.map(x => ({ ...x, own: true })); if (QB.live) QB.live(); qbDraw(i);
}
// ---- Into the app ----
const qbVenue = made => n => { let v = D.venues.find(x => plain(x.name) === plain(n)); if (!v) { v = newVenue({ name: n, raw: 1 }); D.venues.push(v); if (made) made.venues.push(v.id); } return v; };
// made = the startup's list of what was added there. Safe to run again: a box that didn't change is left alone.
// r.was = the client you already had, as they were before this box added to them. A change to the box starts from there
// again, and a box that turns out to mean someone else lets go of them untouched.
const QBF = ["contacts", "venueIds", "notes", "raw", "read", "rawV", "rawN"];
const qbMain = r => { const { p } = qbRead(r); return p.find(x => x.k === "client" || x.k === "both") || p.find(x => ["person", "venue"].includes(x.k)); };
function qbBack(r, c) { const was = JSON.parse(r.was); QBF.forEach(k => { if (k in was) c[k] = was[k]; else delete c[k]; }); }
function qbDrop(r, made) {
  const c = r.id && client(r.id), old = c && c.rawV || []; if (!c) { r.id = null; r.done = ""; return; }
  if (r.was) qbBack(r, c); else if (made && !D.gigs.some(g => g.clientId === c.id)) { D.clients = D.clients.filter(x => x !== c); made.clients = made.clients.filter(x => x !== c.id); } else return;
  r.id = null; r.done = ""; delete r.was; qbTidy(old, made);
}
function qbSave(made) {
  let n = 0;
  QB.rows.forEach(r => {
    const txt = r.txt.trim(); if (r.id && !client(r.id)) { r.id = null; r.done = ""; delete r.was; }
    if (!txt) return qbDrop(r, made); if (r.done === qbKey(r)) return;
    const { p } = qbRead(r), main = qbMain(r); if (!main) return;
    let c = r.id && client(r.id); const other = D.clients.find(x => x !== c && plain(x.name) === plain(main.t));
    if (c && (r.was ? plain(c.name) !== plain(main.t) : other)) { qbDrop(r, made); c = r.id && client(r.id); }
    if (!c) {
      c = other;
      if (c) r.was = JSON.stringify(Object.fromEntries(QBF.filter(k => k in c).map(k => [k, c[k]])));   // already yours: the new facts are added to it
      else { c = { id: "c_" + uid(), name: "", kind: "", city: "", contacts: [], notes: "", autoInvoice: false }; D.clients.push(c); if (made) made.clients.push(c.id); n++; }
      r.id = c.id;
    }
    const old = c.rawV || [];
    if (r.was) { qbBack(r, c); (c.contacts || []).forEach(k => delete k.raw); c.rawV = []; c.rawN = ""; c.raw = [c.raw, txt].filter(Boolean).join("\n"); }
    else c.raw = c.raw || c.name || txt;
    fileClient(c, p, nameCase, qbVenue(made), !!r.was); if (!r.was) { c.raw = txt; c.read = r.read; }
    qbTidy(old.filter(v => !c.venueIds.includes(v)), made); r.done = qbKey(r);
  });
  return n;
}
// A place that only existed because of an earlier version of the line goes again.
function qbTidy(ids, made) { ids.forEach(id => { const v = venue(id); if (!v || !v.raw || D.gigs.some(g => g.venueId === id) || D.clients.some(c => (c.venueIds || []).includes(id))) return; D.venues = D.venues.filter(x => x !== v); if (made) made.venues = made.venues.filter(x => x !== id); }); }

// ---- The pop-up on People ----
let QBD = null;   // what was typed here before going off to make an account: it's put back after
function qbHold() { if ($("#qb_rows") && !WZ) QBD = QB.rows.filter(r => r.txt.trim()).map(r => ({ txt: r.txt, read: r.read })); pushSheet(); const o = layers().at(-1); accountSheet("up"); o.dismiss = () => QBD = null; }
// Signing in lands here once it's known what's switched on: the photo button turns up without starting over.
function qbSigned() { const e = $("#qb_rd"); if (e) { e.innerHTML = readBtn("clients"); qbFoot(); } else if (QBD && !$("#sheet").innerHTML) quickClients(); }
function quickClients() {
  const n = val("c_name"); if (n && !QBD) QBD = [{ txt: n }];   // a name already typed in New client comes along
  openSheet(shead("Add a few clients") + pickySays("One client per box. Put in whatever you know, with commas between. I'll sort out what's what.", "hi") +
    `<div id="qb_rows" style="margin-top:12px"></div><button type="button" class="lnk" onclick="qbMore()">+ Another client</button><div id="qb_ai"></div><div id="qb_rd">${readBtn("clients")}</div><button class="btn sbtn" data-keep="clients" id="qb_go" onclick="quickSave()"></button>`);
  qbOpen(QBD || []); QBD = null; $("#sheet .ov:last-child").addEventListener("input", qbFoot);
}
// Left with clients in the boxes: they're added. Ones the AI read off a photo are asked about first: you check those yourself.
async function qbLeave() { if (!QB.found || await ask(`Add ${$("#qb_go").textContent.replace(/^Add /, "these ")}?`, "They came from your photo or file.", { yes: "Add them", no: "Don't add", must: true })) quickSave(); else closeTop(); }
function quickSave() { document.querySelectorAll("#qb_rows textarea").forEach((e, i) => QB.rows[i].txt = e.value); const no = QB.rows.findIndex(r => r.txt.trim() && !qbMain(r)); if (no >= 0) { $("#qb_" + no).scrollIntoView({ block: "center" }); return toast("Who is that? Add a name to that box"); }
  const all = QB.rows.filter(r => r.txt.trim()).length, n = qbSave(); closeSheet(); save(); toast(`${plural(n, "client")} added${all > n ? `, ${all - n} updated` : ""}`); }

// ---- The AI: unclear lines, photos and files ----
const readsOn = k => signedIn() && !PREVIEW && !!(SYNC.reads && SYNC.reads[k]);
const READ_NOTE = "This goes to Claude, made by a company called Anthropic, to be read. You check it before anything is saved.";
const readBtn = kind => readsOn("files") ? `<label class="btn2" style="width:100%;margin-top:12px;cursor:pointer">Read them from a photo or file<input type="file" multiple accept="image/*,application/pdf,.txt,.csv,.vcf${kind === "gigs" ? ",.ics" : ""}" class="vh" onchange="readFiles('${kind}',[...this.files]);this.value=''"></label><p class="hint" style="margin:8px 4px 0">A page of your notebook, a contact list, a PDF. ${READ_NOTE}</p>`
  : signedIn() || PREVIEW ? "" : `<p class="hint" style="margin:12px 4px 0">Got them on paper? With an account, AI can read a photo of your list. <button type="button" class="lnk" style="padding:6px 0" onclick="qbHold()">Create account</button></p>`;
// What the AI said about one client, as pieces. Commas inside a piece would split it again, so they go.
function aiPieces(c) {
  const own = (t, k, x) => ({ t: String(t).replace(/[,;\n]+/g, " ").replace(/\s+/g, " ").trim(), k, own: true, ...x }), same = (a, b) => plain(a) === plain(b), here = c.venues.find(v => same(v.name, c.name)), p = [own(c.name, here ? "both" : "client")];
  if (here && here.address) p.push(own(here.address, "address"));
  c.contacts.forEach(k => { if (k.name && !(c.contacts.length === 1 && same(k.name, c.name))) p.push(own(k.name, "person", k.role ? { role: k.role } : {})); k.phones.forEach(x => p.push(own(x, "phone"))); k.emails.forEach(x => p.push(own(x, "email"))); });
  c.venues.filter(v => v !== here).forEach(v => { p.push(own(v.name, "venue")); if (v.address) p.push(own(v.address, "address")); });
  if (c.notes) p.push(own(c.notes, "note")); return p.filter(x => x.t);
}
async function readAI(kind, body, words) {
  if (AIBUSY) return null; AIBUSY = true; busy(true, words);
  try { return await api("/api/ai/read", { method: "POST", body: { kind, today: today(), ...body } }); }
  catch (e) { ask("That didn't work", e.message, { no: "" }); return null; }
  finally { AIBUSY = false; busy(false); }
}
async function qbAI() {
  document.querySelectorAll("#qb_rows textarea").forEach((e, i) => QB.rows[i].txt = e.value);
  const q = QB, r = await readAI("clients", { lines: q.rows.map(x => x.txt.trim() && qbRead(x).unsure ? x.txt.trim() : "") }, "AI is sorting out who's who…"); if (!r || QB !== q) return;
  r.clients.forEach(c => { const x = q.rows[c.line - 1]; if (x && x.txt.trim() && !x.ai) { x.ai = true; x.read = aiPieces(c); } });
  // Anything it left out counts as looked at: the free reading stands and you can still change it.
  q.rows.forEach((x, i) => { if (!x.txt.trim()) return; const y = qbRead(x); if (y.unsure) x.read = y.p.map(z => ({ ...z, own: true })); delete x.ai; qbDraw(i); }); if (q.live) q.live();
}
// A photo is shrunk on the phone first: quicker to send, cheaper to read, still sharp enough for handwriting.
const readB64 = f => new Promise((ok, no) => { const r = new FileReader(); r.onload = () => ok(String(r.result).split(",")[1]); r.onerror = no; r.readAsDataURL(f); });
async function readPhoto(f) {
  const u = URL.createObjectURL(f);
  try { const i = new Image(); i.src = u; await i.decode(); const s = Math.min(1, 1800 / Math.max(i.naturalWidth, i.naturalHeight)), c = document.createElement("canvas"); c.width = Math.round(i.naturalWidth * s); c.height = Math.round(i.naturalHeight * s); const g = c.getContext("2d"); g.fillStyle = "#fff"; g.fillRect(0, 0, c.width, c.height); g.drawImage(i, 0, 0, c.width, c.height); return { type: "image/jpeg", data: c.toDataURL("image/jpeg", .82).split(",")[1] }; }
  finally { URL.revokeObjectURL(u); }
}
// Contact cards from the phone say what's what themselves: no AI.
function readCards(t) {
  const un = s => s.replace(/\\n/gi, " ").replace(/\\(.)/g, "$1").replace(/[,;]+/g, " ").replace(/\s+/g, " ").trim(), own = (t, k) => ({ t, k, own: true });
  return t.replace(/\r\n?/g, "\n").replace(/\n[ \t]/g, "").split(/^END:VCARD.*$/mi).map(c => {
    const all = k => [...c.matchAll(new RegExp(`^(?:item\\d+\\.)?${k}(?:;[^:\\n]*)?:(.+)$`, "gmi"))].map(m => un(m[1])).filter(Boolean), who = all("FN")[0] || "", org = all("ORG")[0] || "", name = org || who; if (!name) return null;
    return [own(name, "client"), ...(org && who && plain(org) !== plain(who) ? [own(who, "person")] : []), ...all("TEL").map(x => own(x, "phone")), ...all("EMAIL").map(x => own(x, "email"))];
  }).filter(Boolean);
}
async function readFiles(kind, fs) {
  if (!fs.length) return; if (fs.length > 4) return ask("Four at a time", "Pick up to four photos or files, then do the next ones.", { no: "" });
  const files = [], cards = []; let text = "";
  for (const f of fs) {
    const pic = /^image\//.test(f.type) || /\.(jpe?g|png|heic|heif|webp|gif)$/i.test(f.name), t = /^text\//.test(f.type) || /\.(txt|csv|vcf|ics)$/i.test(f.name);
    try {
      if (/\.ics$/i.test(f.name) && kind === "gigs") return importICS(f);
      if (pic) files.push(await readPhoto(f)); else if (/\.pdf$/i.test(f.name) || f.type === "application/pdf") { if (f.size > 4e6) return ask("That PDF is too big", "Send just the pages with the list on them.", { no: "" }); files.push({ type: "application/pdf", data: await readB64(f) }); }
      else if (t) { const s = await f.text(); if (/^BEGIN:VCARD/mi.test(s)) cards.push(...readCards(s)); else text += s + "\n"; }
      else return ask("I can't read that kind of file", "Photos, PDFs, contact cards and plain text work. For a Word or Excel file, save it as a PDF first.", { no: "" });
    } catch (e) { return ask("I couldn't open that one", "Try taking a new photo of it, or save it as a PDF.", { no: "" }); }
  }
  if (text.length > 40000) return ask("That's a lot at once", "Split the file in two or three parts and do them one at a time.", { no: "" });
  const q = QB, r = files.length || text.trim() ? await readAI(kind, { files, text }, kind === "gigs" ? "AI is reading your gigs…" : "AI is reading your clients…") : { clients: [], gigs: [] }; if (!r) return;
  if (kind === "gigs") return readGigs(r);
  const found = [...cards, ...r.clients.map(aiPieces)]; if (!found.length) return ask("No clients in there", "I couldn't find anyone who books music. A sharper photo might help.", { no: "" });
  if (QB !== q || !$("#qb_rows")) return;
  const keep = q.rows.filter(x => x.txt.trim()); qbOpen([...keep, ...found.map(p => ({ txt: p.map(x => x.t).join(", "), read: p }))], q.live); QB.found = true; toast(`${plural(found.length, "client")} found. Check them, then add.`);
}
// Gigs read from a page go through the same check-and-fill-in steps as a calendar. They get no calendar key, so a calendar
// linked later finds them as gigs you typed in, not as something it owns.
function readGigs(r) {
  const evs = r.gigs.map((g, i) => ({ key: "read|" + i, uid: "read|" + i, src: "read", title: nameCase(g.title), date: g.date, start: g.start, end: g.end, location: [nameCase(g.place), g.address].filter(Boolean).join(", "), desc: g.notes, pay: g.pay }));
  if (!evs.length) return ask("No gigs in there", r.unreadable ? "I found some, but couldn't make out the dates." : "I couldn't find a gig with a date. A sharper photo might help.", { no: "" });
  evs.forEach(e => e.have = D.gigs.some(g => g.date === e.date && plain(g.title) === plain(e.title) && (!e.start || g.start === e.start)));
  IMP = { evs, q: "", range: "all", filter: "all", qs: [], ai: true, sel: new Set(evs.filter(e => !e.have).map(e => e.key)) }; impSheet();
  if (r.unreadable) ask(`${plural(r.unreadable, "gig")} left out`, "I couldn't make out the date. Add those by hand.", { no: "" });
}
