// Marketing: keeping the work coming. Its own Needs you (clients who've gone quiet) and where your clients come from.
// Check-ins are the lowest priority there is: Home only shows them when nothing else needs you; the Needs you page lists them under People.
function marketingNeeds() {
  const t = today(), N = [];
  D.clients.forEach(c => {
    const s = stats(c.id), key = "check:" + c.id + ":" + s.last; if (D.dismissed[key]) return;
    if (s.n >= 5 && !s.next && s.last && diff(t, s.last) > 60) {
      const p = primary(c);
      N.push({ pri: 1, urg: -diff(t, s.last), ease: 1, key, title: "Check in with " + c.name, html: `<div class="row">${ring(c.name, s.tier)}<div class="grow"><div class="t1">Check in with ${esc(c.name)}</div><div class="t2">Steady client, quiet since ${fshort(s.last)}</div></div>${p && p.phone ? `<a class="btn2 sm" href="${smsHref(p.phone, `Hi ${p.name.split(" ")[0]}! Hope things are good at ${c.name}. Want to get some dates on the calendar?`)}">Text</a>` : ""}</div>` });
    }
  });
  return N.sort((a, b) => b.urg - a.urg);
}
VIEWS.marketing = () => {
  const N = marketingNeeds(); NEEDS = {}; N.forEach(x => NEEDS[x.key] = x);
  let h = moreTop("Marketing") + sec("Needs you", N.length || "");
  h += `<div class="card">${capList("mkneed", N.map(needRow), empty("No one to chase. Steady clients show up here when they've gone quiet for two months."))}</div>`;
  // Where clients come from: "Found via" on each client's page, with what they've brought in over the last 12 months.
  const by = {}; let blank = 0;
  D.clients.forEach(c => { if (!c.lead) { blank++; return; } const x = by[c.lead] = by[c.lead] || { n: 0, sum: 0 }; x.n++; x.sum += stats(c.id).total || 0; });
  const rows = Object.entries(by).sort((a, b) => b[1].sum - a[1].sum || b[1].n - a[1].n);
  h += `<div id="leads">${sec("Where clients come from", rows.length ? "last 12 months" : "")}</div>`;
  h += `<div class="card">${rows.map(([k, x]) => `<div class="row"><div class="grow"><div class="t1">${esc(k)}</div><div class="t2">${x.n} client${x.n === 1 ? "" : "s"}</div></div><b class="num">${money(Math.round(x.sum))}</b></div>`).join("") || empty("Nothing yet. On a client's page, “Found via” says how you met; it adds up here.")}</div>`;
  if (rows.length && blank) h += `<p class="hint" style="margin:8px 6px 0">Your take-home. ${blank} client${blank === 1 ? " has" : "s have"} no “Found via” yet: it's on their page, near the bottom.</p>`;
  return h;
};
