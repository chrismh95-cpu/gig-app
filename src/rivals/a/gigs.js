// The Gigs list: today's list, with each card asking its own one question. Gigs you've played and not been paid for wait on top of
// what's coming up (still one list, in date order), so last night's is right there.
const ra_gigRow0 = gigRow, ra_gigs0 = VIEWS.gigs;
function ra_gigRow(g, o = {}) {
  let h = ra_gigRow0(g, o);
  if (!(+g.pay) && !o.owed) h = h.replace(/<span class="pill num p-none">\$0<\/span>/, "");   // no pay written down: no "$0"
  if (ra_simple()) h = h.replace('<span class="dot d-blue"></span>Invoiced', '<span class="dot d-yellow"></span>Not paid yet');   // Drummer Mode has no invoice words
  h = h.replace(gno(g), "");                                                                  // the number lives on the gig's page
  return o.sel || o.owed || g.needsInfo && !g.pay ? h : h + ra_ask(g);
}
function ra_gigs() {
  let h = ra_gigs0();
  if (ui.gigWhen !== "up" || SEL.for || ui.gigSort !== "date" || ui.gigRev) return h;
  const from = addD(today(), -45), wait = VG().filter(g => gigMatch(g) && (ra_step(g) === "paid" && !g.needsInfo && g.date >= from || RA.settled[g.id] && g.date < today())).sort((a, b) => a.date.localeCompare(b.date)).slice(-4);
  if (!wait.length) return h;
  const cards = wait.map(g => `<div data-id="${g.id}" data-d="${g.date}" class="card tl-i">${gigRow(g)}</div>`).join("") + `<div class="nowline">Coming up</div>`;
  if (h.includes('id="glist"><div class="tl">')) return h.replace('id="glist"><div class="tl">', '$&' + cards.replace(/\$/g, "$$$$"));
  return h;
}
piece("a", "gigs", { label: "Cards that ask", note: "Each gig asks its one question on its own card: paid, or is it a yes.", views: { gigs: ra_gigs }, fns: { gigRow: ra_gigRow } });
