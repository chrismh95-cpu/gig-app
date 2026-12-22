// More tab: your info, tiers, the tier-look dev toggle, backup and restore, start fresh.
// Dev switches: kept on this phone only (not synced), for comparing looks before one is picked.
const DEV = (() => { try { return JSON.parse(localStorage.getItem("gig-app-dev") || "{}"); } catch (e) { return {}; } })();
function setTierLook(k) { DEV.tierLook = k; localStorage.setItem("gig-app-dev", JSON.stringify(DEV)); document.documentElement.classList.toggle("shine", k === "shine"); render(); }
VIEWS.more = () => {
  const s = D.settings;
  let h = `<div class="top"><h1>More</h1></div>`;
  h += sec("How you work");
  h += `<div class="card pad"><div class="seg">${[["lead", "Lead"], ["play", "Play"], ["both", "Both"]].map(([k, l]) => `<button class="${s.mode === k ? "on" : ""}" ${k === "lead" ? "" : "disabled"}>${l}</button>`).join("")}</div><p class="hint" style="margin:10px 2px 0"><b>Lead:</b> you book gigs and run bands. <b>Play</b> (for hired players: bands you play in, who owes you) and <b>Both</b> are coming.</p></div>`;
  h += sec("Online copy") + accountHTML();
  h += sec("Calendar") + calHTML();
  h += sec("You and your invoices");
  h += `<div class="card pad">${field("Your first name", input("s_name", s.name))}${field("Invoice solo gigs as", input("s_business", s.business, 'placeholder="Christopher Hall"'))}<div class="f2">${field("Email", input("s_email", s.email, 'type="email" autocomplete="email"'))}${field("Phone", input("s_phone", s.phone, 'type="tel"'))}</div>
   <div class="f2">${field("Venmo", input("s_venmo", s.venmo, 'placeholder="@you"'))}${field("Zelle", input("s_zelle", s.zelle, 'placeholder="email or phone"'))}</div>${field("Checks payable to", input("s_checkTo", s.checkTo))}${field("Home address (for drive times)", input("s_home", s.home, 'placeholder="Street, town" autocomplete="street-address"'))}
   <div class="f2">${field("Next gig #", input("s_nextNo", s.nextNo, 'type="number" inputmode="numeric"'))}${field("Usually due", select("s_terms", TERMS, s.terms))}</div>
   ${field("Tips on a slow night (fills in gigs with none written down)", moneyIn("s_tipFloor", s.tipFloor || "", 'placeholder="0"'))}
   <div class="f2">${field("Usual load-in (minutes before)", input("s_loadInMin", s.loadInMin ?? USUAL_LOADIN, 'type="number" inputmode="numeric" min="0"'))}${field("Usual pack-out (minutes after)", input("s_packOutMin", s.packOutMin ?? USUAL_PACKOUT, 'type="number" inputmode="numeric" min="0"'))}</div>
   <p class="hint" style="margin:6px 2px 0">For "per hour" on gigs and clients. A gig with its own load-in or call time uses that instead.</p>
   <button class="btn" style="width:100%;margin-top:14px" onclick="saveSettings()">Save</button></div>`;
  h += sec("Tiers");
  const c = s.cut, look = DEV.tierLook || "shine";
  h += `<div class="card pad" style="margin-bottom:10px"><div class="t2" style="margin:0 2px 8px">Tier look (testing: compare and pick)</div><div class="seg">${[["shine", "Shiny metals"], ["ink", "Ink weight"]].map(([k, l]) => `<button class="${look === k ? "on" : ""}" onclick="setTierLook('${k}')">${l}</button>`).join("")}</div></div>`;
  h += `<div class="card pad"><p class="hint" style="margin:0 2px">Cutoffs are on <b>your take-home</b> (gig pay minus what you pay out). A client or venue is as good as its best gig in the last 12 months; their names show <span class="c-bronze">Bronze</span>, <span class="c-silver">Silver</span>, <span class="c-gold">Gold</span> or <span class="c-diamond">Diamond</span>.</p><div class="f2">${field("Silver: from $", input("c_silver", c.silver, 'type="number" inputmode="numeric"'))}${field("Gold: from $", input("c_gold", c.gold, 'type="number" inputmode="numeric"'))}</div>
   ${field("Diamond: a gig from $ (or 3 gold gigs, or picked by hand)", input("c_dg", c.diamondGig, 'type="number" inputmode="numeric"'))}
   <button class="btn" style="width:100%;margin-top:14px" onclick="saveTiers()">Save tiers</button></div>`;
  h += sec("Your data");
  h += `<div class="card"><label class="row" style="cursor:pointer"><div class="grow"><div class="t1">Import from Apple Calendar</div><div class="t2">Pick a calendar file (.ics). How to get one: on your Mac, open Calendar, click your gigs calendar, then File › Export › Export.</div></div>${ICON.chev}<input type="file" accept=".ics,text/calendar" style="display:none" onchange="importICS(this.files[0]);this.value=''"></label><button class="row" onclick="exportBackup()"><div class="grow"><div class="t1">Save a backup</div><div class="t2">A file copy of everything, for safekeeping. Signed in? Your data is also saved online.</div></div>${ICON.chev}</button>
   <label class="row" style="cursor:pointer"><div class="grow"><div class="t1">Restore from a backup</div><div class="t2">Replaces everything on this phone.</div></div>${ICON.chev}<input type="file" accept="application/json,.json" style="display:none" onchange="importBackup(this.files[0])"></label>
   <button class="row" onclick="startFresh()"><div class="grow"><div class="t1 danger">Start fresh</div><div class="t2">Deletes everything, sample data included.</div></div></button>
   ${s.sample ? "" : `<button class="row" onclick="loadSample()"><div class="grow"><div class="t1">Load sample data</div><div class="t2">Replaces everything with made-up gigs to play with.</div></div></button>`}</div>`;
  h += sec("Coming next");
  h += `<div class="card">${[["Venue perks, access notes, venue people", "Perks, getting in and set up, the staff you meet"], ["✨ AI update button", "Tidy a page for you: e.g. match a venue's gigs to its rooms"], ["✨ Bulk add with AI", "Talk or type your bandmates, clients and venues; it sets them up"], ["Correspondence log + check-ins", "The important conversations, and when to reach out"], ["Schedule + calendar board", "Day, week and month, with sticky notes"], ["Promo", "Flyers and the website calendar"], ["Play mode", "For hired players"]].map(([a, b]) => `<div class="row soon"><div class="grow"><div class="t1">${a}</div><div class="t2">${b}</div></div></div>`).join("")}</div>`;
  h += `<p class="hint" style="text-align:center;margin-top:20px">Gig App · draft ${VERSION}</p>`;
  return h;
};
// ======================================================================
// ACTIONS + FORMS
// ======================================================================
function saveSettings() {
  const s = D.settings;
  ["name", "business", "email", "phone", "venmo", "zelle", "checkTo", "home"].forEach(k => s[k] = val("s_" + k));
  s.nextNo = +val("s_nextNo") || s.nextNo; s.terms = +val("s_terms"); s.tipFloor = num(val("s_tipFloor")) || 0;
  const mn = (id, d) => { const v = val(id); return v === "" || isNaN(+v) ? d : Math.max(0, Math.round(+v)); }; s.loadInMin = mn("s_loadInMin", USUAL_LOADIN); s.packOutMin = mn("s_packOutMin", USUAL_PACKOUT);
  save(); toast("Saved");
}
function saveTiers() {
  const c = D.settings.cut, n = k => +val(k);
  if (!(n("c_silver") > 0 && n("c_gold") > n("c_silver"))) return toast("Gold has to be more than Silver");
  c.silver = n("c_silver"); c.gold = n("c_gold"); c.diamondGig = n("c_dg") || c.diamondGig;
  save(); toast("Tiers saved");
}
function exportBackup() {
  const file = new File([JSON.stringify({ app: "gig-app", version: 1, exported: Date.now(), data: D }, null, 1)], `gig-app-backup-${today()}.json`, { type: "application/json" });
  if (navigator.canShare && navigator.canShare({ files: [file] })) navigator.share({ files: [file] }).catch(() => {}); else download(file);
}
function importBackup(f) {
  if (!f) return;
  const r = new FileReader();
  r.onload = () => { try { const j = JSON.parse(r.result), d = j.data || j; if (!d.gigs || !d.settings) throw 0; if (!confirm(`Replace everything on this phone with this backup (${d.gigs.length} gigs)?`)) return; D = d; save(); toast("Restored"); } catch (e) { alert("That file isn't a backup from this app."); } };
  r.readAsText(f);
}
// Wipes all of it: gigs, people, links, what you'd sorted or set aside from your calendar, half-done imports, closed tips.
// Your sign-in and calendar link stay (they belong to the account), so the calendar's events come back as "to sort".
function startFresh() {
  if (!confirm("Delete everything and start with an empty app?\n\nGigs, clients, venues, bands, linked gigs and everything you sorted or set aside from your calendar. Your sign-in and calendar link stay, so your calendar's events will show up to sort again.\n\nSave a backup first if you want one.")) return;
  const name = D.settings.name; D = blank(); D.settings.name = name;
  CALQ = null; IMP = null; BG = null; BSKIP = new Set(); BRUN = null; SEL.for = ""; SEL.ids = new Set(); Object.assign(ui, { origin: null, open: {}, cseg: {}, focus: null, tlY: null });
  try { localStorage.removeItem(TIPS_KEY); } catch (e) {}
  closeSheet(); save(); tab("home"); checkCalendars();
}
function loadSample() { if (!confirm("Replace everything with sample data?")) return; D = sample(); save(); tab("home"); }
