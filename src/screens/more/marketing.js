// Follow-up (More › Marketing; the tab key is still "marketing"): keeping the work coming. Who to check in with, your best clients, campaigns (reminder schedules, nothing is ever
// sent from here) and where clients come from. The rules are in logic/campaigns.ts.
// Check-ins are the lowest priority there is: Home only shows them when nothing else needs you; the Needs you page lists them under People.
const WEB_EMAIL = "";   // where "Need a website?" writes to. Empty = the card isn't shown.
const MONTHS = ["January", "February", "March", "April", "May", "June", "July", "August", "September", "October", "November", "December"];
const CAMP_KINDS = [["quiet", "When they've gone quiet"], ["every", "On a regular schedule"], ["year", "Once a year"], ["never", "Never, leave them alone"]];
const EVERY = [[14, "2 weeks"], [30, "month"], [60, "2 months"], [90, "3 months"], [180, "6 months"]], QUIET = [[14, "2 weeks"], [30, "1 month"], [45, "6 weeks"], [60, "2 months"], [90, "3 months"], [180, "6 months"]];
const numOpts = (l, n) => l.some(x => x[0] === +n) || !+n ? l : [...l, [+n, plural(+n, "day")]].sort((a, b) => a[0] - b[0]);
// "Quiet for 2 months, not in Nov, Dec, Jan"
function campText(x) {
  const len = (l, n) => (l.find(o => o[0] === +n) || [0, plural(+n, "day")])[1], off = (x.off || []).slice().sort((a, b) => a - b).map(m => MON[m]).join(", ");
  if (x.kind === "never") return "No reminders";
  return (x.kind === "quiet" ? "Quiet for " + len(QUIET, x.days) : x.kind === "every" ? "Every " + len(EVERY, x.days) : "Every " + MONTHS[+x.month || 0]) + (off && x.kind !== "year" ? `, not in ${off}` : "");
}
const hiText = (c, p, x) => `Hi ${p.name.split(" ")[0]}! ` + (x && x.say || `Hope things are good at ${c.name}. Want to get some dates on the calendar?`);
function marketingNeeds() {
  const t = today(), N = [];
  D.clients.forEach(c => {
    const s = stats(c.id), due = campDue(c.id, s, t); if (!due || D.dismissed[due.key]) return;
    const p = primary(c), x = due.camp, since = fshort(due.since) + (due.since.slice(0, 4) !== t.slice(0, 4) ? ", " + due.since.slice(0, 4) : "");
    const why = x.kind === "year" ? `${esc(x.name)}: it's that time of year` : (x.id ? esc(x.name) + ": " : "Steady client, ") + (x.kind === "every" ? "last in touch " : "quiet since ") + since;
    N.push({ pri: 1, urg: -diff(t, due.since), ease: 1, key: due.key, title: "Check in with " + c.name, html: `<div class="row">${ring(c.name, s.tier)}<div class="grow"><div class="t1">Check in with ${esc(c.name)}</div><div class="t2">${why}</div></div>${p && p.phone ? `<a class="btn2 sm" href="${smsHref(p.phone, hiText(c, p, x))}">Text</a>` : ""}</div>` });
  });
  return N.sort((a, b) => b.urg - a.urg);
}
// "I got in touch": the clock starts over, whatever campaign they're in.
function reachedOut(cid) { client(cid).reached = today(); closeSheet(); save(); toast("Noted. The clock starts over"); }

VIEWS.marketing = () => {
  const N = marketingNeeds(); NEEDS = {}; N.forEach(x => NEEDS[x.key] = x);
  let h = moreTop("Follow-up") + `<div id="mk_need">${sec("Needs you", N.length || "")}</div>`;
  h += `<div class="card">${capList("mkneed", N.map(needRow), empty("No one to chase. Clients show up here when their campaign says it's time."))}</div>`;
  // Your best clients: diamond, then gold.
  const best = premium();
  h += `<div id="mk_best">${sec("Premium clients", best.length ? "last 12 months" : "")}</div>`;
  h += `<div class="card">${capList("mkbest", best.map(({ c, tier, sum }) => { const x = ownCamp(c.id); return `<div class="row"><button class="row-in" onclick="openPeople('client','${c.id}')">${ring(c.name, tiersOn() ? tier : "")}<span class="grow"><span class="t1 ell">${esc(c.name)}</span><span class="t2 ell">${money(sum)} · ${tier === "diamond" ? "Diamond" : "Gold"}</span></span></button><button class="btn2 sm mk-camp" onclick="campForm('${x ? x.id : ""}','${c.id}')"${x ? ` aria-label="Campaign: ${esc(x.name)}"` : ""}>${x ? `<span class="ell">${esc(x.name)}</span>` : "+ Campaign"}</button></div>`; }), empty(`Clients with a gig from ${money(D.settings.cut.gold)} up (your take-home) land here.`))}</div>`;
  // Campaigns: yours first, then the default that covers everyone else.
  const d = campDefault(), mine = D.campaigns || [];
  h += `<div id="mk_camps">${sec("Campaigns", `<button class="back" style="padding:0" onclick="campForm()">+ New</button>`)}</div>`;
  h += `<div class="card">${mine.map(x => `<button class="row" onclick="campForm('${x.id}')"><div class="grow"><div class="t1 ell">${esc(x.name)}</div><div class="t2">${campText(x)} · ${plural((x.clientIds || []).filter(client).length, "client")}</div></div>${ICON.chev}</button>`).join("")}<button class="row" id="mk_def" onclick="campDefForm()"><div class="grow"><div class="t1">${esc(d.name)} <span class="tag">Default</span></div><div class="t2">${d.on ? `${campText(d)}, after ${+d.min || 0}+ gigs in a year. Everyone who isn't in a campaign of their own` : "Off"}</div></div>${ICON.chev}</button></div>`;
  h += `<p class="hint" style="margin:8px 6px 0">Reminders for you. The app never texts or emails anyone.</p>`;
  // Where clients come from: "Found via" on each client's page, with what they've brought in over the last 12 months.
  const src = leadSources(); LSRC = src.rows.map(x => x.k);
  h += `<div id="leads">${sec("Where clients come from", src.rows.length ? "last 12 months" : "")}</div>`;
  h += `<div class="card">${capList("mklead", src.rows.map((x, i) => { const by = x.k.startsWith("c:") && client(x.k.slice(2)); return `<button class="row" onclick="leadSheet(${i})"><div class="grow"><div class="t1 ell">${esc(by ? by.name : x.k)}</div><div class="t2">${by ? "Sent you " : ""}${plural(x.n, "client")}</div></div><b class="num">${money(Math.round(x.sum))}</b>${ICON.chev}</button>`; }), empty("Nothing yet. Add a source, then tick who came from it."), { n: 6 })}</div>`;
  h += `<button class="btn2 gomore" id="mk_lead" onclick="leadSheet()">+ Add a lead source</button>`;
  if (src.rows.length && src.blank) h += `<p class="hint" style="margin:8px 6px 0">Your take-home. ${plural(src.blank, "client")} ${src.blank === 1 ? "has" : "have"} no source yet.</p>`;
  if (WEB_EMAIL) h += `<div class="card pad mk-web"><div class="grow"><div class="t1">Need a website?</div><div class="t2">The people who made this app make those too.</div></div><a class="btn sm" href="mailto:${WEB_EMAIL}?subject=${encodeURIComponent("I need a website")}">Email us</a></div>`;
  return h;
};

// ---- Ticking clients off a list (campaigns, lead sources): 15 at a time, the ticks are kept either way ----
let PC = null;   // { ids: Set, lim, sub(c) → the small line, not: id to leave out }
const pcBox = `<div id="pc_box"></div>`;
function pcOpen(ids, sub, not = "") { const on = new Set(ids); PC = { ids: on, lim: STEP, sub, l: D.clients.filter(c => c.id !== not).sort((a, b) => on.has(b.id) - on.has(a.id) || a.name.localeCompare(b.name)) }; PC.lim = Math.max(STEP, on.size + 5); pcDraw(); }
function pcDraw() {
  const l = PC.l.slice(0, PC.lim), left = PC.l.length - l.length;
  $("#pc_box").innerHTML = `<div class="card">${l.map(c => `<label class="check"><input type="checkbox" value="${c.id}" ${PC.ids.has(c.id) ? "checked" : ""} onchange="PC.ids[this.checked?'add':'delete'](this.value)"><span class="grow"><span class="t1 ell">${esc(c.name)}</span><span class="t2 ell">${esc(PC.sub(c))}</span></span></label>`).join("") || empty("No clients yet.")}</div>${left ? `<button type="button" class="btn2 gomore" onclick="PC.lim+=${STEP};pcDraw()">Show more · ${left}</button>` : ""}`;
}

// ---- A campaign ----
let CF = null;   // { id, off: Set of months }
function campForm(id = "", cid = "") {
  const x = id ? campaign(id) : { name: cid && client(cid) ? client(cid).name : "", kind: "quiet", days: 60, month: new Date().getMonth(), off: [], clientIds: cid ? [cid] : [], say: "" }; if (!x) return;
  CF = { id, off: new Set(x.off || []) };
  pushSheet(shead(id ? "Campaign" : "New campaign") + rfield("Name", input("cp_name", x.name, 'placeholder="Patio season"'), "Give it a name") +
    field("When should I remind you?", select("cp_kind", CAMP_KINDS, x.kind, 'onchange="cpKind()"')) +
    `<div id="cp_quiet">${field("Nothing booked, and quiet for", select("cp_q", numOpts(QUIET, x.kind === "quiet" ? x.days : 60), x.kind === "quiet" ? x.days : 60))}</div>
     <div id="cp_every">${field("Every", select("cp_e", numOpts(EVERY, x.kind === "every" ? x.days : 90), x.kind === "every" ? x.days : 90))}<p class="hint" style="margin:6px 4px 0">Whether or not they have something booked.</p></div>
     <div id="cp_year">${field("Every year in", select("cp_m", MONTHS.map((m, i) => [i, m]), x.month || 0))}<p class="hint" style="margin:6px 4px 0">Pick when they plan, not when they party. Holiday bands get booked in September.</p></div>
     <div id="cp_offbox"><label class="f"><span>Months to leave them alone</span></label>${offChips()}<p class="hint" style="margin:6px 4px 0">For seasonal gigs. A patio that goes quiet in November isn't a problem until March.</p></div>
     <div id="cp_saybox">${field("What to say (optional)", `<textarea id="cp_say" rows="2" placeholder="Want to get some patio dates on the calendar?">${esc(x.say || "")}</textarea>`)}<p class="hint" style="margin:6px 4px 0">The Text button starts with this. You still press send.</p></div>` +
    `<label class="f"><span>Who's in it</span></label><p class="hint" style="margin:0 4px 8px">This is all they'll follow. The default leaves them alone.</p>${pcBox}` +
    `<button class="btn sbtn" onclick="campSave()">${id ? "Save" : "Create campaign"}</button>` + (id ? `<button class="btn2 danger" style="width:100%;margin-top:10px" onclick="campDel('${id}')">Delete campaign</button>` : ""));
  pcOpen(x.clientIds || [], c => { const o = ownCamp(c.id); return o && o.id !== id ? `In ${o.name} now` : c.kind || "Follows the default"; });
  cpKind();
}
const offChips = () => `<div class="offm">${MON.map((m, i) => `<button type="button" class="chip${CF.off.has(i) ? " on" : ""}" aria-pressed="${CF.off.has(i)}" onclick="cpOff(this,${i})">${m}</button>`).join("")}</div>`;
function cpOff(b, i) { const on = !CF.off.has(i); CF.off[on ? "add" : "delete"](i); b.classList.toggle("on", on); b.setAttribute("aria-pressed", on); }
function cpKind() { const k = val("cp_kind"), show = (id, on) => $("#" + id).hidden = !on; ["quiet", "every", "year"].forEach(x => show("cp_" + x, k === x)); show("cp_offbox", k === "quiet" || k === "every"); show("cp_saybox", k !== "never"); }
function campSave() {
  if (!checkReq()) return;
  if (CF.off.size > 11) return toast("Leave at least one month on");
  if (!PC.ids.size) return toast("Tick at least one client");
  const kind = val("cp_kind"), x = CF.id ? campaign(CF.id) : { id: "k_" + uid(), at: today() };
  Object.assign(x, { name: val("cp_name"), kind, days: +val(kind === "every" ? "cp_e" : "cp_q"), month: +val("cp_m"), off: kind === "year" || kind === "never" ? [] : [...CF.off].sort((a, b) => a - b), say: val("cp_say") });
  if (!CF.id) D.campaigns.push(x); campPut(x, [...PC.ids]);
  closeSheet(); save(); toast(CF.id ? "Saved" : "Campaign created");
}
async function campDel(id) { if (!await ask("Delete this campaign?", "Its clients go back to the default.", { yes: "Delete", danger: true })) return; D.campaigns = D.campaigns.filter(x => x.id !== id); closeSheet(); save(); }
// The default: the same rule the app always had, with its numbers yours to change.
function campDefForm() {
  const d = campDefault(); CF = { id: "", off: new Set(d.off) };
  pushSheet(shead("Steady clients") + `<p class="hint" style="margin:0 4px">For everyone who isn't in a campaign of their own and has played you at least this many times in a year.</p>` +
    `<label class="check" style="padding:8px 0 0;cursor:pointer"><span class="switch"><input type="checkbox" role="switch" id="cd_on" ${d.on ? "checked" : ""}><i></i></span><div class="grow t1">Remind me</div></label>` +
    `<div class="f2">${field("Quiet for", select("cd_days", numOpts(QUIET, d.days), d.days))}${field("Gigs in a year", input("cd_min", d.min, 'type="number" inputmode="numeric" min="1"'))}</div>` +
    `<label class="f"><span>Months to leave everyone alone</span></label>${offChips()}` +
    `<button class="btn sbtn" onclick="campDefSave()">Save</button>${D.settings.camp ? `<button class="lnk" style="display:block;margin:2px auto -8px" onclick="delete D.settings.camp;closeSheet();save();toast('Back to 2 months, 5 gigs')">Back to the original</button>` : ""}`);
}
function campDefSave() { if (CF.off.size > 11) return toast("Leave at least one month on"); D.settings.camp = { on: $("#cd_on").checked, days: +val("cd_days"), min: Math.max(1, Math.round(+val("cd_min")) || CAMP_USUAL.min), off: [...CF.off].sort((a, b) => a - b) }; closeSheet(); save(); toast("Saved"); }

// ---- Lead sources ----
const LEADS = ["Referral", "Repeat / they found me again", "Website", "Social media", "Gig listing site", "Agency", "I reached out", "Heard me at a gig", "Other"];
const leadAll = () => [...new Set([...LEADS, ...(D.settings.leads || [])])];
const leadCur = c => c.leadId && client(c.leadId) ? "c:" + c.leadId : c.lead || "";
// The "Found via" picker: sources, your own, "+ New source…", and any client who sent them.
function leadPick(id, c) {
  const cur = leadCur(c), op = ([v, l]) => `<option value="${esc(v)}"${v === cur ? " selected" : ""}>${esc(l)}</option>`, all = leadAll(), cl = D.clients.filter(x => x.id !== c.id).sort((a, b) => a.name.localeCompare(b.name));
  return `<select id="${id}" onchange="showNew('${id}_n',this.value==='__new','${id}_name')">${op(["", "Not sure"])}<option value="__new">+ New source…</option><optgroup label="Sources">${[...all, ...(cur && !cur.startsWith("c:") && !all.includes(cur) ? [cur] : [])].map(k => op([k, k])).join("")}</optgroup>${cl.length ? `<optgroup label="A client sent them">${cl.map(x => op(["c:" + x.id, x.name])).join("")}</optgroup>` : ""}</select>`;
}
const leadNew = id => `<div id="${id}_n" style="display:none">${field("New source's name", input(id + "_name", "", 'placeholder="Wedding Fair"'))}</div>`;
// What the picker says, put on a client. A sentence back = something's missing.
function leadSet(c, v, name) {
  if (v === "__new") { if (!name) return "Name the source"; v = leadAdd(name); }
  if (v.startsWith("c:")) { c.lead = "Referral"; c.leadId = v.slice(2); } else { c.lead = v; delete c.leadId; }
}
function leadAdd(name) { const had = leadAll().find(k => k.toLowerCase() === name.toLowerCase()); if (had) return had; D.settings.leads = [...(D.settings.leads || []), name]; return name; }
let LSRC = [], LS = null;   // the sources as listed on the page; the one that's open ({ k } or { k: "" } for a new one)
// i = a row on the page; k = a source by key ("c:<client>" = the ones they sent you); neither = a new one.
function leadSheet(i, k) {
  k = k || (i == null ? "" : LSRC[i]); LS = { k }; const by = k.startsWith("c:") && client(k.slice(2)), own = (D.settings.leads || []).includes(k);
  const seg = k ? "" : `<div class="seg" id="ls_seg" style="margin-bottom:4px"><button type="button" class="on" onclick="lsSeg(0)">Something new</button><button type="button" onclick="lsSeg(1)">One of my clients</button></div>
    <div id="ls_new">${field("What's it called?", input("ls_name", "", 'placeholder="Wedding Fair"'))}</div><div id="ls_cl" hidden>${field("Who sends you work?", select("ls_who", [["", "Pick a client"], ...D.clients.slice().sort((a, b) => a.name.localeCompare(b.name)).map(c => [c.id, c.name])], "", 'onchange="lsWho()"'))}</div>`;
  pushSheet(shead(k ? esc(by ? `Sent by ${by.name}` : k) : "Add a lead source") + seg +
    `<label class="f"><span>${by ? "Who did they send you?" : "Who came from it?"}</span></label>${pcBox}` +
    `<button class="btn sbtn" onclick="leadSave()">${k ? "Save" : "Add source"}</button>` + (own ? `<button class="btn2 danger" style="width:100%;margin-top:10px" onclick="leadDel()">Delete this source</button>` : ""));
  lsTicks(k, by ? by.id : "");
}
const lsTicks = (k, not) => pcOpen(k ? D.clients.filter(c => leadKey(c) === k).map(c => c.id) : [], c => leadName(c) || "No source yet", not);
function lsSeg(n) { [...$("#ls_seg").children].forEach((b, i) => b.classList.toggle("on", i === n)); $("#ls_new").hidden = n === 1; $("#ls_cl").hidden = n === 0; LS.who = n === 1; if (n) lsWho(); else lsTicks("", ""); }
function lsWho() { const w = val("ls_who"); lsTicks(w ? "c:" + w : "", w); }
function leadSave() {
  let k = LS.k;
  if (!k && LS.who) { if (!val("ls_who")) return toast("Pick a client"); k = "c:" + val("ls_who"); if (!PC.ids.size) return toast("Tick who they sent you"); }
  else if (!k) { if (!val("ls_name")) return toast("Name the source"); k = leadAdd(val("ls_name")); }
  D.clients.forEach(c => { const on = PC.ids.has(c.id), was = leadKey(c) === k; if (on && !was) leadSet(c, k); else if (!on && was && !(LS.k === "" && !LS.who)) leadSet(c, ""); });
  closeSheet(); save(); toast("Saved");
}
async function leadDel() { const n = D.clients.filter(c => leadKey(c) === LS.k).length; if (!await ask("Delete this source?", n ? `${plural(n, "client")} will have no source.` : "", { yes: "Delete", danger: true })) return; D.settings.leads = D.settings.leads.filter(x => x !== LS.k); D.clients.forEach(c => { if (leadKey(c) === LS.k) c.lead = ""; }); closeSheet(); save(); }

// ---- On a client's page ----
// Who they sent you, and the gigs that came out of it (for those other clients).
function sentHTML(id) {
  const who = sentBy(id), gs = sentGigs(id).sort((a, b) => b.date.localeCompare(a.date));
  let h = `<div id="c_sent">${sec("Referrals", `<button class="back" style="padding:0" onclick="leadSheet(null,'c:${id}')">${who.length ? "Edit" : "+ Add"}</button>`)}</div>`;
  if (!who.length) return h + `<div class="card">${empty("Did they ever send someone your way? Add them and the gigs show up here.")}</div>`;
  h += `<p class="hint" style="margin:0 6px 10px">They sent you ${who.slice(0, 3).map(c => `<button class="lnk" style="padding:0" onclick="go('client','${c.id}')">${esc(c.name)}</button>`).join(", ")}${who.length > 3 ? ` and ${who.length - 3} more` : ""}. ${money(earnedSoFar(gs))} take-home so far.</p>`;
  return h + (gs.length ? gigCards(gs, { n: 3, more: [gs.length > 3 ? `${gs.length - 3} more · Go to Gigs ›` : "Go to Gigs ›", `seeGigs('ref','${id}')`] }) : `<div class="card">${empty("No gigs with them yet.")}</div>`);
}
// Which campaign a client follows: pick another, or make one just for them.
function campPick(cid) {
  const x = ownCamp(cid), row = (id, t, sub) => `<button class="row" onclick="campMove('${cid}','${id}')"><div class="grow"><div class="t1 ell">${t}</div><div class="t2">${sub}</div></div>${(x ? x.id : "") === id ? ICON.check : ""}</button>`, d = campDefault();
  pushSheet(shead("Campaign") + `<div class="card">${row("", d.name + " (default)", d.on ? campText(d) : "Off")}${D.campaigns.map(o => row(o.id, esc(o.name), campText(o))).join("")}</div><button class="btn2 gomore" onclick="closeTop();campForm('','${cid}')">+ New campaign for ${esc(client(cid).name)}</button>`);
}
function campMove(cid, id) { D.campaigns.forEach(x => x.clientIds = x.clientIds.filter(i => i !== cid)); if (id) campaign(id).clientIds.push(cid); closeSheet(); save(); toast("Saved"); }
