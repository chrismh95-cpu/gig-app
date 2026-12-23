// The Dev page (previews only, never for the testers): More › Dev page. Which version of each page is running, who you're
// trying the app as, your own backup, and your picks as one short line. Nothing in here touches the real app: every key on
// the phone goes through ownKey(). At the root address, and in judge mode, none of this exists.
const DV_ON = !!PREVIEW && !JUDGE;
const DV_SAID_KEY = ownKey("gig-app-dev-said");
const dv_key = id => ownKey(id ? `as-${id}-gig-app-data` : "gig-app-data");   // the same names KEY gets in src/data/storage.ts
const dv_person = id => PERSONAS.find(p => p.id === id);
const dv_who = id => id ? (dv_person(id) || { name: "Someone made up" }).name : "My own data";
const dv_count = d => `${plural((d.gigs || []).length, "gig")} and ${plural((d.clients || []).length, "client")}`;

// What the last tap did, in words, next to where it was tapped. Kept across the reopen that most taps here end in.
let DV_SAID = null;
try { DV_SAID = JSON.parse(sessionStorage.getItem(DV_SAID_KEY)); sessionStorage.removeItem(DV_SAID_KEY); } catch (e) {}
let dv_toast = DV_SAID && DV_SAID.toast;
const dv_said = at => DV_SAID && DV_SAID.at === at && DV_SAID.t ? `<p class="dv-said" role="status">${esc(DV_SAID.t)}</p>` : "";
function dv_reopen(at, t, short) {
  try { sessionStorage.setItem(DV_SAID_KEY, JSON.stringify({ at, t, toast: short })); } catch (e) {}
  reopen();
}

// ==================== Looks (the whole app in another skin; src/app/variants.js › LOOKS) ====================
// dv_looks() returns the "Looks" section, title included; it's drawn first on the page. "" = there are none.
// Anything Reset should put back: DV_RESET.push(() => { … }).
function dv_looks() {
  if (!LOOKS.length) return "";
  const l = lookNow(), cur = l ? l.code : "", row = (code, label, note, sw) => `<button type="button" class="dv-o dv-lk${code === cur ? " on" : ""}" data-lk="${code}" aria-pressed="${code === cur}" onclick="dv_look('${code}')"><span class="dv-sw" aria-hidden="true">${sw.map(c => `<i style="background:${c}"></i>`).join("")}</span><span class="dv-w"><b>${esc(label)}</b><span>${esc(note)}</span></span></button>`;
  return `<div id="dv_looks">${sec("Looks")}</div><div class="card dv-c">${row("", "Standard", "The look the app has today: navy top, glossy buttons, a color per tab.", ["#18233D", "#2F6A9E", "#B34A08", "#237347"])}${LOOKS.map(x => row(x.code, x.label, x.note + (x.dark === "always" ? " Always dark." : ""), x.sw || [])).join("")}
    ${l && l.voice ? `<div class="dv-voice"><span class="dv-vl">How it talks</span><div class="seg">${[["on", "Its own way"], ["off", "The usual words"]].map(([k, t]) => `<button type="button" class="${(lookVoiceOn() ? "on" : "off") === k ? "on" : ""}" aria-pressed="${(lookVoiceOn() ? "on" : "off") === k}" onclick="dv_voice('${k}')">${t}</button>`).join("")}</div></div>` : ""}</div>${dv_said("looks")}
    <p class="hint dv-line">A look changes the colors, the type, the shapes and how the app talks. Everything stays where it is and works the same. Just for this phone.</p>`;
}
function dv_look(code) { const l = lookNow(); if ((l ? l.code : "") === code) return; lookSet(code, false); const n = LOOKS.find(x => x.code === code); dv_reopen("looks", "", `Look: ${n ? n.label : "Standard"}`); }
function dv_voice(k) { if ((lookVoiceOn() ? "on" : "off") === k) return; lsSet("gig-app-look-voice", k === "off" ? "off" : null); dv_reopen("looks", "", k === "off" ? "The usual words" : "Talking its own way"); }
const DV_RESET = [() => { lookSet("", false); lsSet("gig-app-look-voice", null); }];
// ======================================================================================================

// ---- Try it as ----
const DV_ICON = {
  A: '<path d="M12 3v18M3 12h18M5.6 5.6l12.8 12.8M18.4 5.6L5.6 18.4"/>',
  B: '<ellipse cx="12" cy="10" rx="8" ry="3.4"/><path d="M4 10v6.5c0 1.9 3.6 3.5 8 3.5s8-1.6 8-3.5V10M3 3l7 5.5M21 3l-7 5.5"/>',
  C: '<rect x="3" y="4" width="18" height="17" rx="3"/><path d="M3 9h18M8 2v4M16 2v4M8 14h.01M12 14h.01M16 14h.01M8 17.5h.01M12 17.5h.01"/>',
  D: '<path d="M4 18V7l4.5 4L12 4l3.5 7L20 7v11z"/>',
  "": '<circle cx="12" cy="8" r="4"/><path d="M4 21c0-4.5 3.5-7 8-7s8 2.5 8 7"/>',
};
const DV_COL = { A: "home", B: "gigs", C: "people", D: "money", "": "more" };
// Saves a made-up person's copy as new. The one that's open right now is swapped in memory too, so a late save can't bring the old one back.
function dv_fill(id) {
  const d = dv_person(id).make(); localStorage.setItem(dv_key(id), JSON.stringify(d)); localStorage.removeItem(dv_key(id) + "-unreadable");
  if (id === SLOT) D = migrate(d);
}
const dv_full = () => ask("The phone is out of room", "There's no space left to keep that copy. Nothing was changed.", { no: "" });
function dv_as(id) {
  if (id === SLOT) return;
  try { if (id && !localStorage.getItem(dv_key(id))) dv_fill(id); } catch (e) { return dv_full(); }
  lsSet("gig-app-slot", id || null);
  dv_reopen("who", "", id ? `Trying it as: ${dv_who(id)}` : "Back to My own data");
}
async function dv_over() {
  const id = SLOT; if (!id) return;
  if (!await ask(`Start ${dv_who(id)} over?`, "Everything you did as this made-up person goes away, and they're back to how they started.\nMy own data isn't touched.", { yes: "Start over", danger: true })) return;
  try { dv_fill(id); } catch (e) { return dv_full(); }
  dv_reopen("who", "", `${dv_who(id)} starts over`);
}
function dv_whoHTML() {
  let mine = ""; try { const d = SLOT ? JSON.parse(localStorage.getItem(dv_key(""))) : D; if (d && (d.gigs || []).length + (d.clients || []).length) mine = dv_count(d) + "."; } catch (e) {}
  const row = (id, name, sub) => `<button type="button" class="dv-o dv-p${id === SLOT ? " on" : ""}" data-who="${id}" aria-pressed="${id === SLOT}" onclick="dv_as('${id}')"><span class="dv-i" data-c="${DV_COL[id] || "more"}"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${DV_ICON[id] || DV_ICON[""]}</svg></span><span class="dv-w"><b>${esc(name)}${id === SLOT ? `<i>On now</i>` : ""}</b><span>${esc(sub)}</span></span></button>`;
  return `<div id="dv_who">${sec("Try it as")}</div><div class="card dv-c">${PERSONAS.map(p => row(p.id, p.name, p.blurb)).join("")}${row("", "My own data", (mine || "Empty until you add a gig or load a backup.") + " Kept apart from the made-up people.")}
   ${SLOT ? `<button type="button" class="btn2 dv-wide" id="dv_over" onclick="dv_over()">Start this person over</button>` : ""}</div>
   <div class="card dv-c" id="dv_mine"><label class="dv-o dv-p"><span class="dv-i" data-c="more"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 3v11M7.5 9.5L12 14l4.5-4.5M4 16v3a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2v-3"/></svg></span><span class="dv-w"><b>Load my backup</b><span>Your real gigs, in My own data. To get the file: in your real app, go to More, Settings, Save a backup.</span></span><input type="file" id="dv_file" accept="application/json,.json" onchange="dv_load(this.files[0]);this.value=''"></label>${dv_said("load")}</div>`;
}

// ---- Load my backup: always into My own data. The same checks as Restore from a backup (importBackup in screens/more/more.js). ----
function dv_load(f) {
  if (!f) return;
  const r = new FileReader();
  r.onload = async () => {
    let d, raw; try { const j = JSON.parse(r.result); d = j.data || j; if (!d.gigs || !d.settings) throw 0; raw = JSON.stringify(d); migrate(JSON.parse(raw)); } catch (e) { return ask("That's not a backup", "That file isn't a backup from this app.", { no: "" }); }
    if (!await ask("Load this backup?", `It has ${dv_count(d)}. Everything in My own data, here in the preview, is replaced by what's in the backup. Nothing is mixed together, so nothing shows up twice.\nThe made-up people and your real app aren't touched.`, { yes: "Replace", danger: true })) return;
    try { localStorage.setItem(dv_key(""), raw); } catch (e) { return dv_full(); }
    if (!SLOT) D = migrate(JSON.parse(raw));
    lsSet("gig-app-slot", null);
    dv_reopen("load", `Loaded ${dv_count(d)}. You're in My own data now.`, `Loaded ${dv_count(d)}`);
  };
  r.readAsText(f);
}

// ---- The whole app: group 0. The first one is the main version, and only its pages carry lettered choices. ----
const dv_wl = c => "ABCDEFGH"[VWHOLE.findIndex(w => w.code === c)] || "A";
function dv_wholeHTML() {
  if (VWHOLE.length < 2) return "";
  return `<div id="dv_whole">${sec("The whole app")}</div><div class="card dv-c" id="dv_all"><div class="dv-h"><b data-c="more">0</b><h2>Whole app</h2></div>${VWHOLE.map(w => {
    const on = vWorld() === w.code, l = dv_wl(w.code);
    return `<button type="button" class="dv-o${on ? " on" : ""}" data-pick="0${l}" aria-pressed="${on}" onclick="vWorldSet('${w.code}')"><span class="dv-l">${l}</span><span class="dv-w"><b>${esc(w.label)}${on ? `<i>On now</i>` : ""}</b>${w.note ? `<span>${esc(w.note)}</span>` : ""}</span></button>`;
  }).join("")}</div>`;
}

// ---- Choices: every group that has more than one version in this build ----
const dv_areas = () => Object.keys(VAREAS).filter(a => !VAREAS[a].fixed && vLineup(a).length > 1).sort((a, b) => VAREAS[a].n - VAREAS[b].n);
const DV_TAB = { home: "home", needs: "home", gigs: "gigs", gig: "gigs", add: "gigs", import: "gigs", people: "people", money: "money" };
function dv_pagesHTML() {
  const as = dv_areas();
  return `<div id="dv_pages">${sec("Versions, page by page")}</div>` + (as.length ? as.map(a => `<div class="card dv-c" id="dv_${a}"><div class="dv-h"><b data-c="${DV_TAB[a] || "more"}">${VAREAS[a].n}</b><h2>${VAREAS[a].name}</h2></div>${vLineup(a).map(c => {
    const o = vOption(a, c), on = vPick(a) === c;
    return `<button type="button" class="dv-o${on ? " on" : ""}" data-pick="${VAREAS[a].n}${vLetter(a, c)}" aria-pressed="${on}" onclick="vPickSet('${a}','${c}')"><span class="dv-l">${vLetter(a, c)}</span><span class="dv-w"><b>${esc(o.label)}${on ? `<i>On now</i>` : ""}</b>${o.note ? `<span>${esc(o.note)}</span>` : ""}</span></button>`;
  }).join("")}</div>`).join("") : `<div class="card pad"><p class="hint" style="margin:0">${vWorld() !== VMAIN.code && VWHOLE.length ? `The page by page choices belong to ${esc(VWHOLE[0].label)} (0A). This one runs the way it was built.` : "Every page has one version in this preview, so there's nothing to choose between."}</p></div>`);
}

// ---- Your picks as one line: "v100.2 · 3A 4B". Numbers are the groups, letters the versions, the way he says them. ----
const dv_line = () => { const l = [VWHOLE.length > 1 ? "0" + dv_wl(vWorld()) : "", ...dv_areas().map(a => VAREAS[a].n + vLetter(a, vPick(a)))].filter(Boolean); return PREVIEW + (l.length ? " · " + l.join(" ") : ""); };
const dv_copy = () => handOff("copy", "", dv_line());
// Reads a line like that one, from this preview or another. set = what fits here, lost = what doesn't and why.
function dv_read(s) {
  const from = (String(s).match(/v?(\d+(?:\.\d+)+)/i) || [])[1] || "", set = {}, lost = [], got = [], was = VPICKS.all;
  const all = [...String(s).replace(/v?\d+(?:\.\d+)+/gi, " ").matchAll(/(?<!\d)(\d{1,2})\s*([a-h])(?![a-z])/gi)].map(m => [+m[1], m[2].toUpperCase()]);
  const w0 = all.find(m => m[0] === 0);
  if (w0) { const w = VWHOLE["ABCDEFGH".indexOf(w0[1])]; if (w && VWHOLE.length > 1) { set.all = w.code; got.push("0" + w0[1]); VPICKS.all = w.code; } else lost.push(`0${w0[1]}, the whole app ${VWHOLE.length > 1 ? "stops at " + "ABCDEFGH"[VWHOLE.length - 1] : "has one version"} here`); }
  for (const [n, L] of all.filter(m => m[0] !== 0)) {
    const t = n + L, a = Object.keys(VAREAS).find(k => VAREAS[k].n === n), l = a ? vLineup(a) : [], c = l["ABCDEFGH".indexOf(L)];
    if (!a) lost.push(`${t}, there's no group ${n}`);
    else if (VAREAS[a].fixed || l.length < 2) lost.push(`${t}, ${VAREAS[a].name} has one version here`);
    else if (!c) lost.push(`${t}, ${VAREAS[a].name} stops at ${"ABCDEFGH"[l.length - 1]} here`);
    else { set[a] = c; got.push(t); }
  }
  if (was === undefined) delete VPICKS.all; else VPICKS.all = was;   // only reading: the pages were looked up the way that whole version has them
  return { from, set, lost, got };
}
function dv_paste() {
  const s = val("dv_paste").trim(), r = dv_read(s);
  if (!r.got.length && !r.lost.length) return dv_say("paste", s ? "No picks in that. A line of picks looks like 3A 4B 5A." : "Paste a line of picks in the box first, like 3A 4B 5A.");
  const change = Object.keys(r.set).some(a => a === "all" ? vWorld() !== r.set.all : VPICKS[a] !== r.set[a] && (vWorld() !== (r.set.all || vWorld()) || vPick(a) !== r.set[a]));
  const t = [r.got.length ? `Set ${r.got.join(" ")}.` : "", r.lost.length ? `Couldn't place ${r.lost.join("; ")}.` : "", r.got.length && r.from && "v" + r.from !== PREVIEW ? `That line is from v${r.from}: a letter can be a different version here, so check them above.` : ""].filter(Boolean).join(" ");
  if (!change) return dv_say("paste", t);
  Object.assign(VPICKS, r.set); if (VPICKS.all === VMAIN.code) delete VPICKS.all; vSave(); dv_reopen("paste", t, "Picks set");
}
// Said in place, without redrawing (what's typed stays in the box).
function dv_say(at, t) { DV_SAID = { at, t }; const e = $("#dv_picks_said"); if (e) e.innerHTML = dv_said(at); }
function dv_bars(hide) { lsSet("gig-app-bars", hide ? "off" : null); toast(hide ? "Bars hidden" : "Bars are back"); }
function dv_picksHTML() {
  return `<div id="dv_picks">${sec("Your picks")}</div><div class="card pad dv-c2"><p class="dv-line" id="dv_line">${dv_line()}</p><p class="hint">Copy this line and paste it to Claude, or into the next preview: each preview starts with its own picks.</p>
   <button type="button" class="btn dv-wide" onclick="dv_copy()">Copy my picks</button>
   <div class="f"><span><label for="dv_paste">Paste my picks</label></span><div class="dv-row"><input class="in" id="dv_paste" placeholder="3A 4B 5A" autocomplete="off" autocorrect="off" autocapitalize="characters" spellcheck="false" enterkeyhint="done" onkeydown="if(event.key==='Enter')this.blur()"><button type="button" class="btn2" onclick="dv_paste()">Set them</button></div></div><div id="dv_picks_said">${dv_said("paste")}</div></div>
   <div class="card pad dv-c2"><label class="check" style="padding:0;cursor:pointer"><span class="switch"><input type="checkbox" role="switch" id="dv_hide" ${lsGet("gig-app-bars") === "off" ? "checked" : ""} onchange="dv_bars(this.checked)"><i></i></span><div class="grow"><div class="t1">Hide the A · B bars</div><div class="t2">Use it like the real app. Your picks stay, and this page is always in More.</div></div></label></div>`;
}

// ---- Reset: the preview's own things only ----
async function dv_reset() {
  if (!await ask("Reset this preview?", "The whole app and every page go back to version A, the bars come back, and the four made-up people start over.\nMy own data isn't touched, and neither is your real app.", { yes: "Reset", danger: true })) return;
  try {
    PERSONAS.forEach(p => { if (p.id === SLOT) dv_fill(p.id); else { localStorage.removeItem(dv_key(p.id)); localStorage.removeItem(dv_key(p.id) + "-unreadable"); } });
    localStorage.removeItem(PICK_KEY); VPICKS = {}; lsSet("gig-app-bars", null); lsSet("gig-app-slot", null);
    DV_RESET.forEach(f => f());
  } catch (e) { return dv_full(); }
  dv_reopen("reset", "", "The preview starts over");
}

function dv_page() {
  return moreTop("Dev page") + `<p class="hint dv-intro">Only in this preview (${PREVIEW}). Your real app doesn't have this page, and nothing here changes it.</p>` +
    dv_looks() + dv_whoHTML() + dv_wholeHTML() + dv_pagesHTML() + dv_picksHTML() +
    `<button type="button" class="btn2 dv-wide dv-reset" id="dv_reset" onclick="dv_reset()"><span class="danger">Reset this preview</span></button>`;
}

if (DV_ON) {
  VIEWS.dev = dv_page; TABNAME.dev = "Dev page";
  VHOOKS.push(here => {
    if (!MORETABS.includes("dev")) MORETABS.push("dev");   // a version that changes what's in More doesn't lose it
    if (dv_toast) { toast(dv_toast); dv_toast = ""; }
    if (here !== "dev") DV_SAID = null;
    // The door: a slim row at the very end of More, whichever version drew it (Settings, should a version have no More at all).
    if (here === (TABS.some(t => t[0] === "more") ? "more" : "settings") && !$("#dv_door")) $("#app").insertAdjacentHTML("beforeend", `<button type="button" class="mtab slim" id="dv_door" onclick="tab('dev')"><span class="mt-i"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="3" y="4" width="18" height="16" rx="3.5"/><path d="M12 4v16M6.2 14.5l1.5-5 1.5 5M6.7 13h2M15 9.5h1.7a1.2 1.2 0 0 1 0 2.5H15zM15 12h2a1.25 1.25 0 0 1 0 2.5h-2z"/></svg></span><span class="mt-w"><span class="t1">Dev page</span><span class="t2">Versions, people to try, your backup</span></span></button>`);
    // A made-up person is open: one quiet line at the top of every tab says so, and leads here.
    const nh = $("#app header.nh");
    if (SLOT && nh && here !== "dev" && !nav.stack.length) nh.insertAdjacentHTML("afterbegin", `<button type="button" class="dv-as" onclick="markOrigin();tab2('dev')"><span>Trying it as: <b>${esc(dv_who(SLOT))}</b></span></button>`);
  });
  MORETABS.push("dev");
}
