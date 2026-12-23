// Version C: turning things off and back on (one list, in Options), and a More tab without what's off.
// Two kinds of "off": a part of the app (Coach, expenses…) and a question the queue asks. Nothing is ever deleted.
const rc_flag = (k, l, s) => ({ k, l, s, off: () => trackOff(k), set: v => trackSet(k, v) });
const RC_TRACK = () => [
  ...(rc_simple() ? [] : [rc_flag("expenses", "Expenses", "Gas, gear, miles"), rc_flag("invoices", "Invoices", "Sending them and keeping track"), rc_flag("flyers", "Flyers", "A picture to post for a gig"), rc_flag("followups", "Check-ins", "When a client has gone quiet"),
    { k: "tiers", l: "Tiers", s: "Bronze, silver, gold, diamond", off: () => !!D.settings.tiersOff, set: v => { D.settings.tiersOff = v; save(); } }]),
  rc_flag("tips", "Tips", "On each gig"), { k: "coach", l: "Coach", s: "How to get more gigs", off: () => !!D.settings.coachOff, set: v => { D.settings.coachOff = v; save(); } },
  rc_flag("askPaid", "Asking who paid me", "And who's late"), rc_flag("askPay", "Asking what gigs pay", ""), ...(rc_simple() ? [] : [rc_flag("askClient", "Asking who the client is", ""), rc_flag("askWho", "Asking who played", "")])];
// Everything that's off or that I said "doesn't matter" to, each with the way back.
function rc_offList() {
  const out = RC_TRACK().filter(x => x.off()).map(x => ({ l: x.l, s: x.s, back: () => x.set(false) }));
  const word = { client: "the client", pay: "the pay", venue: "the place", paid: "if they paid", who: "who played", when: "the time" }, by = {};
  VG().forEach(g => Object.keys(g.skip || {}).forEach(k => { if (!word[k] || g.status === "cancelled") return; const id = k + "|" + normTitle(g.title); (by[id] = by[id] || { k, gs: [] }).gs.push(g); }));
  // Blanks that were there before anyone asked (an old import) aren't something you turned off: only what the queue marked.
  Object.values(by).filter(x => x.gs.some(g => g.said && g.said[x.k])).sort((a, b) => b.gs.length - a.gs.length).forEach(x => out.push({ l: `${rc_t(x.gs[0])}: ${word[x.k]}`, s: plural(x.gs.length, "gig"), back: () => { x.gs.forEach(g => { delete g.skip[x.k]; if (g.said) delete g.said[x.k]; if (x.k === "who" || x.k === "paid" && g.needsInfo) { g.needsInfo = true; g.got = { ...(g.got || {}), [x.k === "who" ? "paid" : "who"]: true }; } }); save(); } }));
  (D.campaigns || []).filter(x => x.kind === "never").forEach(x => (x.clientIds || []).map(client).filter(Boolean).forEach(c => out.push({ l: `Checking in with ${esc(c.name)}`, s: "", back: () => { x.clientIds = x.clientIds.filter(i => i !== c.id); if (!x.clientIds.length && x.name === "Leave Them Alone") D.campaigns = D.campaigns.filter(y => y !== x); save(); } })));
  D.clients.filter(c => c.noContact).forEach(c => out.push({ l: `A phone or email for ${esc(c.name)}`, s: "", back: () => { delete c.noContact; save(); } }));
  const ds = Object.keys(D.dismissed || {}); if (ds.length) out.push({ l: plural(ds.length, "reminder") + " you dismissed", s: "", back: () => { D.dismissed = {}; save(); } });
  return out;
}
let RC_OFF = [], RC_ON = [];
function rc_back(i) { const x = RC_OFF[i]; x.back(); toast("Back on"); }
function rc_off(i) { const x = RC_ON[i]; x.set(true); toast(`${x.l} ${/s$/.test(x.l) ? "are" : "is"} off`); }
function rc_offHTML() {
  RC_OFF = rc_offList(); RC_ON = RC_TRACK().filter(x => !x.off());
  const row = (x, i, b) => `<div class="row rc-sw"><span class="grow"><span class="t1">${x.l}</span>${x.s ? `<span class="t2">${x.s}</span>` : ""}</span>${b(i)}</div>`;
  return `<div id="o_off">${RC_OFF.length ? sec("Turned off", RC_OFF.length) + `<div class="card">${capList("rcoff", RC_OFF.map((x, i) => row(x, i, n => `<button class="btn sm" onclick="rc_back(${n})" aria-label="Turn ${x.l.replace(/"/g, "")} back on">Turn back on</button>`)), "", { n: 8 })}</div>` : ""}</div>
    <div id="o_on">${sec("Don't need it? Turn it off")}<div class="card">${RC_ON.map((x, i) => row(x, i, n => `<button class="btn2 sm" onclick="rc_off(${n})" aria-label="Turn off ${x.l}">Turn off</button>`)).join("")}</div><p class="hint" style="margin:8px 6px 0">Nothing gets deleted. It all comes back when you turn it on.</p></div>`;
}
const rc_oldOptions = VIEWS.options;
function rc_options() {
  const h = rc_oldOptions(), i = h.indexOf('<div id="o_look">'), note = "Your pick is saved; for now both show everything.";
  return h.slice(0, i) + rc_offHTML() + h.slice(i).replace("Drummer Mode is for those who need things a little more… simple. " + note, "Drummer Mode is for those who need things a little more… simple: when, where and the pay. Manager Mode has all of it. Switch any time, nothing is lost.");
}
const rc_oldMore = VIEWS.more;
function rc_more() {
  const s = D.settings, L = rc_left("all"), n = rc_lines(L).length, off = rc_offList().length;
  const mt = (k, l, sub, c, cls = "") => `<button class="mtab mt-${k}${cls}" onclick="tab('${k}')"><span class="mt-i"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${MT_ICON[k]}</svg>${c ? `<b class="cnt">${c}</b>` : ""}</span><span class="mt-w"><span class="t1">${l}</span><span class="t2">${sub}</span></span></button>`;
  const fl = shows("marketing") && !trackOff("flyers"), fu = rc_followUps(), q = fu ? rc_quiet().length : 0;
  return night(`<div class="top"><h1>More</h1></div>`) + `<div class="mtabs">${mt("admin", "Needs you", n ? "One question at a time" : "All caught up", n)}${mt("profile", "Profile", "You and how you get paid")}${fu ? mt("marketing", "Follow-up", q ? `${plural(q, "client")} gone quiet` : "Clients to check in with") : ""}${fl ? mt("flyers", "Flyers", "Post your next gig") : ""}
    ${mt("options", "Options", off ? `Turn things off or on, ${off} off now` : "Turn things off or on, dark mode", 0, " slim")}${mt("settings", "Settings", "Sign-in, calendar, your data", 0, " slim")}${s.coachOff ? "" : `<button class="mtab wide" onclick="tab('coach')">${picky("hi", 46, true)}<span class="grow"><span class="t1" style="display:block">Coach</span><span class="t2" style="display:block">How to get more gigs</span></span></button>`}</div>
    <p class="hint" style="text-align:center;margin-top:20px">Gig App ${PREVIEW ? "preview, stays on" : "draft"} ${VERSION}</p>`;
}
// Follow-up: who has gone quiet, each one a question. The schedules and the lead sources stay under it.
const rc_oldFollow = VIEWS.marketing;
function rc_follow() {
  const l = rc_quiet(), h = rc_oldFollow(), i = h.indexOf('<div id="mk_need">'), j = h.indexOf('<div id="mk_best">'), t = today();
  const rows = l.map(({ c, s, due }) => `<button class="row" onclick="rc_hiOpen('${c.id}')">${ring(c.name, s.tier)}<span class="grow" style="min-width:0"><span class="t1 ell">${esc(c.name)}</span><span class="t2">Last played ${rc_since(s.last || due.since)}</span></span>${ICON.chev}</button>`);
  // Anyone else you could say hi to: nothing booked with them, quietest first.
  const rest = D.clients.filter(c => !l.some(x => x.c.id === c.id)).map(c => ({ c, s: stats(c.id) })).filter(x => x.s.last && !x.s.next && diff(t, x.s.last) > 14 && diff(t, x.c.reached || "2000-01-01") > 14).sort((a, b) => a.s.last.localeCompare(b.s.last));
  return h.slice(0, i) + `<div id="mk_need">${sec("Gone quiet", l.length || "")}</div><div class="card">${capList("mkneed", rows, empty("Nobody has gone quiet."))}</div>` +
    (rest.length ? sec("Nothing booked with them") + `<div class="card">${capList("mkrest", rest.map(({ c, s }) => `<button class="row" onclick="rc_hiOpen('${c.id}')">${ring(c.name, s.tier)}<span class="grow" style="min-width:0"><span class="t1 ell">${esc(c.name)}</span><span class="t2">Last played ${rc_since(s.last)}</span></span>${ICON.chev}</button>`), "", { n: 4 })}</div>` : "") + h.slice(j);
}
// People in Drummer Mode: just who hires you. Everyone and everything else is still there in Manager Mode.
const rc_oldPeople = VIEWS.people;
function rc_people() {
  if (!rc_simple()) {   // Who's gone quiet sits on top of the clients: that's where you'd look for someone to call.
    const h = rc_oldPeople(), i = h.indexOf("</header>") + 9, l = ui.people === "clients" && rc_followUps() ? rc_quiet() : [];
    return !l.length ? h : h.slice(0, i) + `<div class="card rc-hush"><button class="row" id="p_quiet" onclick="${l.length === 1 ? `rc_hiOpen('${l[0].c.id}')` : "markOrigin();tab2('marketing')"}"><span class="grow" style="min-width:0"><span class="t1 ell">${l.length === 1 ? `${esc(l[0].c.name)} has gone quiet` : `${l.length} clients have gone quiet`}</span><span class="t2">${l.length === 1 ? `Last played ${rc_since(l[0].s.last || l[0].due.since)}` : "Send them a hello"}</span></span>${ICON.chev}</button></div>` + h.slice(i);
  }
  ui.people = "clients";
  return night(`<div class="top"><h1>People</h1><div style="display:flex;gap:8px;align-items:center"><button class="plus alt" aria-label="Search" onclick="searchSheet()">${ICON.search}</button><button class="plus" aria-label="Add" onclick="clientForm()">${ICON.plus}</button></div></div>`) + PEOPLE.clients();
}
// What's turned off also leaves the pages this version didn't redraw (the gig page).
VHOOKS.push(here => {
  if (!vRunning("more", "c")) return; const gone = [];
  if (here === "gig") {
    if (trackOff("tips")) document.querySelectorAll('#app .row[onclick^="tipsForm"]').forEach(e => { if (!gig(nav.stack[nav.stack.length - 1].id).tips) gone.push(e); });
    if (trackOff("expenses") || rc_simple()) { const e = $("#g_exp"); if (e) gone.push(e.closest(".card")); }
    if (rc_simple()) document.querySelectorAll('#app [onclick^="payoutForm"]').forEach(e => gone.push(e));
    if (rc_simple() || trackOff("invoices")) document.querySelectorAll('#app [onclick^="quickInvoice"]').forEach(e => gone.push(e));
  }
  if (here === "gig" && rc_simple()) {   // Drummer Mode's gig page: when, where, the pay. The rest is there in Manager Mode.
    document.querySelectorAll("#app .sec").forEach(e => { if (/^(Fun stats|Who's playing)/.test(e.textContent)) { let n = e.nextElementSibling; gone.push(e); while (n && !n.matches(".sec") && !/Delete/.test(n.textContent)) { gone.push(n); n = n.nextElementSibling; } } });
    document.querySelectorAll("#app .ghero .dl").forEach(e => { if (/^Linked/.test(e.textContent.trim())) gone.push(e); });
  }
  gone.forEach(e => e.remove());
});
// Drummer Mode has no tiers: no metal picks, no Tier sort. The amounts you set are kept.
VHOOKS.push(() => { document.documentElement.classList.toggle("rc-simple", rc_simple() && vRunning("more", "c")); });

piece("c", "people", { label: "Just clients", note: "Clients who have gone quiet sit on top; in Drummer Mode, People is only who hires you.", views: { people: rc_people } });
piece("c", "more", { label: "On and off", note: "Options starts with everything you can turn off, and everything you did, each back in one tap.", views: { more: rc_more, options: rc_options, marketing: rc_follow } });
