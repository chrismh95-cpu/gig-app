// One app, several versions of a page (the effortless run; the rules are in src/rivals/README.md).
// An AREA is a part of the app (Home, the gig page, adding a gig…). A PIECE is one version's take on one area.
// "0" is today's app: no piece, nothing replaced. Which piece each area runs is settled once, when the app opens.
// Changing a pick saves it and reopens the app on the same page, so nothing is ever swapped under a finger.
const VAREAS = {
  setup: { n: 1, name: "Setup", at: [] },
  nav: { n: 2, name: "Getting around", at: [], fixed: true },   // the taskbar and what lives where: never a lettered choice
  home: { n: 3, name: "Home", at: ["home"] },
  gigs: { n: 4, name: "Gigs list", at: ["gigs"] },
  gig: { n: 5, name: "Gig page", at: ["gig"] },
  add: { n: 6, name: "Adding a gig", at: ["gigs"] },
  import: { n: 7, name: "Calendar clean-up", at: [] },
  needs: { n: 8, name: "Needs you", at: ["admin"] },
  people: { n: 9, name: "People", at: ["people", "client", "venue", "musician", "band"] },
  money: { n: 10, name: "Money", at: ["money", "month", "invoices"] },
  more: { n: 11, name: "More and Options", at: ["more", "options", "profile", "settings"] },
};
const VPIECES = {};   // VPIECES[area][code] = { label, note, views, fns, boot, at, needs }
// code: "a" | "b" | "c" (the rivals), "f" (the Frankenstein). Everything in def is optional:
//   label  two or three words for the Dev page ("One long list")       note   one plain sentence: what's different
//   views  { home: ra_home }: pages this piece draws instead of today's (the keys of VIEWS)
//   fns    { gigForm: ra_gigForm }: top-level functions it replaces everywhere, by name (functions only, never a const)
//   boot   () => {}: runs once as the app opens, after views and fns (change TABS, TABNAME, MORETABS here)
//   at     ["month"]: extra pages its A · B bar shows on               needs  ["nav"]: other areas of the same code it can't work without
function piece(code, area, def) {
  if (!VAREAS[area]) throw new Error("piece(): there is no area called " + area);
  (VPIECES[area] = VPIECES[area] || {})[code] = def || {};
}
const VMAIN = { code: "0" };   // the version this build runs unless a pick says otherwise (set in src/rivals/main.js)
const VLINEUP = {};            // VLINEUP.home = ["f", "a", "0"]: what Home's bar offers in the main version, in order (A · B · C). Not listed: main, the rest, today last.
// Whole versions of the app, group 0 on the Dev page: [{ code: "b", label: "Your call", note: "…" }], the main one first.
// Any other one runs its own pieces everywhere and today's app for the rest, with no page-by-page choices: only the main one is mixed.
const VWHOLE = [];
// "*" isn't on any page: every area takes any piece there is, today's by default (the tests use it to lift single areas out).
const vWorld = () => VPICKS.all === "*" || VWHOLE.some(w => w.code === VPICKS.all) ? VPICKS.all : VMAIN.code;
const PICK_KEY = ownKey("gig-app-picks"), RESUME_KEY = ownKey("gig-app-resume");
const lsGet = k => { try { return localStorage.getItem(ownKey(k)); } catch (e) { return null; } };
const lsSet = (k, v) => { try { v == null ? localStorage.removeItem(ownKey(k)) : localStorage.setItem(ownKey(k), v); } catch (e) {} };
// Judge mode: what the blind testers get. No A · B bars, no Dev page, no tips or tours from Picky.
const JUDGE = lsGet("gig-app-judge") === "1";
let VPICKS = {};
const vLineup = a => {
  const have = Object.keys(VPIECES[a] || {}), w = vWorld();
  if (w === "*") return ["0", ...have];
  if (w !== VMAIN.code) return [have.includes(w) ? w : "0"];
  return (VLINEUP[a] || [VMAIN.code, ...have, "0"]).filter((c, i, all) => all.indexOf(c) === i && (c === "0" || have.includes(c)));
};
const vPick = a => { const l = vLineup(a); return l.includes(VPICKS[a]) ? VPICKS[a] : l[0] || "0"; };
const vLetter = (a, c) => "ABCDEFGH"[vLineup(a).indexOf(c)] || "?";
const vPiece = a => { const c = vPick(a); return c === "0" ? null : VPIECES[a][c]; };
const vRunning = (a, c) => vPick(a) === c;
const vChanged = () => Object.keys(VAREAS).some(a => vPick(a) !== "0");
const vShipped = () => vWorld() === VMAIN.code && Object.keys(VAREAS).every(a => vPick(a) === vLineup(a)[0]);   // exactly what a phone gets: nothing picked anywhere   // is any part of the app not today's?   // is this area on that code right now?
function vBoot() {
  lookBoot();
  try { VPICKS = JSON.parse(localStorage.getItem(PICK_KEY)) || {}; } catch (e) { VPICKS = {}; }
  const took = {}; document.documentElement.classList.add("v-all-" + vWorld());
  Object.keys(VAREAS).forEach(a => {
    const c = vPick(a), p = vPiece(a); document.documentElement.classList.add(`v-${a}-${c}`);
    if (!p) return;
    Object.assign(VIEWS, p.views || {});
    Object.entries(p.fns || {}).forEach(([k, f]) => {
      if (typeof window[k] !== "function" || typeof f !== "function") return console.error(`piece ${c}/${a}: ${k} can't be replaced (not a top-level function)`);
      if (took[k] && window[k] !== f) console.error(`pieces ${took[k]} and ${c}/${a} both replace ${k}`);
      took[k] = c + "/" + a; window[k] = f;
    });
    (p.needs || []).forEach(n => { const run = (VPIECES[n] || {})[vPick(n)] || {}, own = (VPIECES[n] || {})[c] || {}; if (vPick(n) !== c && run.like !== c && own.like !== vPick(n) && !(run.like && run.like === own.like)) console.error(`piece ${c}/${a} needs ${c}/${n}, which isn't vRunning`); });
  });
  Object.keys(VAREAS).forEach(a => { const p = vPiece(a); if (p && p.boot) p.boot(); });
  // Picky's words (ui/walks.js) are written for the app exactly as it ships. Off for the testers, and in every other version or mix
  // (a locked preview's A · B · C picks, the pages from before v0.58): there he'd point at things that aren't where he says.
  if (JUDGE || !vShipped()) { window.guideTip = () => {}; window.tourStart = () => {}; window.pickBtn = () => ""; window.pickyHelp = () => {}; window.tipDid = () => {}; window.slowTip = () => {}; document.documentElement.classList.add("v-notips"); }
}
// ---- Looks: the whole app in another skin. Like light or dark: this phone only, the same on every page of every version. ----
// A look is one stylesheet scoped to html[data-look=<code>] and one look("<code>", { … }) line, both in src/rivals/_looks/.
//   label, note   for the Dev page.
//   top           the color at the very top of the page, which the phone's own bar takes: "#hex", or ["#light", "#dark"].
//   sw            three or four colors for its swatch on the Dev page.
//   dark          "always" = this look has no light side (Light or dark is then left alone, and the app is dark).
//   voice         how this look talks: { "a whole line the app says": "the same thing its way" }. See lookTalk.
//   icons         { name: svg } swapped into ICON when the app opens.   boot()  anything else, once, when the app opens.
// Nothing here runs for the testers, and a look never changes what the app does or where anything is.
const LOOKS = [];
function look(code, o) { if (!o.draft) LOOKS.push({ code, ...o }); }   /* draft: true = not ready to show (the styles are in the file, nothing offers them) */
const lookNow = () => JUDGE ? null : LOOKS.find(l => l.code === lsGet("gig-app-look")) || null;
const lookVoiceOn = () => lsGet("gig-app-look-voice") !== "off";
// Picked on the Dev page. The app reopens where it was (reopen = false leaves that to the caller).
function lookSet(code, re = true) {
  const l = LOOKS.find(x => x.code === code); lsSet("gig-app-look", l ? code : null); lsSet("gig-app-look-dark", l && l.dark === "always" ? "1" : null); if (re) reopen();
}
// The four to pick from, side by side (Options, and small on the last screen of the startup).
const lookPick = () => { const l = lookNow(), cur = l ? l.code : ""; return `<div class="lk-pick" role="group" aria-label="Look">${[{ code: "", label: "Standard", sw: ["#18233D", "#2F6A9E", "#B34A08", "#237347"] }, ...LOOKS].map(x => `<button type="button" class="${x.code === cur ? "on" : ""}" data-lk="${x.code}" aria-pressed="${x.code === cur}" onclick="lookTap('${x.code}')"><span class="lk-sw" aria-hidden="true">${x.sw.map(c => `<i style="background:${c}"></i>`).join("")}</span>${x.label}</button>`).join("")}</div>`; };
function lookTap(code) { const l = lookNow(); if ((l ? l.code : "") === code) return; leaveBox(); owFlush(true); lookSet(code); }
function lookTalkSet(k) { if ((lookVoiceOn() ? "on" : "off") === k) return; lsSet("gig-app-look-voice", k === "off" ? "off" : null); leaveBox(); reopen(); }
// The phone's own bar wears the top's color. Runs when the app opens and whenever light or dark changes.
function lookTop() {
  const l = lookNow(), m = document.querySelector('meta[name="theme-color"]'); if (!m) return;
  const t = l && l.top; m.content = !t ? "#18233D" : Array.isArray(t) ? t[document.documentElement.classList.contains("dark") ? 1 : 0] : t;
}
function lookBoot() {
  const l = lookNow(), h = document.documentElement;
  if (l) h.dataset.look = l.code; else delete h.dataset.look;   // index.html already set it before anything was drawn; this is the check that the look still exists
  themeOn(); if (!l) return;
  if (l.icons) Object.assign(ICON, l.icons);
  if (l.voice && lookVoiceOn()) lookTalk(l.voice);
  if (l.boot) l.boot();
}
// How a look talks. Whole lines only: a piece of text on the page that is exactly one of the keys is shown as its value, as it
// arrives and before it is drawn. Never inside a box you type in, a pick list's choices, or paper (an invoice, a set list, print),
// and never in anything handed to Messages or Mail: those are written elsewhere and stay as they are.
function lookTalk(V) {
  const has = k => Object.prototype.hasOwnProperty.call(V, k);
  const swap = n => { const t = n.nodeValue, k = t.trim(); if (k && has(k) && n.parentElement && !n.parentElement.closest("input,textarea,select,option,script,style,.paper,.setl,#print,[data-plain]")) n.nodeValue = t.replace(k, V[k]); };
  const walk = r => { if (r.nodeType === 3) return swap(r); if (r.nodeType !== 1) return; const w = document.createTreeWalker(r, NodeFilter.SHOW_TEXT); while (w.nextNode()) swap(w.currentNode); };
  new MutationObserver(ms => ms.forEach(m => { if (m.type === "characterData") swap(m.target); else m.addedNodes.forEach(walk); })).observe(document.body, { childList: true, subtree: true, characterData: true });
  walk(document.body);
}
function vSave() { try { localStorage.setItem(PICK_KEY, JSON.stringify(VPICKS)); } catch (e) {} }
// Reopen the app where you are: same tab, same page, same spot. Used after a pick, a change of person, a reset.
function reopen() {
  try { sessionStorage.setItem(RESUME_KEY, JSON.stringify({ tab: nav.tab, stack: nav.stack, y: scrollY, at: Date.now() })); } catch (e) {}
  location.reload();
}
function vPickSet(a, c) { if (vPick(a) === c) return; VPICKS[a] = c; vSave(); reopen(); }
function vWorldSet(c) { if (vWorld() === c) return; if (c === VMAIN.code) delete VPICKS.all; else VPICKS.all = c; vSave(); reopen(); }
function vResume() {
  let r = null; try { r = JSON.parse(sessionStorage.getItem(RESUME_KEY)); sessionStorage.removeItem(RESUME_KEY); } catch (e) {}
  if (!r || Date.now() - r.at > 15000 || !VIEWS[r.tab]) return false;
  const st = (r.stack || []).filter(s => VIEWS[s.view]), lined = history.state && history.state.d === st.length;
  nav = { tab: r.tab, stack: [] };
  st.forEach(s => { nav.stack.push(s); if (!lined) history.pushState({ d: nav.stack.length }, ""); });
  try { render(); } catch (e) { console.error(e); nav = { tab: "home", stack: [] }; render(); return true; }
  scrollTo(0, r.y || 0); return true;
}
// The A · B bar: on a page whose area has more than one version in this build. Previews only, never for the testers.
const vBarsOn = () => !!PREVIEW && !JUDGE && lsGet("gig-app-bars") !== "off";
// What a version is called and what's different about it, in its own words ("0" = today's app).
const vOption = (a, c) => c === "0" ? { label: "Today's app", note: "How it is in the live app." } : { label: "Version " + vLetter(a, c), note: "", ...VPIECES[a][c] };
// The one that's running says its name; the others are just their letter.
const vbar = a => `<div class="vbar" role="group" aria-label="${VAREAS[a].name}: versions"><b>${VAREAS[a].n}</b><span>${VAREAS[a].name}</span>${vLineup(a).map(c => { const on = vPick(a) === c, l = vLetter(a, c), n = esc(vOption(a, c).label); return `<button type="button" class="${on ? "on" : ""}" aria-pressed="${on}" aria-label="${l}: ${n}" onclick="vPickSet('${a}','${c}')">${l}${on ? `<i>${n}</i>` : ""}</button>`; }).join("")}</div>`;
const vBarAreas = here => Object.keys(VAREAS).filter(a => !VAREAS[a].fixed && vLineup(a).length > 1 && (VAREAS[a].at.includes(here) || Object.values(VPIECES[a] || {}).some(p => (p.at || []).includes(here))));
const VHOOKS = [];   // run after every page is drawn, with the page's name (a tab or a page): VHOOKS.push(here => { … })
function vBars() {
  const top = nav.stack[nav.stack.length - 1], here = top ? top.view : nav.tab;
  VHOOKS.forEach(f => { try { f(here); } catch (e) { console.error(e); } });
  if (!vBarsOn()) return;
  const as = vBarAreas(here);
  if (!as.length) return;
  const h = `<div class="vbars">${as.map(vbar).join("")}</div>`, nh = $("#app header.nh");   // the Gigs list keeps its dark top inside a box of its own
  nh ? nh.insertAdjacentHTML("afterend", h) : $("#app").insertAdjacentHTML("afterbegin", h);
}
// "I don't want to track this": one switchboard for every version. D.settings.off = { key: true }. Never deletes anything.
const trackOff = k => !!(D.settings.off && D.settings.off[k]);
// Switched on by hand in Drummer Mode, which leaves it out: remembered in D.settings.on, so a single switch always wins.
function trackSet(k, off) { const o = D.settings.off = D.settings.off || {}, on = D.settings.on = D.settings.on || {}; if (off) { o[k] = true; delete on[k]; } else { delete o[k]; if (!inMode(k)) on[k] = true; } save(); }
// Is this part of the app showing for this person? Off when they said they don't track it, or when Drummer Mode leaves it out.
// Keys: the ones in FEATURES (src/logic/modes.ts) plus any a version adds ("tips", "expenses", "contacts"…).
const shows = k => !trackOff(k) && (inMode(k) || !!(D.settings.on && D.settings.on[k]));
// Handing a message to the phone's own apps. The app never sends anything itself: this opens Messages or Mail with the words
// filled in, the share sheet, or copies them. New code goes through here, so there is one place (and the test phone can see it).
// kind: "sms" | "mail" | "share" | "copy". to = a phone number or an email ("" = let them pick). OUTBOX is what was handed off.
const OUTBOX = [];
function handOff(kind, to, text, subject) {
  OUTBOX.push({ kind, to: to || "", text: text || "", subject: subject || "", at: Date.now() });
  if (kind === "copy") { if (navigator.clipboard) navigator.clipboard.writeText(text || "").then(() => toast("Copied"), () => toast("Couldn't copy. Press and hold the words instead")); return; }
  if (kind === "share" && navigator.share) { navigator.share({ title: subject || undefined, text: text || "" }).catch(() => {}); return; }
  if (kind === "mail") { location.href = `mailto:${encodeURIComponent(to || "")}?subject=${encodeURIComponent(subject || "")}&body=${encodeURIComponent(text || "")}`; return; }
  location.href = `sms:${encodeURIComponent(to || "")}${text ? "&body=" + encodeURIComponent(text) : ""}`;
}
