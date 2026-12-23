// The app's own pick list, for every <select>. The phone's own menu opened in the wrong spot (up at the top of the screen)
// when a pop-up moved under it: the keyboard closing shifts everything just as the menu opens. Ours is a pop-up like any other.
// The <select> stays the real field: this only shows its options, sets its value and fires the same "change" as before.
let PK = null;   // { sel, q, lim }
function pickOpen(sel) {
  if (sel.disabled || PK) return;
  if (document.activeElement && document.activeElement !== document.body) document.activeElement.blur();
  const l = sel.closest("label"), s = l && l.querySelector("span"), title = (s ? s.textContent.replace("*", "").trim() : "") || sel.getAttribute("aria-label") || "Pick one";
  PK = { sel, q: "", lim: STEP };
  const o = pushSheet(shead(esc(title), `<button class="back" onclick="closeTop()">Cancel</button>`) + (sel.options.length > STEP ? `<label class="f" style="margin:0 0 12px"><input id="pk_q" type="search" placeholder="Find" aria-label="Find" autocomplete="off"></label>` : "") + `<div id="pk_l"></div>`);
  o.classList.add("pkov"); o.dismiss = () => PK = null;
  o.addEventListener("input", e => { if (e.target.id === "pk_q") { PK.q = e.target.value; PK.lim = STEP; pickDraw(); } });
  o.addEventListener("click", e => { const b = e.target.closest("[data-pk]"); if (b) pickSet(+b.dataset.pk); });
  pickDraw();
}
function pickDraw() {
  const all = [...PK.sel.options].map((o, i) => ({ o, i })).filter(({ o }) => !o.disabled && !o.hidden && (!PK.q.trim() || sMatch(sNorm(o.text), sNorm(PK.q).split(" ").filter(Boolean)))), cur = PK.sel.selectedIndex, at = all.findIndex(x => x.i === cur);
  const lim = Math.max(PK.lim, PK.q ? 0 : at + 3), l = all.slice(0, lim); let grp = "", open = false, h = "";
  l.forEach(({ o, i }) => {
    const g = o.parentNode.tagName === "OPTGROUP" ? o.parentNode.label : "";
    if (g !== grp || !open) { h += (open ? "</div>" : "") + (g ? `<div class="kicker" style="margin:14px 6px 6px">${esc(g)}</div>` : "") + `<div class="card"${open && !g ? ' style="margin-top:12px"' : ""}>`; grp = g; open = true; }
    h += `<button type="button" class="row pk-o" data-pk="${i}" aria-pressed="${i === cur}"><span class="grow t1">${esc(o.text)}</span>${i === cur ? ICON.check : ""}</button>`;
  });
  $("#pk_l").innerHTML = (h ? h + "</div>" : `<div class="card">${empty("Nothing by that name.")}</div>`) + (all.length > l.length ? `<button type="button" class="btn2 gomore" onclick="PK.lim+=STEP;pickDraw()">Show more · ${all.length - l.length}</button>` : "");
}
function pickSet(i) {
  const { sel } = PK; closeTop(); if (!sel.isConnected || sel.selectedIndex === i) return;
  sel.selectedIndex = i; sel.dispatchEvent(new Event("input", { bubbles: true })); sel.dispatchEvent(new Event("change", { bubbles: true }));
}
// Taps go through feel.js (FAST has "select"), a mouse through here; both keep the phone's own menu from opening.
addEventListener("mousedown", e => { if (e.target.closest("select")) e.preventDefault(); });
addEventListener("click", e => { const s = e.target.closest && e.target.closest("select"); if (s) { e.preventDefault(); pickOpen(s); } });
addEventListener("keydown", e => { if (e.target.matches && e.target.matches("select") && [" ", "Enter", "ArrowDown", "ArrowUp"].includes(e.key)) { e.preventDefault(); pickOpen(e.target); } });
