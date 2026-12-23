// Needs you: B's rows (tap for more, the dots or a pull left to make one go away), asked as questions (C's wording),
// and without the chores nobody did: "Link 7 gigs?" is gone from the list (linking is still on a gig's page and in Select).
const FK_ASKS = { client: n => n === 1 ? "Who booked this gig?" : `Who booked these ${n} gigs?`, pay: n => n === 1 ? "What did this gig pay?" : `What did these ${n} gigs pay?`, venue: n => n === 1 ? "Where was this gig?" : `Where were these ${n} gigs?`, who: n => n === 1 ? "Who played this gig?" : `Who played these ${n} gigs?`, paid: n => n === 1 ? "Did this gig get paid?" : `Did these ${n} gigs get paid?` };
function fk_needsYou() {
  return rb_needsYou().filter(x => !(x.key || "").startsWith("link:")).map(x => {
    const k = (x.nid || "").startsWith("need:") ? x.nid.slice(5) : "", n = +(/^(\d+)/.exec(x.title || "") || [])[1]; if (!FK_ASKS[k] || !n) return x;
    const title = FK_ASKS[k](n); return { ...x, title, html: x.html.replace(`<div class="t1">${x.title}</div>`, `<div class="t1">${title}</div>`).replace(">Fill in<", ">Answer<") };
  });
}
// Money: B's page, with the month said the honest way (played so far against last month, what's booked shown as still to come),
// and no "nobody owes you" while there are played gigs with no pay written down.
function fk_money() {
  let h = rb_money(); if (!rb_on("pay") || rb_on("expenses") && ui.moneySide === "exp") return h;
  const act = ui.moneyAct || "all", t = today(), m = t.slice(0, 7);
  h = h.replace(/<div class="rb-first">(?:<button[\s\S]*?<\/button>)?<\/div>/, () => `<div class="rb-first">${fk_month(act, `go('month','${m}')`)}</div>`);
  const blank = VG().filter(g => (act === "all" || g.act === act) && counts(g) && g.date < t && g.status !== "paid" && !+g.pay && !(g.skip && g.skip.pay)).length;
  if (blank) h = h.replace(/<div class="card pad rb-quietline" id="owes">[\s\S]*?<\/div>/, () => `<div class="card pad rb-quietline" id="owes"><span class="grow">Nothing owed that's written down. ${plural(blank, "played gig")} ${blank === 1 ? "has" : "have"} no pay yet.</span><button class="btn2 sm" onclick="needSheet('pay')">Fill in</button></div>`);
  return h;
}
