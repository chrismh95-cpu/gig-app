// Fields a form can't do without: a small * by the label, red with a plain reason when left empty (after you've been in
// the box, or when you tap Save), and back to normal the moment it's filled in.
// rfield(label, box, reason) instead of field(...); `if (!checkReq()) return;` first thing in the save function.
const rfield = (label, inner, why) => `<label class="f req"><span>${label} <b class="ast" aria-hidden="true">*</b></span>${inner}<em class="why" role="alert">${why}</em></label>`;
const reqNote = (more = "") => `<p class="hint reqnote"><b class="ast">*</b> Needed.${more ? " " + more : ""}</p>`;
const reqBox = f => f.querySelector("input,select,textarea");
function reqMark(f, bad) { f.classList.toggle("bad", bad); const e = reqBox(f); if (e) bad ? e.setAttribute("aria-invalid", "true") : e.removeAttribute("aria-invalid"); }
const reqEmpty = f => { const e = reqBox(f); return !!e && !e.value.trim(); };
// Every needed box you can see on the top sheet. Any empty one turns red; the first is brought into view.
function checkReq() {
  const ls = layers(), s = ls[ls.length - 1]; if (!s) return true;
  const bad = [...s.querySelectorAll(".f.req")].filter(f => f.offsetParent && reqEmpty(f));
  bad.forEach(f => reqMark(f, true));
  if (bad.length) centerOn(reqBox(bad[0]));
  return !bad.length;
}
// Say what's wrong with a box that isn't empty (a take-home bigger than the pay). It clears when you type in it.
function reqSay(id, why) { const e = document.getElementById(id), f = e && e.closest(".f.req"); if (!f) return; const w = f.querySelector(".why"); w.dataset.was = w.dataset.was || w.textContent; w.textContent = why; reqMark(f, true); centerOn(e); }
const reqSweep = () => document.querySelectorAll("#sheet .f.req.bad").forEach(f => { if (!reqEmpty(f)) reqMark(f, false); });   // boxes filled in for you
addEventListener("focusout", e => { const f = e.target.closest && e.target.closest(".f.req"); if (f && f.isConnected && reqEmpty(f)) reqMark(f, true); });
["input", "change"].forEach(ev => addEventListener(ev, e => {
  const f = e.target.closest && e.target.closest(".f.req"); if (!f || reqEmpty(f)) return;
  const w = f.querySelector(".why"); if (w.dataset.was) { w.textContent = w.dataset.was; delete w.dataset.was; }
  reqMark(f, false);
}));
