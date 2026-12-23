// "Tonight" (rival A): what every page of it shares. The one next step of a gig, answering it in one tap with an Undo,
// the month in words, and nudging someone who owes you. Rules: src/rivals/README.md.
const RA = { settled: {}, undo: null, at: "" };
const ra_simple = () => D.settings.level === "simple";
const ra_now = () => { const d = new Date(); return String(d.getHours()).padStart(2, "0") + ":" + String(d.getMinutes()).padStart(2, "0"); };
// Has it been played? Yesterday and before, or today once it's over.
// With no end time, a gig today counts as played four hours after it starts (never at the minute it starts).
const ra_played = g => { const t = today(); if (g.date !== t) return g.date < t; if (g.end) return !(g.start && g.end < g.start) && g.end <= ra_now(); if (!g.start) return false; const h = +g.start.slice(0, 2) + 4; return h < 24 && String(h).padStart(2, "0") + g.start.slice(2) <= ra_now(); };
const ra_left = g => ["booked", "invoiced"].includes(g.status) && (+g.pay || 0) > 0 && ra_played(g) ? Math.max(0, +g.pay - paidTotal(g)) : 0;
// The one question a gig asks, if any.
function ra_step(g) {
  if (RA.settled[g.id]) { if (g.status === RA.st) return "settled"; RA.settled = {}; RA.undo = null; ra_barOff(); }   // changed since (status row, another payment): the "done" line and its Undo no longer hold
  if (g.status === "inquiry") return "lock";
  return ra_left(g) > 0 ? "paid" : "";
}
const ra_b = (fn, l, cls = "btn2") => `<button type="button" class="${cls}" onclick="${fn}">${l}</button>`;
// The question itself, with its answers. dark = on the gig's own dark card.
function ra_ask(g) {
  const k = ra_step(g), id = g.id; if (!k) return "";
  if (k === "settled") return `<div class="ra-q done"><span>${ICON.check} ${esc(RA.settled[id])}</span><button type="button" class="chip" onclick="ra_undo()">Undo</button></div>`;
  if (k === "lock") return ra_played(g) ? `<div class="ra-q"><b>Did you play it?</b><div>${ra_b(`ra_set('${id}','booked','Played')`, "Yes")}${ra_b(`ra_set('${id}','cancelled','Not played')`, "No")}</div></div>`
    : `<div class="ra-q"><b>Is it a yes?</b><div>${ra_b(`ra_set('${id}','booked','Booked')`, "Book it")}${ra_b(`ra_set('${id}','cancelled','Turned down')`, "Turn it down", "lnk ra-no")}</div></div>`;
  return `<div class="ra-q"><b>Paid?</b><div>${["Cash", "Venmo", "Check"].map(m => ra_b(`ra_pay('${id}','${m}')`, m)).join("")}${ra_b(`ra_notyet('${id}')`, "Not yet", "lnk ra-no")}</div></div>`;
}
// ---- One tap, and a way back ----
function ra_keep(g) { RA.undo = { id: g.id, was: JSON.stringify(g) }; }
function ra_pay(id, method) {
  const g = gig(id), bal = Math.max(0, +g.pay - paidTotal(g)); ra_keep(g);
  g.payments = [...(g.payments || []), { amount: bal, method, date: today(), note: "" }]; g.status = "paid";
  ra_done(id, `${money(bal)} paid, ${{ Cash: "in cash", Venmo: "by Venmo", Check: "by check" }[method] || method}`);
}
function ra_set(id, s, word) { const g = gig(id); ra_keep(g); g.status = s; ra_done(id, word); }
// The card stays where it is and says what happened, until you go to another page.
function ra_done(id, word) {
  RA.settled = { [id]: word }; RA.at = ra_here(); RA.st = gig(id).status; closeSheet(); save(); if (!document.querySelector("#app .ra-q.done")) ra_bar(word);
}
function ra_undo() {
  const u = RA.undo; if (!u) return; const i = D.gigs.findIndex(g => g.id === u.id);
  if (i >= 0) { const was = JSON.parse(u.was); D.gigs[i].status = was.status; D.gigs[i].payments = was.payments || []; } RA.undo = null;   /* only what the tap changed: tips or notes added since stay */ RA.settled = {}; ra_barOff(); save(); toast("Undone");
}
const ra_barOff = () => document.querySelectorAll(".ra-bar").forEach(x => x.remove());
function ra_bar(word) {
  ra_barOff(); document.querySelectorAll(".toast").forEach(x => x.remove());
  const e = document.createElement("div"); e.className = "toast ra-bar"; e.setAttribute("role", "status");
  e.innerHTML = `<span>${esc(word)}</span><button type="button" class="btn2 sm" onclick="ra_undo()">Undo</button>`; document.body.appendChild(e);
  setTimeout(() => e.remove(), 6000);
}
const ra_here = () => { const t = nav.stack[nav.stack.length - 1]; return nav.tab + (t ? "/" + t.view + "/" + (t.id || "") : ""); };
VHOOKS.push(() => { if (Object.keys(RA.settled).length && RA.at !== ra_here()) { RA.settled = {}; } });
// ---- Not paid yet: what you can do about it ----
function ra_notyet(id) {
  const g = gig(id), c = client(g.clientId), row = (fn, t, s) => `<button class="row" onclick="${fn}"><div class="grow"><div class="t1">${t}</div>${s ? `<div class="t2">${s}</div>` : ""}</div>${ICON.chev}</button>`;
  pushSheet(shead(`${money(ra_left(g))} for ${esc(g.title)}`) + `<div class="card">` +
    row(`ra_nudge('${id}')`, `Nudge ${c ? esc(c.name) : "them"}`, g.nudged ? `Last nudge ${fshort(g.nudged)}` : "The words are ready, you press send") +
    row(`payForm('${id}')`, "Paid another way", "Zelle, part of it, another day") +
    (shows("invoices") ? row(`quickInvoice('${id}')`, g.invoice && g.invoice.sentAt ? "Send the invoice again" : "Send an invoice", "") : "") + `</div>`);
}
// The ready-made words. Friendly on purpose; you can change them before they go anywhere.
function ra_words(g) {
  const c = client(g.clientId), k = c && billTo(c), how = payHow();
  return `Hi${k && k.name ? " " + k.name.split(" ")[0] : ""}! Thanks again for having ${g.act && g.act !== "solo" ? "us" : "me"} ${g.date > addD(today(), -7) ? ra_DOW[pd(g.date).getDay()] : "on " + fshort(g.date)}. Quick nudge about the ${money(ra_left(g) || owed(g))} for ${g.title}.${how ? " " + how + " works great." : ""} Thanks so much!`;
}
const ra_DOW = ["Sunday", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"];
let RA_N = null;   // { gid | cid, phone, email, subject }
function ra_nudge(id) {
  const g = gig(id), c = client(g.clientId), k = c && billTo(c);
  ra_message(`Nudge ${k && k.name ? k.name.split(" ")[0] : c ? c.name : "them"}`, ra_words(g), { gid: id, phone: k ? phonesOf(k)[0] || "" : "", email: c ? invEmailsFor(c)[0] || "" : "", subject: `${g.title}, ${fshort(g.date)}` });
}
function ra_hello(cid) {
  const c = client(cid), k = primary(c) || { name: "" }, due = campDue(cid, stats(cid), today());
  const words = k.name ? hiText(c, k, due && due.camp) : `Hi! Hope things are good at ${c.name}. Want to get some dates on the calendar?`;
  ra_message(`Say hi to ${k.name ? k.name.split(" ")[0] : c.name}`, words, { cid, phone: k.name ? phonesOf(k)[0] || "" : "", email: mailFor(c)[0] || "", subject: "Some dates?" });
}
function ra_message(title, words, o) {
  RA_N = o;
  pushSheet(shead(esc(title)) + `<label class="f" style="margin-top:0"><span>The message</span><textarea id="ra_msg_note" rows="5">${esc(words)}</textarea></label>` +
    `<div class="ra-send">${o.phone ? ra_b("ra_send('sms')", `${ICON.msg} Open in Messages`, "btn") : ""}${o.email ? ra_b("ra_send('mail')", `${ICON.mail} Open in Mail`, o.phone ? "btn2" : "btn") : ""}${!o.phone && !o.email ? ra_b("ra_send(navigator.share?'share':'sms')", `${ICON.msg} Open in Messages`, "btn") : ""}${ra_b("ra_send('copy')", "Copy the words")}</div>` +
    `<p class="hint" style="margin:12px 4px 0;text-align:center">Nothing goes out until you press send there.</p>`);
}
function ra_send(kind) {
  const o = RA_N, words = $("#ra_msg_note").value.trim(); if (!words) return toast("There are no words in it yet");
  handOff(kind, kind === "mail" ? o.email : o.phone, words, o.subject);
  const g = o.gid && gig(o.gid), c = o.cid && client(o.cid); if (g) g.nudged = today(); if (c) c.reached = today();
  closeSheet(); save(); if (kind !== "copy") toast(kind === "mail" ? "Opening Mail" : "Opening Messages");
}
// ---- The month, in words ----
const ra_m = (ym, n = 0) => { const [y, m] = ym.split("-").map(Number); return iso(new Date(y, m - 1 + n, 1, 12)).slice(0, 7); };
const ra_mn = ym => MONTHS[+ym.slice(5) - 1];
function ra_month(ym = today().slice(0, 7), gs = VG()) {
  const sum = l => Math.round(l.reduce((a, g) => a + takeHome(g), 0)), of = m => gs.filter(g => counts(g) && g.date.slice(0, 7) === m), l = of(ym), was = of(ra_m(ym, -1));
  const left = l.filter(g => !ra_played(g)), done = l.filter(ra_played);
  return { ym, n: l.length, left: left.length, so: sum(done), come: sum(left), last: sum(was), lastN: was.length, name: ra_mn(ym), was: ra_mn(ra_m(ym, -1)) };
}
// Is it ahead of last month? One plain sentence ("" when there's no money written down to compare).
function ra_versus(m) {
  if (!m.last || !(m.so + m.come)) return "";
  const d = m.so - m.last, all = m.so + m.come - m.last;
  return d > 0 ? `${m.name} already beat ${m.was} by ${money(d)}` : d === 0 ? `${m.name} is even with ${m.was}` : m.come && all >= 0 ? `${m.name} will ${all ? `beat ${m.was} by ${money(all)}` : `match ${m.was}`}` : `${m.name} is ${money(-(m.come ? all : d))} short of ${m.was}`;
}
// ---- The gig itself, big enough to read at arm's length ----
const ra_t = t => { const [h, ap] = ftime(t).split(" "); return `${h}${ap ? `<small>${ap}</small>` : ""}`; };
function ra_day(g) {
  const d = diff(g.date, today()), late = g.start && g.start >= "16:00";
  return d === 0 ? (late ? "Tonight" : "Today") : d === 1 ? (late ? "Tomorrow Night" : "Tomorrow") : d === -1 ? (late ? "Last Night" : "Yesterday") : ra_DOW[pd(g.date).getDay()];
}
const ra_date = g => { const d = diff(g.date, today()), y = g.date.slice(0, 4) !== today().slice(0, 4) ? ", " + g.date.slice(0, 4) : ""; return `${MONTHS[+g.date.slice(5, 7) - 1]} ${+g.date.slice(8)}${y}${Math.abs(d) > 1 ? ", " + relDays(g.date).toLowerCase() : ""}`; };
const ra_where = g => venueLabel(g) || "";
const ra_dir = g => { const to = addressOf(g) || venueLabel(g); return to ? `<a class="btn2" href="https://maps.apple.com/?daddr=${encodeURIComponent(to)}&dirflg=d" target="_blank" rel="noopener">${ICON.pin} Directions</a>` : ""; };
const ra_mc = g => MPAL[+g.date.slice(5, 7) - 1][0];
