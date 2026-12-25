// More: the tabs that aren't on the tab bar: Coach, then Marketing (Flyers and Follow-up, tab key "marketing"), Needs you, Profile, Options, Settings.
const MT_ICON = {
  flyers: '<path d="M6 3h9l4 4v14H6z"/><path d="M15 3v4h4M9.5 16.5v-5l5-1v5"/><circle cx="8.6" cy="16.5" r="1"/><circle cx="13.6" cy="15.5" r="1"/>',
  marketing: '<path d="M4 10v4a1 1 0 0 0 1 1h3l8 4V5L8 9H5a1 1 0 0 0-1 1z"/><path d="M19.5 9.5a4 4 0 0 1 0 5M8 15l1 5h2.5l-1-4"/>',
  admin: '<path d="M9 5h10M9 12h10M9 19h10"/><path d="M3.5 5l1 1 2-2M3.5 12l1 1 2-2M3.5 19l1 1 2-2"/>',
  profile: '<circle cx="12" cy="8" r="4"/><path d="M4 21c0-4.5 3.5-7 8-7s8 2.5 8 7"/>',
  options: '<circle cx="12" cy="12" r="9"/><path d="M12 3a9 9 0 0 1 0 18z" fill="currentColor"/>',
  settings: '<path d="M4 6h10M18 6h2M4 12h2M10 12h10M4 18h8M16 18h4"/><circle cx="16" cy="6" r="2"/><circle cx="8" cy="12" r="2"/><circle cx="14" cy="18" r="2"/>',
};
VIEWS.more = () => {
  const nAll = allNeeds().length, nMk = marketingNeeds().length, nFl = flyWant().length, s = D.settings;
  const mt = (k, l, sub, n, cls = "") => `<button class="mtab mt-${k}${cls}" onclick="tab('${k}')"><span class="mt-i"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${MT_ICON[k]}</svg>${n ? `<b class="cnt">${n}</b>` : ""}</span><span class="mt-w"><span class="t1">${l}</span><span class="t2">${sub}</span></span></button>`;
  let h = night(`<div class="top"><h1>More</h1></div>`);
  const c1 = D.coach && D.coach.quiz && nextUp(1)[0];
  h += `<div class="mtabs">${s.coachOff ? "" : `<button class="mtab wide" onclick="tab('coach')">${picky("hi", 52, true)}<span class="grow"><span class="t1" style="display:block">Coach</span><span class="t2" style="display:block">${c1 ? "Next: " + c1.m.t : "Get gigs, play them well, get asked back"}</span></span></button>`}<div class="mgrp" role="group" aria-label="Marketing"><b>Marketing</b>${mt("flyers", "Flyers", nFl ? `${plural(nFl, "gig")} could use one` : "Get people to the gig")}${mt("marketing", "Follow-up", nMk ? `${nMk} to check in with` : "Get the next gig")}</div>${mt("admin", "Needs you", nAll ? "Gigs, people, money, loose ends" : "All caught up", nAll)}${mt("profile", "Profile", "You, how you get paid, your usual numbers")}${mt("options", "Options", "Dark mode, tiers, Picky, the fine print", 0, " slim")}${mt("settings", "Settings", "Sign-in, calendar link, your data", 0, " slim")}</div>`;
  h += `<details class="soonbox"><summary>What's coming next</summary><div class="card">${[["Venue perks, access notes, venue people", "Perks, getting in and set up, the staff you meet"], ["✨ AI update button", "Tidy a page for you: e.g. match a venue's gigs to its rooms"], ["✨ Bulk add with AI", "Talk or type your bandmates, clients and venues; it sets them up"], ["Correspondence log + check-ins", "The important conversations, and when to reach out"], ["Schedule + calendar board", "Day, week and month, with sticky notes"], ["Play mode", "For hired players"]].map(([a, b]) => `<div class="row soon"><div class="grow"><div class="t1">${a}</div><div class="t2">${b}</div></div></div>`).join("")}</div></details>`;
  h += `<p class="hint" style="text-align:center;margin-top:20px">Gig App · ${PREVIEW ? "preview, stays on" : "draft"} ${VERSION}</p>`;
  return h;
};
// Needs you (tab key "admin"; it was called Loose Ends): everything waiting on you, in four areas, each in its tab's color.
// Inside an area the usual order holds: Do first, Soon, When you have time. Home previews the most pressing of it.
VIEWS.admin = () => {
  const N = allNeeds(); NEEDS = {}; N.forEach(x => { if (x.key) NEEDS[x.key] = x; });
  const of = k => N.filter(x => x.area === k), LV = [[3, "Do first"], [2, "Soon"], [1, "When you have time"]], col = k => k === "loose" ? "more" : k;
  let h = moreTop("Needs you");
  if (!N.length) h += `<div class="card">${empty("All caught up. Nothing to fill in, chase or sort.")}</div>`;
  else {
    h += `<div class="ntiles">${AREAS.map(([k, l]) => { const n = of(k).length; return `<button data-c="${col(k)}" ${n ? "" : "disabled"} onclick="nyGo('${k}')"><b class="num">${n}</b><span>${l}</span></button>`; }).join("")}</div>`;
    AREAS.forEach(([k, l]) => {
      const A = of(k), lv = LV.map(([p, w]) => [p, w, A.filter(x => x.pri === p)]).filter(x => x[2].length); if (!A.length) return;
      h += `<section id="ny_${k}">${sec(l, A.length, col(k))}${lv.map(([p, w, it]) => (p > 1 || lv.length > 1 ? `<div class="kicker" style="margin:12px 6px 6px">${w}</div>` : "") + `<div class="card">${capList("ny" + k + p, it.map(needRow), "", { n: 5 })}</div>`).join("")}</section>`;
    });
  }
  if (mc_on() || signedIn() && (SYNC.calUrls || []).length) h += `<button class="btn2" style="width:100%;margin-top:14px" onclick="calResume()">Reopen the whole calendar sort</button><p class="hint" style="margin:6px 6px 0">Every event from the past year, skipped ones included, to add one that was missed. Nothing is scanned again.</p>`;
  return h;
};
function nyGo(k) { const calm = matchMedia("(prefers-reduced-motion:reduce)").matches; spotEnd(); $("#ny_" + k).scrollIntoView({ behavior: calm ? "auto" : "smooth" }); SPT.push(setTimeout(() => { const c = $(`#ny_${k} .card`); if (c) snake(c, true); }, calm ? 60 : 480), setTimeout(spotEnd, 5400)); }
// Profile: who you are, how you get paid (what goes on your invoices) and your usual numbers. One Save keeps the whole page.
// The usuals fill things in; a client, a gig or an invoice can still say otherwise (Money › Invoices has its own settings).
VIEWS.profile = () => {
  const s = D.settings;
  return moreTop("Profile") + sec("You and your invoices", savedMark("profile")) +
    `<div class="card pad">${field("Your first name", input("s_name", s.name))}${field("Invoice solo gigs as", input("s_business", s.business, 'placeholder="Your full name or stage name"'))}<p class="hint" id="s_invnote" style="margin:6px 4px 0">${s.inv && s.inv.business !== undefined ? `Your invoices say “${esc(s.inv.business || s.name)}” instead. That's set in the Money tab.` : "You can use a different name on invoices, like an LLC, in the Money tab."} <button class="lnk" style="padding:0" onclick="goMoneySpot('invset','','#iv_business')">Change it there ›</button></p><div class="f2">${field("Email", input("s_email", s.email, 'type="email" autocomplete="email"'))}${field("Phone", input("s_phone", s.phone, 'type="tel"'))}</div>
   <div class="f2">${field("Venmo", input("s_venmo", s.venmo, 'placeholder="@you"'))}${field("Zelle", input("s_zelle", s.zelle, 'placeholder="email or phone"'))}</div>${field("Checks payable to", input("s_checkTo", s.checkTo))}${field("Home address (for drive times)", input("s_home", s.home, 'placeholder="Street, town" autocomplete="street-address"'))}
   ${field("How do you normally get to gigs?", select("s_travel", [...(s.travel ? [] : [["", "Pick one"]]), ...TRAVEL], s.travel || "", `onchange="D.settings.travel=this.value;suKeep();toast('Saved')"`))}
   <p class="hint" style="margin:6px 4px 0">To work out drive times and miles, your home address and your venues' addresses are sent to two outside map services (OpenStreetMap and OSRM). Leave it blank and nothing is sent.</p></div>` +
    `<p class="hint" style="margin:10px 6px 0">Each band's invoice name is on the band's page (People › Bands).</p>` +
    `<div id="p_usual">${sec("Your usuals", savedMark("profile"))}</div><div class="card pad"><p class="hint" style="margin:0 2px">What the app fills in for you, on gigs and on invoices. A client, a gig or an invoice can still have its own.</p><div class="f2">${field("Usually due", select("s_terms", TERMS, s.terms))}${field("Next gig #", input("s_nextNo", s.nextNo, 'type="number" inputmode="numeric"'))}</div>
   ${field("Tips on a slow night (fills in gigs with none written down)", moneyIn("s_tipFloor", s.tipFloor || "", 'placeholder="0"'))}
   <div class="f2">${field("Usual load-in (minutes before)", input("s_loadInMin", s.loadInMin ?? USUAL_LOADIN, 'type="number" inputmode="numeric" min="0"'))}${field("Usual pack-out (minutes after)", input("s_packOutMin", s.packOutMin ?? USUAL_PACKOUT, 'type="number" inputmode="numeric" min="0"'))}</div>
   <p class="hint" style="margin:6px 2px 0">For "per hour" on gigs and clients. A gig with its own load-in or call time uses that instead.</p></div>
   <button class="btn" style="width:100%;margin-top:14px" data-save="profile" data-scope="s_" onclick="saveProfile()">Save</button>`;
};
// Options: how the app looks and acts. Nothing in here touches your gigs, your money or your account.
VIEWS.options = () => {
  const s = D.settings, c = s.cut, th = themePick(), pm = pickyMode();
  const seg = (l, cur, fn) => `<div class="seg wrapok">${l.map(([k, t]) => `<button class="${cur === k ? "on" : ""}" aria-pressed="${cur === k}" onclick="${fn}('${k}')">${t}</button>`).join("")}</div>`;
const l = lookNow(), always = !!l && l.dark === "always";
  let h = moreTop("Options") + `<div id="o_look">${sec("Light or dark")}</div><div class="card pad">${always ? `<p style="margin:0">${esc(l.label)} is always dark.</p>` : `${seg([["auto", "Match phone"], ["light", "Light"], ["dark", "Dark"]], th, "themeSet")}<p class="hint" style="margin:8px 2px 0">Match phone goes dark when your phone does. Just for this phone.</p>`}</div>`;
  if (LOOKS.length && !JUDGE) h += `<div id="o_looks">${sec("Look")}</div><div class="card pad">${lookPick()}<p class="hint" style="margin:12px 2px 0">${l ? esc(l.note) + " " : ""}Everything stays where it is. Just for this phone.</p>${l && l.voice ? `<div class="f"><span>How it talks</span>${seg([["on", "Its own way"], ["off", "The usual words"]], lookVoiceOn() ? "on" : "off", "lookTalkSet")}</div>` : ""}</div>`;
  h += `<div id="o_picky">${sec("Picky")}</div><div class="card pad"><div style="display:flex;gap:14px;align-items:center">${picky({ tour: "yay", btn: "hi", off: "smirk" }[pm], 54)}<p class="hint grow" style="margin:0;color:var(--ink)">${{ tour: "I'll point out what matters on each page. A few cards, then I'm out of your way.", btn: "I'll wait at the top of the page. Tap the pick when you want me.", off: "Gone. Unlike some office supplies, I stay gone when you ask." }[pm]}</p></div><div style="height:12px"></div>${seg([["tour", "Show me around"], ["btn", "Just the button"], ["off", "Off"]], pm, "pickySet")}${pm === "tour" ? `<button class="lnk" style="padding:14px 2px 0" onclick="tipsAgain()">Start the cards over</button>` : ""}<div class="btns" style="margin-top:14px"><button class="btn2" onclick="tourStart('full')">Tour the whole app</button><button class="btn2" onclick="tourStart('quick')">Quick look</button></div></div>`;
  h += `<div id="o_mode">${sec("How much to keep track of")}</div><div class="card pad">${seg(LEVELS, s.level || "advanced", "levelSet")}<p class="hint" style="margin:8px 2px 0">Drummer Mode is for those who need things a little more… simple. Your pick is saved; for now both show everything.</p>
   ${field("You play", select("s_plays", [...(s.plays ? [] : [["", "Not picked yet"]]), ...PLAYS], s.plays || "", 'onchange="D.settings.plays=this.value;save()"'))}<p class="hint" style="margin:8px 2px 0">Picky picks his tips by this.</p></div>`;
  h += `<div id="o_tiers">${sec("Tiers", s.tiersOff ? "" : savedMark("tiers"))}</div>`;
  h += `<div class="card pad"><label class="check" style="padding:0"><input type="checkbox" ${s.tiersOff ? "" : "checked"} onchange="D.settings.tiersOff=!this.checked;save()"><div class="grow"><div class="t1">Show tiers</div><div class="t2">Bronze, silver, gold and diamond on gigs, clients and venues</div></div></label>${s.tiersOff ? "" : `
   <p class="hint" style="margin:12px 2px 0">Cutoffs are on <b>your take-home</b> (gig pay minus what you pay out). A client or venue is as good as its best gig in the last 12 months; their names show <span class="c-bronze">Bronze</span>, <span class="c-silver">Silver</span>, <span class="c-gold">Gold</span> or <span class="c-diamond">Diamond</span>.</p><div class="f2">${field("Silver: from", moneyIn("c_silver", c.silver))}${field("Gold: from", moneyIn("c_gold", c.gold))}</div>
   ${field("Diamond: a gig from (or 3 gold gigs, or picked by hand)", moneyIn("c_dg", c.diamondGig))}
   <button class="btn" style="width:100%;margin-top:14px" data-save="tiers" data-scope="c_" onclick="saveTiers()">Save tiers</button>`}</div>`;
  h += `<div id="o_coach">${sec("Coach")}</div><div class="card pad"><label class="check" style="padding:0"><input type="checkbox" ${s.coachOff ? "" : "checked"} onchange="D.settings.coachOff=!this.checked;save()"><div class="grow"><div class="t1">Show Coach</div><div class="t2">The guide to getting and playing gigs, in More</div></div></label></div>`;
  // The fine print: small rules most people never touch, sorted by the tab they belong to. New ones go here, not on a page of their own.
  h += `<div id="o_fine">${sec("The fine print", savedMark("fine"))}</div><div class="card pad"><div class="kicker" style="margin:0 2px">People, band pay splits</div>${field("A flat rate counts as someone's pay from", moneyIn("o_fee", feeMax(), 'onchange="feeSet(this.value)"'))}<p class="hint" style="margin:8px 2px 0">Below that it's a small fee, and they still get their share of the rest. From there up it's their pay for the night, and the others split what's left.</p></div>`;
  return h;
};
function feeSet(v) { D.settings.feeMax = num(v) > 0 ? num(v) : FEE_MAX; saveStamp("fine"); save(); toast("Saved"); }
function levelSet(k) { D.settings.level = k; save(); }
// Light, dark, or whatever the phone is on. Kept on this phone only (index.html reads it before the first paint).
const THEME_KEY = ownKey("gig-app-theme"), darkPhone = matchMedia("(prefers-color-scheme:dark)");
const themePick = () => { try { return localStorage.getItem(THEME_KEY) || "light"; } catch { return "light"; } };
function themeOn() { const k = themePick(), l = lookNow(); document.documentElement.classList.toggle("dark", !!l && l.dark === "always" || k === "dark" || k === "auto" && darkPhone.matches); lookTop(); }   // a look that is always dark wins (src/app/variants.js)
function themeSet(k) { try { localStorage.setItem(THEME_KEY, k); } catch (e) {} themeOn(); render(); }
darkPhone.addEventListener("change", themeOn); themeOn();

// Settings: what belongs to your account. Your sign-in and online copy, your calendar link, your data.
VIEWS.settings = () => {
  const s = D.settings;
  let h = moreTop("Settings");
  h += `<div id="s_online">${sec("Online copy")}</div>` + accountHTML();
  h += `<div id="s_cal">${sec("Calendar")}</div>` + calHTML();
  h += sec("Your data", "", "", "s_data");
  h += `<div class="card"><label class="row" style="cursor:pointer"><div class="grow"><div class="t1">Import from Apple Calendar</div><div class="t2">Pick a calendar file (.ics). How to get one: on your Mac, open Calendar, click your gigs calendar, then File › Export › Export.</div></div>${ICON.chev}<input type="file" accept=".ics,text/calendar" style="display:none" onchange="importICS(this.files[0]);this.value=''"></label><button class="row" id="s_back" onclick="exportBackup()"><div class="grow"><div class="t1">Save a backup</div><div class="t2">A file copy of everything, for safekeeping. Signed in? Your data is also saved online.</div></div>${ICON.chev}</button>
   <label class="row" style="cursor:pointer"><div class="grow"><div class="t1">Restore from a backup</div><div class="t2">Replaces everything in the app. Nothing is mixed or doubled.</div></div>${ICON.chev}<input type="file" accept="application/json,.json" style="display:none" onchange="importBackup(this.files[0])"></label>
   ${dataBackRows()}<button class="row" onclick="startFresh()"><div class="grow"><div class="t1 danger">Start fresh</div><div class="t2">Deletes everything, sample data included.</div></div></button>
   ${s.sample ? "" : `<button class="row" onclick="loadSample()"><div class="grow"><div class="t1">Load sample data</div><div class="t2">Replaces everything with made-up gigs to play with.</div></div></button>`}</div>`;
  h += `<button class="btn2" style="width:100%;margin-top:16px" onclick="setupOpen(true)">Run setup again</button><p class="hint" style="margin:6px 6px 0">Adds to what you have. Nothing gets deleted.</p>`;
  return h;
};
// ======================================================================
// ACTIONS + FORMS
// ======================================================================
function saveProfile(quiet) {
  const s = D.settings; ["name", "business", "email", "phone", "venmo", "zelle", "checkTo", "home", "travel"].forEach(k => s[k] = val("s_" + k));
  s.nextNo = +val("s_nextNo") || s.nextNo; s.terms = +val("s_terms"); s.tipFloor = num(val("s_tipFloor")) || 0;
  const mn = (id, d) => { const v = val(id); return v === "" || isNaN(+v) ? d : Math.max(0, Math.round(+v)); }; s.loadInMin = mn("s_loadInMin", USUAL_LOADIN); s.packOutMin = mn("s_packOutMin", USUAL_PACKOUT);
  kept("profile", quiet);
}
function saveTiers(quiet) {
  const c = D.settings.cut, n = k => num(val(k));
  if (!(n("c_silver") > 0 && n("c_gold") > n("c_silver"))) return toast("Gold has to be more than Silver");
  c.silver = n("c_silver"); c.gold = n("c_gold"); c.diamondGig = n("c_dg") || c.diamondGig;
  kept("tiers", quiet, "Tiers saved");
}
function exportBackup() {
  // A backup saved from a locked preview says so, in its name and inside: it isn't meant for the real app.
  const file = new File([JSON.stringify({ app: "gig-app", version: 1, exported: Date.now(), ...(PREVIEW ? { preview: PREVIEW } : {}), data: D }, null, 1)], `gig-app-${PREVIEW ? "preview-" + PREVIEW + "-" : ""}backup-${today()}.json`, { type: "application/json" });
  if (navigator.canShare && navigator.canShare({ files: [file] })) navigator.share({ files: [file] }).catch(() => {}); else download(file);
}
function importBackup(f) {
  if (!f) return;
  const r = new FileReader();
  r.onload = async () => {
    let d; try { const j = JSON.parse(r.result); d = j.data || j; if (!d.gigs || !d.settings) throw 0; } catch (e) { return ask("That's not a backup", "That file isn't a backup from this app.", { no: "" }); }
    if (!await ask("Restore this backup?", `It has ${d.gigs.length} gigs. Everything in the app now is replaced by what's in the backup${signedIn() ? ", in your online copy too" : ""}. Nothing is mixed together, so nothing shows up twice.`, { yes: "Replace", danger: true })) return;
    keepBefore(D, "restore"); D = migrate(d); save(); toast("Restored");
  };
  r.readAsText(f);
}
// One step back, and the copies your account keeps. Both replace everything, and both keep what they replace.
const whenAt = at => new Date(at).toLocaleString([], { month: "short", day: "numeric", hour: "numeric", minute: "2-digit" });
function dataBackRows() {
  const b = beforeCopy(), why = { restore: "a backup was restored", online: "the online copy was taken", fresh: "you started fresh", sample: "the made-up gigs were loaded", history: "you went back to an earlier copy", undo: "you went a step back" };
  return (b ? `<button class="row" id="s_undo" onclick="beforeBack()"><div class="grow"><div class="t1">Go one step back</div><div class="t2">Puts back what was here before ${why[b.why] || "everything was replaced"}: ${plural(b.gigs, "gig")}, ${whenAt(b.at)}.</div></div>${ICON.chev}</button>` : "") +
    (signedIn() ? `<button class="row" id="s_hist" onclick="historySheet()"><div class="grow"><div class="t1">Go back to an earlier copy</div><div class="t2">Your account keeps a copy from each of the last days, and one whenever a lot changes at once.</div></div>${ICON.chev}</button>` : "");
}
async function beforeBack() {
  const b = beforeCopy(); if (!b) return render();
  if (!await ask("Go one step back?", `Everything in the app now is replaced by what was here on ${whenAt(b.at)} (${plural(b.gigs, "gig")})${signedIn() ? ", in your online copy too" : ""}.\nWhat's here now is kept, so this can be taken back the same way.`, { yes: "Go back", danger: true })) return;
  const now = D; D = migrate(b.data); keepBefore(now, "undo"); save(); toast("Back to " + whenAt(b.at));
}
let HIST = [];
// l = the copies to show (the tests hand some in); otherwise they're fetched from your account.
async function historySheet(l) {
  if (!l) { try { busy(true, "Looking up your copies…"); l = (await api("/api/history")).copies || []; } catch (e) { return toast(e.message); } finally { busy(false); } }
  HIST = l;
  pushSheet(shead("Earlier copies") + `<p class="hint" style="margin:0 4px 10px">Each one is everything in the app as it was just before that moment. Going back replaces what's here now, on your other phones too, and keeps what it replaces.</p>` +
    (l.length ? `<div class="card">${l.map((c, i) => `<button class="row" onclick="historyGo(${i})"><div class="grow"><div class="t1">Before ${whenAt(+c.at)}</div><div class="t2">${plural(+c.gigs || 0, "gig")}</div></div>${ICON.chev}</button>`).join("")}</div>` : `<div class="card pad"><div class="t2">No earlier copies yet. The first one is kept about a day after you start saving online.</div></div>`));
}
async function historyGo(i) {
  const c = HIST[i]; if (!c) return;
  if (!await ask("Go back to this copy?", `Everything in the app now is replaced by the copy from before ${whenAt(+c.at)} (${plural(+c.gigs || 0, "gig")}), on your other phones too.\nWhat's here now is kept: “Go one step back” brings it back.`, { yes: "Go back", danger: true })) return;
  let r; try { busy(true, "Getting that copy…"); r = await api("/api/history/" + encodeURIComponent(c.id)); } catch (e) { return toast(e.message); } finally { busy(false); }
  if (!r.data || !Array.isArray(r.data.gigs)) return toast("That copy couldn't be read");
  keepBefore(D, "history"); D = migrate(r.data); closeSheet(); save(); toast("Back to the copy from before " + whenAt(+c.at));
}
// Wipes all of it: gigs, people, links, what you'd sorted or set aside from your calendar, half-done imports, closed tips.
// Your sign-in and calendar link stay (they belong to the account), so the calendar's events come back as "to sort".
async function startFresh() {
  if (!await ask("Delete everything?", "Gigs, clients, venues, bands, linked gigs and everything you sorted or set aside from your calendar.\nYour sign-in and calendar link stay, so your calendar's events will show up to sort again.\nSave a backup first if you might want this back. Restoring one replaces everything, so there's no need to start fresh before you do.", { yes: "Delete it all", danger: true })) return;
  wipePhone(); checkCalendars();
}
// An empty app with the startup questions up. Asks nothing: whoever calls it already has.
function wipePhone(keepName = true) {
  if (keepName) keepBefore(D, "fresh"); else dropBefore();   // start fresh can be taken back; erasing the phone after deleting an account can't
  const name = keepName ? (leaveSample(D) || blank()).settings.name : ""; D = blank(); D.settings.name = name; suMe().name = name || "Me";
  CALQ = null; IMP = null; BG = null; BSKIP = new Set(); BRUN = null; SEL.for = ""; SEL.ids = new Set(); Object.assign(ui, { origin: null, open: {}, cseg: {}, focus: null, tlY: null });
  try { localStorage.removeItem(TIPS_KEY); if (!keepName) localStorage.removeItem(KEY + "-unreadable"); } catch (e) {}
  closeSheet(); save(); tab("home"); setupOpen(true);
}
async function loadSample() {
  if (signedIn()) return ask("Sign out first", "Sample data would take the place of what's in your account.", { no: "" });
  if (!await ask("Load sample data?", "It replaces everything on this phone with made-up gigs.", { yes: "Replace", danger: true })) return; keepBefore(D, "sample"); D = sample(); save(); tab("home"); }
