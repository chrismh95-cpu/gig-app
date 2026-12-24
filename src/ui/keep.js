// What you type counts. Leaving a box, a pop-up or a page any way but Cancel keeps what's in it. Three kinds of places:
//  1) A box with its own Add button: give it data-add="fn" (fn also in ADDS). Leaving the box is the same as tapping Add.
//  2) A pop-up with a Save button (.sbtn): a tap outside, a drag down or the phone's back swipe is the same as tapping Save, if you
//     changed something. Whatever Save refuses keeps the pop-up open. Its top button says Cancel: that one throws it away.
//     data-keep="…" on the button = leaving does something else (KEEPS). data-nokeep = leaving never presses it: it sends,
//     deletes, changes a password or changes other gigs.
//  3) A page with a Save button: data-save="page" data-scope="id prefix of its boxes". Each box is saved as you leave it, with no redraw.
// A new Add box, Save button or page follows one of these three. tests/touch/keep.test.ts checks every one it can find.
const ADDS = { suPerson, suVenue, packAdd, reasonAdd, addCal: e => { if (/^(webcal|https?):\/\/\S+\.\S+/i.test(e.value.trim())) addCal(e.id); } };   // a half-typed link isn't sent anywhere
const PAGE_SAVE = { profile: saveProfile, tiers: saveTiers, car: carSave, invset: invSetSave };
const KEEPS = { tips: { go: () => tipVerifySave(true) }, batch: { go: bLeave }, clients: { go: qbLeave }, draft: { go: () => { ibRead(); saveDraft(); }, typed: () => !!IV && ivKey(IV.v) !== IV.base } };
const pageSave = e => e && e.id && e.closest("#app") ? [...document.querySelectorAll("#app [data-save]")].find(b => e.id.startsWith(b.dataset.scope)) : null;
const keepable = e => !!e && !!e.dataset && (!!e.dataset.add || !!pageSave(e));

// ---- 1 and 3: one box ----
let KP = null, KDOWN = false;   // KP = the box just left. It waits for the tap that left it, so nothing moves under that finger.
function keepBox(e) {
  if (!e || !e.isConnected) return;
  if (e.dataset.add) { const v = e.value.trim(); if (!v || e.tried === v) return; e.tried = v; return void ADDS[e.dataset.add](e); }
  const b = pageSave(e); if (b && e.was !== undefined && e.value !== e.was) { e.was = e.value; const f = PAGE_SAVE[b.dataset.save]; f(true); [].concat(DOES[f.name] || []).forEach(tipOff); }   // Picky's card about it is done too: gone the next time the page draws, not from under you
}
function keepFlush() { if (!KP) return; const e = KP.e; clearTimeout(KP.t); KP = null; keepBox(e); }
function keepSoon() { if (!KP) return; if (KDOWN) return void (KP.t = setTimeout(keepSoon, 60)); if (document.activeElement === KP.e) return void (KP = null); keepFlush(); }   // still active = you only switched apps
["pointerdown", "pointerup", "pointercancel"].forEach((k, i) => addEventListener(k, () => KDOWN = !i, true));
addEventListener("focusin", e => { if (pageSave(e.target)) e.target.was = e.target.value; });
addEventListener("input", e => { if (e.target.dataset && e.target.dataset.add) e.target.tried = undefined; });
addEventListener("change", e => { const t = e.target; if (t.matches("select") && !t.hasAttribute("onchange") && pageSave(t)) PAGE_SAVE[pageSave(t).dataset.save](true); });
addEventListener("focusout", e => { if (!keepable(e.target)) return; if (KP && KP.e !== e.target) keepFlush(); if (KP) clearTimeout(KP.t); KP = { e: e.target, t: setTimeout(keepSoon, 60) }; });
// A tap on a button keeps the box first, then the button does its job (many buttons act before the box even loses focus).
addEventListener("click", ev => {
  const e = KP ? KP.e : document.activeElement, t = ev.target; if (!e || !e.isConnected || !e.closest || t === e || !t.closest) return;
  const add = e.dataset.add, page = e.closest("#app") && e.matches("input,textarea"), l = e.closest("label"); if (!add && !page || l && l.contains(t)) return;
  const b = t.closest("button,a") || (t.matches(".ov") ? t : null), drop = () => { if (KP) clearTimeout(KP.t); KP = null; };
  if (b && (add ? (b.getAttribute("onclick") || "").includes(add + "(") : b === pageSave(e))) { drop(); e.tried = e.value.trim(); e.was = e.value; return; }   // its own button
  if (add && b && b.textContent.trim() === "Cancel") { drop(); e.value = ""; return; }
  if (b) return add ? (drop(), keepBox(e)) : leaveBox();
  // A checkbox, or a plain spot: after the tap is done, so a list that redraws can't swallow the tick.
  setTimeout(() => { if (KP && KP.e === e) keepFlush(); else keepBox(e); }, 0);
}, true);
// Going somewhere else: whatever box is active is left first, while it still exists.
function leaveBox() { const a = document.activeElement; if (a && a.closest && a.matches("input,textarea") && (a.dataset.add || a.closest("#app"))) a.blur(); keepFlush(); }

// ---- 2: a whole pop-up ----
const topLayer = () => layers().at(-1), keepBtn = o => o && o.querySelector(".sbtn:not([data-nokeep]),[data-keep]");
// What's filled in, picked and ticked. Empty boxes don't count, so "+ Another phone" alone isn't a change.
const keepSnap = o => [...o.querySelectorAll("input,select,textarea")].filter(e => !e.hasAttribute("data-own") && (/^(checkbox|radio)$/.test(e.type) ? e.checked : e.value.trim())).map(e => `${e.id || e.className}=${e.value.trim()}`).join("\n") + [...o.querySelectorAll(".seg .on,.unit .on,.invt.on,.chip.on")].map(e => e.textContent).join("|");
// Taken at your first touch in the pop-up, before it changes anything.
["touchstart", "mousedown", "focusin"].forEach(k => $("#sheet").addEventListener(k, e => { const o = e.target.closest(".ov"); if (o && o.was === undefined && keepBtn(o)) o.was = keepSnap(o); }, { capture: true, passive: true }));
// Practicing with Picky (ui/walks.js, practice: 1): whichever way you leave that pop-up, nothing is written down.
function practicing(o) { const s = tstep(), p = s && s.p.pop; return !!p && !!p.practice && !!o && !!o.querySelector(p.is); }
function typedIn(o) { if (practicing(o)) return false; const b = keepBtn(o), k = b && KEEPS[b.dataset.keep]; return !!b && (k && k.typed ? k.typed() : o.was !== undefined && keepSnap(o) !== o.was); }
function leaveTop() {
  leaveBox(); const o = topLayer(); if (!typedIn(o)) return closeTop();
  const b = keepBtn(o), k = KEEPS[b.dataset.keep]; document.querySelectorAll(".toast").forEach(x => x.remove()); if (k) k.go(); else b.click();
  setTimeout(() => { if ($(".toast") || $("#ask")) return; if (!o.isConnected) toast("Saved"); else if (o === topLayer() && o.querySelector(".f.req.bad")) toast("Fill in the red ones, or tap Cancel"); }, 0);
}
