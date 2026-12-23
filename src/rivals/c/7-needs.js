// Version C's Needs you page.
// Needs you: the same door, then the same things as a list. Every line opens the queue at that kind of thing.
function rc_needs() {
  rc_waitTidy(); const L = rc_left("all"), l = rc_lines(L), t = today();
  const row = (t1, t2, fn, n = "") => `<button class="row" onclick="${fn}"><span class="grow"><span class="t1">${t1}</span>${t2 ? `<span class="t2">${t2}</span>` : ""}</span>${n ? `<b class="num">${n}</b>` : ""}${ICON.chev}</button>`;
  let h = moreTop("Needs you") + rc_door();
  const by = [["money", "Money", "Who paid, who's late"], ["gigs", "Gigs", "Inquiries, times, missing details"], ["people", "People", "Clients to check in with"]].map(([k, n, s]) => ({ k, n, s, left: rc_left(k) })).filter(x => x.left.n);
  if (by.length > 1) h += sec("Or just one kind") + `<div class="card">${by.map(x => row(x.n, x.s, `rcq_open('${x.k}')`, x.left.n)).join("")}</div>`;
  const later = D.gigs.filter(g => g.later && g.status !== "cancelled").length, wait = Object.keys(D.wait || {}).filter(k => D.wait[k] > t).length, off = rc_offList().length, rest = [];
  if (wait) rest.push(row("Ask me again now", `${plural(wait, "question")} you put off`, "rc_unwait()"));
  if (later) rest.push(row("Complicated gigs", "Set aside until you feel like it", "laterSheet()", later));
  if (!rc_simple()) {
    const cn = contactNeeds().length, te = trackOff("tips") ? 0 : VG().filter(g => g.tips == null && tipEst(g) > 0).length;
    if (cn) rest.push(row(`${plural(cn, "client")} with no phone or email`, "Add one so you can reach them", "contactSheet()"));
    if (te) rest.push(row(`${plural(te, "tip estimate")} to check`, "Filled in from your usual", "tipVerify()"));
    const grp = {}; D.gigs.forEach(g => { if (g.linkId || g.status === "cancelled" || g.needsInfo) return; const k = normTitle(g.title) + "|" + (g.clientId || ""); (grp[k] = grp[k] || []).push(g); });
    RC_LINK = Object.entries(grp).filter(([k, gs]) => gs.length >= 3 && k[0] !== "|" && !D.dismissed["link:" + k]);
    RC_LINK.slice(0, 3).forEach(([, gs], i) => rest.push(row(`Link ${gs.length} “${esc(gs[0].title)}” gigs`, "Change one, change them all", `linkGroup(RC_LINK[${i}][0])`)));
  }
  if (off) rest.push(row("Things you turned off", "Bring any of them back", "goSpot('options','#o_off')", off));
  if (rest.length) h += sec("When you feel like it") + `<div class="card">${rest.join("")}</div>`;
  if (signedIn() && (SYNC.calUrls || []).length) h += `<button class="btn2 gomore" onclick="calResume()">Reopen the whole calendar sort</button>`;
  return h;
}
let RC_LINK = [];
function rc_unwait() { delete D.wait; save(); rcq_open("all"); }
piece("c", "needs", { label: "One at a time", note: "Everything that needs you is one card with one question, and Back undoes an answer.", views: { admin: rc_needs }, needs: ["more"] });
