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
// A swipe left on a card opens what you can do with that gig. Everything in it is also on the gig's own page.
function ra_cardMenu(id) {
  const g = gig(id), c = client(g.clientId), k = c && (primary(c) || {}), ph = k && phonesOf(k)[0], to = addressOf(g) || venueLabel(g), row = (fn, t, s = "") => `<button class="row" onclick="${fn}"><div class="grow"><div class="t1">${t}</div>${s ? `<div class="t2">${s}</div>` : ""}</div>${ICON.chev}</button>`;
  openSheet(shead(esc(g.title)) + `<p class="ra-lead">${fdate(g.date)}${g.start ? ", " + ftime(g.start) : ""}</p>${ra_ask(g) ? `<div class="card ra-mq">${ra_ask(g)}</div>` : ""}<div class="card">` +
    (to && !ra_played(g) ? `<a class="row" href="https://maps.apple.com/?daddr=${encodeURIComponent(to)}&dirflg=d" target="_blank" rel="noopener"><div class="grow"><div class="t1">Directions</div><div class="t2">${esc(to)}</div></div>${ICON.chev}</a>` : "") +
    (ph ? `<a class="row" href="sms:${esc(String(ph).replace(/[^\d+]/g, ""))}"><div class="grow"><div class="t1">Text ${esc(k.name.split(" ")[0] || c.name)}</div></div>${ICON.chev}</a>` : "") +
    (g.status === "paid" ? "" : row(`gigEdit('${id}','when')`, "Change the day or time")) + row(`closeSheet();openGig('${id}')`, "Go to gig") +
    (["cancelled", "paid"].includes(g.status) ? "" : row(`ra_set('${id}','cancelled','Cancelled')`, "It got cancelled")) + `</div>`);
}
function ra_gigs() { const h = ra_list(); return SEL.for ? h : h.replace(/<div (data-id="[^"]*"[^>]*class="card tl-i)/g, '<div data-sw="card" $1'); }
function ra_list() {
  let h = ra_gigs0();
  if (ui.gigWhen !== "up" || SEL.for || ui.gigSort !== "date" || ui.gigRev) return h;
  const from = addD(today(), -45), wait = VG().filter(g => gigMatch(g) && (ra_step(g) === "paid" && !g.needsInfo && g.date >= from || RA.settled[g.id] && g.date < today())).sort((a, b) => a.date.localeCompare(b.date)).slice(-4);
  if (!wait.length) return h;
  const cards = wait.map(g => `<div data-id="${g.id}" data-d="${g.date}" class="card tl-i">${gigRow(g)}</div>`).join("") + `<div class="nowline">Coming up</div>`;
  if (h.includes('id="glist"><div class="tl">')) return h.replace('id="glist"><div class="tl">', '$&' + cards.replace(/\$/g, "$$$$"));
  return h;
}
piece("a", "gigs", { label: "Cards that ask", note: "Each gig asks its one question on its own card: paid, or is it a yes.", views: { gigs: ra_gigs }, fns: { gigRow: ra_gigRow } });
