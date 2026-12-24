// Needs you: B's rows (tap for more, the dots or a pull left to make one go away), asked as questions (C's wording),
// and without the chores nobody did: "Link 7 gigs?" is gone from the list (linking is still on a gig's page and in Select).
const FK_ASKS = { client: n => n === 1 ? "Who booked this gig?" : `Who booked these ${n} gigs?`, pay: n => n === 1 ? "What did this gig pay?" : `What did these ${n} gigs pay?`, venue: n => n === 1 ? "Where was this gig?" : `Where were these ${n} gigs?`, who: n => n === 1 ? "Who played this gig?" : `Who played these ${n} gigs?`, paid: n => n === 1 ? "Did this gig get paid?" : `Did these ${n} gigs get paid?` };
function fk_needsYou() {
  const asks = [rb_on("clients") && "who booked them", rb_on("pay") && "what they paid"].filter(Boolean).join(" and ");
  return rb_needsYou().filter(x => {
    if ((x.key || "").startsWith("link:")) return false;
    // Drummer Mode: whoever calls you is in your phone already. No "needs a contact … to invoice".
    if (rb_simple() && /needs? a contact</.test(x.html || "")) return false;
    // A gig tidied up or typed in one line, with the place left blank on purpose: no "needs a venue" a week before it.
    if (/^info:/.test(x.key || "")) { const g = gig(x.key.split(":")[1]); if (g && g.quick && g.start && g.skip && g.skip.venue) return false; }
    return true;
  }).map(x => {
    // "Resume sorting 6" told nobody what it was.
    if (/Resume sorting <span class="cnt">\d+<\/span>/.test(x.html || "")) return { ...x, html: x.html.replace(/Resume sorting <span class="cnt">(\d+)<\/span>/, (_, n) => `${n} ${D.gigs.some(g => g.calKey) ? "other " : ""}calendar ${n === "1" ? "event" : "events"} might be ${n === "1" ? "a gig" : "gigs"}`).replace(/<div class="t2">\d+ calendar events? the AI wasn't sure about\. Gig or not\?/, `<div class="t2">${D.gigs.some(g => g.calKey) && !D.gigs.some(g => g.needsInfo) ? "Your gigs are all set. These are extras: gig or not?" : "Gig or not? One tap each"}`).replace(">Sort<", ">Answer<") };
    if (x.fresh) return { ...x, html: x.html.replace(/Missing: [^<]*/, asks ? "One screen: " + asks : "One screen to look them over") };   // what the tidy-up really asks
    const k = (x.nid || "").startsWith("need:") ? x.nid.slice(5) : "", n = +(/^(\d+)/.exec(x.title || "") || [])[1]; if (!FK_ASKS[k] || !n) return x;
    const title = FK_ASKS[k](n); return { ...x, title, html: x.html.replace(`<div class="t1">${x.title}</div>`, `<div class="t1">${title}</div>`).replace(">Fill in<", ">Answer<") };
  });
}
// The Needs you page: B's, minus the two chips the one-screen tidy-up never asks about.
function fk_admin() { return rb_admin().replace(/<button type="button" class="chip[^>]*onclick="rb_ask\('(?:bands|venues)'\)"[\s\S]*?<\/button>/g, ""); }
// Money: B's page, with the month said the honest way (played so far against last month, what's booked shown as still to come),
// and no "nobody owes you" while there are played gigs with no pay written down (said once, with one button).
function fk_money() {
  const t = today(), m = t.slice(0, 7);
  // Who owes you comes first (it's the thing to act on), every row on one line; then the month, by what's played.
  /* What's late out of the total, when it isn't all of it: the question behind "who owes me". */
  const lateOf = l => { const late = rb_on("invoices") ? l.filter(isLate).reduce((a, g) => a + owed(g), 0) : 0, all = l.reduce((a, g) => a + owed(g), 0); return late && late < all ? `<span class="rb-late fk-lateof"><b class="num">${money(late)}</b> late</span>` : ""; };
  let h = rb_money({ owedFirst: true, noSend: true, owe: fk_oweRow, oweN: 5, noYear: true, tilesLow: true, oweHead: lateOf, first: fk_made }); if (!rb_on("pay") || rb_on("expenses") && ui.moneySide === "exp") return h;
  const act = ui.moneyAct || "all";
  const blank = VG().filter(g => (act === "all" || g.act === act) && counts(g) && g.date < t && g.status !== "paid" && !+g.pay && !(g.skip && g.skip.pay)).length;
  if (blank) { const h2 = h.replace(/<div class="card pad rb-quietline" id="owes">[\s\S]*?<\/div>/, () => `<div class="card pad rb-quietline" id="owes"><span class="grow">Nothing owed that's written down. ${plural(blank, "played gig")} ${blank === 1 ? "has" : "have"} no pay yet.</span><button class="btn2 sm" onclick="fk_fillPay()">Fill in</button></div>`);
    if (h2 !== h) h = h2.replace(/<div class="card pad rb-quietline"><span class="grow">[^<]*with no pay written down\.<\/span>[\s\S]*?<\/div>/, ""); else { /* Nothing owed and nothing paid yet: filling in the pay is the one useful thing here, so it leads the page. */
      const top = !h.includes('id="owes"'); let row = "";
      h = h.replace(/<div class="card pad rb-quietline"><span class="grow">[^<]*with no pay written down\.<\/span>[\s\S]*?<\/div>/, x => { row = x.replace(/onclick="[^"]*"/, 'onclick="fk_fillPay()"'); return top ? "" : row; });
      if (top && row) h = h.replace('<div class="rb-first', () => row.replace('rb-quietline"', 'rb-quietline fk-blank"') + '<div class="rb-first'); } }
  return h;
}
// "Fill in" for played gigs with no pay: the tidy-up while they're fresh from the calendar, the one-box-per-name pop-up when it has them,
// and otherwise (a gig already marked Invoiced) the gig's own pay box.
function fk_fillPay() {
  if (rb_freshGigs().length) return batchFill(); if (needGigs("pay").length) return needSheet("pay");
  const t = today(), g = VG().filter(x => counts(x) && x.date < t && x.status !== "paid" && !+x.pay && !(x.skip && x.skip.pay)).sort((a, b) => b.date.localeCompare(a.date))[0]; if (g) { openGig(g.id); gigEdit(g.id, "pay"); }
}

// Options without the second door to What I track: More already opens with it.
function fk_options() { return rb_dom(rb_options(), f => { const m = f.querySelector("#o_mode"); if (m) m.remove(); }); }
// A client's page: who they are, what they owe, how to reach them, their gigs. The rest (venues, referrals, follow-up, stats, the chart, why this tier)
// sits behind one row. Open it once and it stays open on this phone; a pointer to something inside opens it by itself.
function fk_client(id) {
  const h = rb_client(id); if (!client(id)) return h;
  return rb_dom(h, f => {
    /* Two things nobody needs told: that a name can be tapped, and who gets invoices when you don't send any. */
    f.querySelectorAll(".t2").forEach(e => { if (e.textContent.trim() === "Tap to rename") e.remove(); }); if (!rb_on("invoices")) f.querySelectorAll(".tag.ap").forEach(e => e.remove());
    const kids = [...f.children], isHead = (e, re) => { const s = e.matches(".sec") ? e : e.querySelector(":scope > .sec, :scope > div > .sec"); return !!s && re.test(s.textContent.trim()); };
    const i0 = kids.findIndex(e => e.id === "c_sent" || e.id === "c_mk" || isHead(e, /^(venues|referrals|marketing|fun stats|your take-home)/i) || e.matches("details")), del = kids.findIndex(e => e.matches("button.danger")), part = i0 < 0 ? [] : kids.slice(i0, del < 0 ? kids.length : del);
    if (part.length < 3) return;   /* nothing much to tuck away: leave the page as it is */
    const names = part.map(e => { const s = e.matches(".sec") ? e : e.matches("details") ? null : e.querySelector(":scope > .sec, :scope > div > .sec"); return s ? (s.childNodes[0] || s).textContent.trim() : ""; }).filter(Boolean).map(x => /^marketing/i.test(x) ? "follow-up" : /^your take-home/i.test(x) ? "" : x.toLowerCase()).filter(Boolean);
    const d = document.createElement("details"); d.className = "fk-cmore"; d.id = "c_more"; if (lsGet("gig-app-cmore") === "1" || TOUR || ui.show) d.setAttribute("open", "");
    d.setAttribute("ontoggle", "if(!TOUR)lsSet('gig-app-cmore',this.open?'1':null)");
    d.innerHTML = `<summary><span class="grow"><span class="t1">More about them</span><span class="t2 ell">${esc(names.join(", ").replace(/^./, c => c.toUpperCase()))}</span></span>${ICON.chev}</summary>`;
    kids[i0].before(d); part.forEach(e => d.append(e));
  });
}
