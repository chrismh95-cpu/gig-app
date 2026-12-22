const { chromium, devices } = require('playwright'); const fs = require('fs'); const crypto = require('crypto');
const ICS = `BEGIN:VCALENDAR
BEGIN:VEVENT
UID:a1
SUMMARY:Corner Tap $250
LOCATION:Corner Tap\\n12 Main St\\, Tahoe
DTSTART:20261205T190000
DTEND:20261205T220000
RRULE:FREQ=WEEKLY;BYDAY=SA,TH;COUNT=9
EXDATE:20261212T190000
END:VEVENT
BEGIN:VEVENT
UID:a1
RECURRENCE-ID:20261219T190000
SUMMARY:Corner Tap moved
DTSTART:20261220T200000
DTEND:20261220T230000
END:VEVENT
BEGIN:VEVENT
UID:m1
SUMMARY:First Friday
DTSTART:20261106T180000Z
RRULE:FREQ=MONTHLY;BYDAY=1FR;UNTIL=20270601
END:VEVENT
BEGIN:VEVENT
UID:d1
SUMMARY:All day thing
DTSTART;VALUE=DATE:20261224
END:VEVENT
BEGIN:VEVENT
UID:x@gig-app
SUMMARY:own
DTSTART:20261224T100000
END:VEVENT
BEGIN:VEVENT
UID:y1
SUMMARY:Yearly
DTSTART:20250704T120000
RRULE:FREQ=YEARLY
END:VEVENT
BEGIN:VEVENT
UID:mm
SUMMARY:Monthly 31st
DTSTART:20261031T120000
RRULE:FREQ=MONTHLY;INTERVAL=1
END:VEVENT
END:VCALENDAR`;
(async () => {
  const b = await chromium.launch(); const res = {};
  for (const port of [4173, 4174]) {
    const c = await b.newContext({ ...devices['iPhone 14'], serviceWorkers: 'block' });
    await c.route(/fonts\.(googleapis|gstatic)/, r => r.abort());
    await c.addInitScript(() => { let s = 12345; Math.random = () => { s = (s * 1103515245 + 12345) & 0x7fffffff; return s / 0x7fffffff; }; });
    const p = await c.newPage(); const errs = [];
    p.on('pageerror', e => errs.push(String(e)));
    await p.clock.install({ time: new Date('2026-12-22T12:00:00') });
    await p.goto(`http://localhost:${port}/gig-app/`, { waitUntil: 'domcontentloaded' }); await p.waitForTimeout(600);
    const out = { errs };
    const snap = async (label) => {
      out[label] = await p.evaluate((ICS) => {
        const o = { D: JSON.parse(JSON.stringify(D)) };
        o.gigs = D.gigs.map(g => [g.no, takeHome(g), owed(g), tipsOf(g), tipEst(g), termsOf(g), inhTerms(g), dueDate(g), isLate(g), status(g), vis(g), repeating(g), subKey(g), subName(g), payoutTotal(g), jarN(g), jarShare(g), paidTotal(g), counts(g), isLocked(g), lockedTerms(g), venueLabel(g), addressOf(g), actName(g), defaultFrom(g), rulePayouts(g), gigTier(takeHome(g)), relDays(g.date), fdate(g.date), fshort(g.date), ftime(g.start), money(takeHome(g)), groupKey(g), dueText(g), JSON.stringify(invFor(g)), (findTemplate(g) || {}).id]);
        o.clients = D.clients.map(c => [c.name, stats(c.id), tierOf(c.id), initials(c.name)]);
        o.venues = D.venues.map(v => [v.name, venueTier(v.id)]);
        o.bands = D.bands.map(b => [100, 250, 400, 600, 1000, 1500].map(pay => [ruleFor(b, pay), b.lineups.map(l => splitBy(b, pay, l.members))]));
        o.ics = parseICS(ICS); o.guess = o.ics.map(e => [guessPay(e), splitLocation(e.location || "x, y"), srcOf(e.uid)]);
        o.misc = [VG().length, fromNames(), TERMS, TIERS, TNAME, LFIELDS, LNAME, [...recUids()], mins("19:30"), mode([1, 2, 2, "", null]), normTitle("The Corner-Tap $250!"), addD("2026-12-31", 1), diff("2027-01-01", "2026-12-22"), nthWeekday(2026, 11, 5, -1), nthWeekday(2026, 11, 5, 5), icsDT("20261106T180000Z"), termsTxt(0), termsTxt(30), invTotal({ items: [{ qty: 2, rate: 10.5 }] }), hasRange({ min: "" }), inRange({ min: 100, max: 200 }, 200)];
        return o;
      }, ICS);
    };
    const html = async (label) => { out['html:' + label] = await p.evaluate(() => document.getElementById('app').innerHTML); out['shot:' + label] = crypto.createHash('md5').update(await p.screenshot({ fullPage: true })).digest('hex'); };
    await snap('sample');
    await p.evaluate(() => {
      const gs = D.gigs.filter(g => g.title === "Saturday night"); const l = makeLink(gs, "Sat night");
      l.rules.push({ id: "r1", name: "Summer", months: [6, 7, 8], set: { pay: 450, start: "21:00" } }); l.tipRules.push({ id: "t1", name: "Summer tips", months: [6, 7, 8], amount: 60 }); l.tipFloor = 15; l.d.terms = 45; l.notes = "alarm 1234";
      linkPush(l, ["pay", "start"]); D.settings.tipFloor = 8;
      gs[0].tips = 33.5; gs[1].pool = 100; gs[2].locks = { pay: true }; gs[2].pay = 999; gs[3].terms = 7; gs[4].splitLock = true; gs[4].payouts = [{ name: "X", pct: 40 }, { name: "Y", amount: 20 }];
      D.clients[1].terms = 60; D.clients[2].autoInvoice = true; D.clients[0].diamond = true;
      const b = D.bands[0]; b.rules = [{ id: "a", min: "", max: 300, top: [], rest: "even" }, { id: "b", min: 300, max: "", top: [{ who: "me", amount: 50 }, { who: b.lineups[0].members[1], pct: 10 }], rest: Object.fromEntries(b.lineups[0].members.map((m, i) => [m, i ? 40 : 60])) }];
      const far = D.gigs.find(g => g.status === "booked"); D.gigs.push({ ...far, id: "zz1", date: "2027-06-05", seriesId: "s1", no: far.no }, { ...far, id: "zz2", date: "2027-01-05", calKey: "u9|2027-01-05", no: undefined }, { ...far, id: "zz3", date: "2027-01-12", calKey: "u9|2027-01-12", needsInfo: true, later: "split" });
      D.templates = [{ id: "t_1", title: "Hotel Lounge", match: "Hotel Lounge", clientId: D.clients[1].id, venueId: "", act: "solo", start: "18:00", end: "21:00", pay: 200, terms: 30 }];
      D.gigs[5].title = "Hotel lounge $200"; D.gigs[5].clientId = D.clients[1].id;
      linkInit(); save();
      const evs = parseICS("BEGIN:VEVENT\nUID:u9\nSUMMARY:x\nDTSTART:20270106T200000\nDTEND:20270106T230000\nEND:VEVENT\nBEGIN:VEVENT\nUID:new\nSUMMARY:y\nDTSTART:" + D.gigs[0].date.replace(/-/g, "") + "T" + D.gigs[0].start.replace(":", "") + "00\nEND:VEVENT");
      window.__rec = reconcile(evs);
    });
    out.rec = await p.evaluate(() => window.__rec);
    await snap('rich');
    for (const t of ['home', 'gigs', 'people', 'money', 'more']) { await p.evaluate(t => { tab(t) }, t); await p.waitForTimeout(400); await html(t); }
    await p.evaluate(() => { openGig(D.gigs.find(g => g.linkId && g.locks).id) }); await p.waitForTimeout(400); await html('gig');
    await p.evaluate(() => { openPeople('client', D.clients[0].id) }); await p.waitForTimeout(400); await html('client');
    await p.evaluate(() => { openPeople('venue', D.venues[0].id) }); await p.waitForTimeout(400); await html('venue');
    await p.evaluate(() => { openPeople('band', D.bands[0].id) }); await p.waitForTimeout(400); await html('band');
    await p.evaluate(() => { seeGigs('link', D.links[0].id) }); await p.waitForTimeout(400); await html('linkgigs');
    await p.evaluate(() => { tab('home'); loadSampleQuiet = 1; }); 
    res[port] = out; await c.close();
  }
  const [a, z] = [res[4173], res[4174]]; let bad = 0;
  console.log('errs', a.errs, z.errs);
  for (const k of Object.keys(a)) { const x = JSON.stringify(a[k]), y = JSON.stringify(z[k]); if (x !== y) { bad++; let i = 0; while (x[i] === y[i]) i++; console.log('DIFF', k, '\n  old:', x.slice(Math.max(0, i - 80), i + 120), '\n  new:', y.slice(Math.max(0, i - 80), i + 120)); } }
  console.log(bad ? 'MISMATCHES ' + bad : 'ALL EQUAL', Object.keys(a).length, 'sections;', a.rich.gigs.length, 'gigs', a.rich.ics.length, 'ics events');
  await b.close();
})();
