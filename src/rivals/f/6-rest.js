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
    if (/Resume sorting <span class="cnt">\d+<\/span>/.test(x.html || "")) return { ...x, html: x.html.replace(/Resume sorting <span class="cnt">(\d+)<\/span>/, (_, n) => `${n} calendar ${n === "1" ? "event" : "events"} might be ${n === "1" ? "a gig" : "gigs"}`).replace(/<div class="t2">\d+ calendar events? the AI wasn't sure about\. Gig or not\?/, `<div class="t2">Gig or not? One tap each`).replace(">Sort<", ">Answer<") };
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
  let h = rb_money({ owedFirst: true, owe: fk_oweRow, oweN: 5, year: "What came in, last 12 months", first: (gs, act) => fk_month(act, `go('month','${m}')`) }); if (!rb_on("pay") || rb_on("expenses") && ui.moneySide === "exp") return h;
  const act = ui.moneyAct || "all";
  const blank = VG().filter(g => (act === "all" || g.act === act) && counts(g) && g.date < t && g.status !== "paid" && !+g.pay && !(g.skip && g.skip.pay)).length;
  if (blank) { const h2 = h.replace(/<div class="card pad rb-quietline" id="owes">[\s\S]*?<\/div>/, () => `<div class="card pad rb-quietline" id="owes"><span class="grow">Nothing owed that's written down. ${plural(blank, "played gig")} ${blank === 1 ? "has" : "have"} no pay yet.</span><button class="btn2 sm" onclick="fk_fillPay()">Fill in</button></div>`);
    if (h2 !== h) h = h2.replace(/<div class="card pad rb-quietline"><span class="grow">[^<]*with no pay written down\.<\/span>[\s\S]*?<\/div>/, ""); else h = h.replace(/(with no pay written down\.<\/span><button class="btn2 sm" onclick=")[^"]*(")/, "$1fk_fillPay()$2"); }
  return h;
}
// "Fill in" for played gigs with no pay: the tidy-up while they're fresh from the calendar, the one-box-per-name pop-up when it has them,
// and otherwise (a gig already marked Invoiced) the gig's own pay box.
function fk_fillPay() {
  if (rb_freshGigs().length) return batchFill(); if (needGigs("pay").length) return needSheet("pay");
  const t = today(), g = VG().filter(x => counts(x) && x.date < t && x.status !== "paid" && !+x.pay && !(x.skip && x.skip.pay)).sort((a, b) => b.date.localeCompare(a.date))[0]; if (g) { openGig(g.id); gigEdit(g.id, "pay"); }
}
