// Slide-up sheets: stacking, closing, dragging the top bar down to close, coming back to the sheet you were on.
// Sheets stack. openSheet() fills the top sheet (or opens one); pushSheet() opens a new one ON TOP, leaving the one
// underneath exactly as it was (typing, scroll, checkboxes). closeTop() goes back to it; closeSheet() closes them all.
const layers = () => [...$("#sheet").children];
function pushSheet(html) {
  layers().forEach(l => l.classList.add("under"));
  const o = document.createElement("div");
  o.className = "ov enter";
  o.innerHTML = `<div class="sheet" role="dialog" aria-modal="true"></div>`;
  o.addEventListener("click", e => { if (e.target === o) leaveTop(); });
  $("#sheet").appendChild(o); layersInert();
  if (html != null) openSheet(html);
  return o;
}
function openSheet(html) {
  const ls = layers(), o = ls[ls.length - 1] || pushSheet(), s = o.querySelector(".sheet");
  // Re-drawing the same sheet (a toggle, a new row) keeps your place; a different sheet starts at the top.
  const title = s.querySelector("h2"), same = title && html.includes(`<h2>${title.innerHTML}</h2>`), y = s.scrollTop;
  // The grab handle, the title and Close stay frozen at the top while the sheet scrolls.
  const m = html.match(/^<div class="shead">[\s\S]*?<\/h2>[\s\S]*?<\/div>/);
  s.innerHTML = `<div class="shtop"><div class="grab"></div>${m ? m[0] : ""}</div>${m ? html.slice(m[0].length) : html}`;
  if (!same) o.was = undefined;
  // A pop-up you can save: its way out without saving says Cancel (ui/keep.js).
  const x = s.querySelector(".shtop .back"); if (x && x.textContent === "Close" && x.getAttribute("onclick") === "closeTop()" && keepBtn(o)) x.textContent = "Cancel";
  s.scrollTop = same ? y : 0; fitSoon();
}
// A sheet can say what leaving it means (o.dismiss): Cancel, a tap outside and a drag down all end up here (the last two by way
// of leaveTop in keep.js, which saves first if you typed something).
function closeTop() {
  const ls = layers(), top = ls[ls.length - 1], d = top && top.dismiss; if (d) top.dismiss = null;
  if (ls.length <= 1) closeSheet(); else { top.remove(); ls[ls.length - 2].classList.remove("under"); layersInert(); }
  if (d) d();
}
function closeSheet() { if (!layers().length) return; PK = null; $("#sheet").innerHTML = ""; layersInert(); }
// Pull a sheet down by its top bar (grab handle + title) to close it, like iOS. Same as tapping outside.
let sd = null;
addEventListener("touchstart", e => { const t = e.target.closest && e.target.closest(".shtop"); if (!t || e.touches.length > 1) return sd = null; const s = t.closest(".sheet"); sd = { s, y: e.touches[0].clientY, dy: 0, t: Date.now() }; }, { passive: true });
addEventListener("touchmove", e => { if (!sd) return; sd.dy = Math.max(0, e.touches[0].clientY - sd.y); if (sd.dy > 4) { sd.s.style.transition = "none"; sd.s.style.transform = `translateY(${sd.dy}px)`; } }, { passive: true });
addEventListener("touchend", () => {
  if (!sd) return; const { s, dy, t } = sd; sd = null; if (dy <= 4) return;
  s.style.transition = ""; const fling = dy > 30 && dy / Math.max(1, Date.now() - t) > 0.6;
  if ((dy > 110 || fling) && typedIn(s.parentNode)) { s.style.transform = ""; leaveTop(); }
  else if (dy > 110 || fling) { leaveBox(); s.style.transform = "translateY(110%)"; setTimeout(closeTop, 200); } else s.style.transform = "";
});
// A sheet can open another sheet (say, a new group while sorting a gig) and come back with what you'd typed still there.
let REOPEN = null; // older code still sets this; sheets now stack instead of being re-drawn
function sheetPush() { pushSheet(); }
// Close the sheet on top and hand its result to the one underneath (say, the new group gets picked).
function sheetPop(patch = {}) {
  closeTop();
  Object.entries(patch).forEach(([k, v]) => {
    const e = document.getElementById(k); if (!e) return;
    if (e.tagName === "SELECT" && v && ![...e.options].some(o => o.value === v)) {
      const thing = band(v) || client(v) || venue(v) || {}, o = new Option(thing.name || v, v), nw = [...e.options].find(o => o.value === "__new");
      e.insertBefore(o, nw ? nw.nextSibling : null);
    }
    if (e.value !== String(v)) { e.value = v; e.dispatchEvent(new Event("change", { bubbles: true })); }
  });
}
// Edit one piece of a venue, musician or band from its page (no pencil, no big form).
const partSheet = (title, body, save) => pushSheet(shead(title) + body + `<button class="btn sbtn" onclick="${save}">Save</button>`);
const has = k => !!document.getElementById(k);

// ---- The app's own "are you sure?" (never the browser's confirm / alert pop-up; a test fails if one comes back) ----
// if (!await ask("Delete this gig?", "", { yes: "Delete", danger: true })) return;
// Sits above everything, sheets included. Tapping outside = no, unless `must` (then only a button answers).
// `no: ""` leaves one button: a plain message. Two at once wait their turn.
let ASK = null, askLine = Promise.resolve();
function ask(title, body = "", opts = {}) { return askLine = askLine.then(() => askShow(title, body, opts)); }
function askShow(title, body, { yes = "OK", no = "Cancel", danger = false, must = false } = {}) {
  return new Promise(done => {
    const o = document.createElement("div"); o.className = "askov"; o.id = "ask";
    o.innerHTML = `<div class="askbox" role="alertdialog" aria-modal="true" aria-labelledby="ask_t"><h2 id="ask_t">${esc(title)}</h2>${String(body).split("\n").filter(x => x.trim()).map(p => `<p>${esc(p)}</p>`).join("")}<div class="btns${(yes + no).length > 24 ? " tall" : ""}">${no ? `<button class="btn2" id="ask_no">${esc(no)}</button>` : ""}<button class="btn${danger ? " red" : ""}" id="ask_yes">${esc(yes)}</button></div></div>`;
    ASK = { must, end(v) { ASK = null; o.remove(); layersInert(); done(v); } };
    o.addEventListener("click", e => { if (e.target.closest("#ask_yes")) ASK.end(true); else if (e.target.closest("#ask_no") || (e.target === o && !must)) ASK.end(false); });
    o.addEventListener("touchmove", e => { if (e.cancelable) e.preventDefault(); }, { passive: false });
    if (document.activeElement && document.activeElement.blur) document.activeElement.blur();
    document.body.appendChild(o); layersInert();
  });
}
