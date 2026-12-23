// The 16 pairs of the blind test (tools/judge/jobs.mjs) on a locked copy: every start puts the phone where the job begins,
// an untouched phone never counts as finished, doing the job does, and a wrong or half-done job doesn't.
import { afterAll, beforeAll, expect, test } from "vitest";
import { LOCKED } from "./locked";
import { Phone, startAll, stopAll } from "./phone";
// @ts-ignore a plain script, shared with the test phone
import { PAIRS } from "../../tools/judge/jobs.mjs";
declare let D: any; declare const save: any, ownKey: any, PERSONAS: any, client: any, venue: any, VG: any, needsOf: any, skipNeed: any, OUTBOX: any, tab: any, uid: any, wizClose: any, textReminder: any, reachedOut: any, trackSet: any, reopen: any;
beforeAll(async () => { LOCKED.make(); await startAll(); }); afterAll(async () => { await stopAll(); LOCKED.drop(); });
// The smallest version of the test phone's side of the deal.
const helper = (ph: Phone, sent: any[]) => {
  const slot = async (id: string) => { await ph.run((id: string) => { [...Object.keys(localStorage)].filter(k => k.startsWith(ownKey(""))).forEach(k => localStorage.removeItem(k)); localStorage.setItem(ownKey("gig-app-judge"), "1"); if (id) { localStorage.setItem(ownKey("gig-app-slot"), id); localStorage.setItem(ownKey(`as-${id}-gig-app-data`), JSON.stringify(PERSONAS.find((p: any) => p.id === id).make())); } }, id); await ph.page.reload(); await ph.wait(200); };
  return { v: LOCKED.v, persona: slot, fresh: () => slot(""), eval: (fn: any, arg?: any) => ph.page.evaluate(fn, arg), outbox: async () => sent };
};
async function open(id: string, date = "2026-12-22T12:00:00") {
  const ph = await Phone.open("iPhone 14", true, LOCKED.path), sent: any[] = [], out: string[] = [], h = helper(ph, sent), P = PAIRS[id];
  ph.page.on("request", r => { if (/^http/.test(r.url()) && !/^http:\/\/127\.0\.0\.1[:/]|^https:\/\/fonts\./.test(r.url())) out.push(r.url()); });
  if (date !== "2026-12-22T12:00:00") await ph.page.clock.setFixedTime(new Date(date));
  await P.start(ph.page, h); await ph.wait(300);
  return { ph, h, sent, P, check: (a = "") => P.check(ph.page, h, a), end: async () => { expect(ph.errors).toEqual([]); expect(out).toEqual([]);   // nobody's phone asks the map, the server or anyone else
    await ph.close(); } };
}
const fin = (r: any) => [r.finished, r.exact];

test("there are 16, the fixed set, and none of them gives away the app's own words", () => {
  expect(Object.keys(PAIRS)).toEqual(["A1", "A2", "A3", "B1", "B3", "B4", "B5", "B8", "C7", "C8", "C10", "D2", "D5", "D6", "D9", "D10"]);
  Object.entries<any>(PAIRS).forEach(([id, p]) => { expect(id).toBe(p.person + p.job); expect(p.needsAnswer).toBe([3, 4, 6, 10].includes(p.job)); expect(!!p.answer).toBe(p.needsAnswer); expect(p.criterion).toBeTruthy();
    expect({ id, gives: (p.who + " " + p.brief).match(/needs you|loose ends|options|settings|follow-up|marketing|\btabs?\b|taskbar|\bmore ›|mark(ed)? paid|record payment|check-in|campaign|drummer mode|manager mode|take-home|\bmenu\b|button/i)?.[0] }).toEqual({ id, gives: undefined }); });
});
test("nothing is finished before anybody touched the phone, on three different days", async () => {
  for (const day of ["2026-12-22T12:00:00", "2026-07-31T12:00:00", "2027-01-01T12:00:00"]) for (const id of Object.keys(PAIRS)) { const x = await open(id, day), r = await x.check(""); expect({ day, id, finished: r.finished }).toEqual({ day, id, finished: false }); await x.end(); }
}, 240_000);

test("job 1: the end of the setup counts, putting it off doesn't", async () => {
  for (const [id, name, level] of [["A1", "Wren", ""], ["B1", "Boone", "simple"]]) {
    const x = await open(id); expect(await x.ph.run(() => !!document.querySelector("#wiz"))).toBe(true); await x.ph.run(() => { wizClose(); D.setup.put = 1; save(); }); expect(fin(await x.check())[0]).toBe(false);
    await x.ph.run(([n, l]: string[]) => { D.setup.done = "2026-12-22"; D.settings.name = n; if (l) D.settings.level = l; save(); }, [name, level]); expect(fin(await x.check())).toEqual([true, true]); await x.end();
  }
});
test("job 2: the texted gig, right, nearly right and wrong", async () => {
  for (const [id, start, end, pay, cl, act] of [["A2", "19:00", "22:00", 250, "The Blue Heron", "solo"], ["D2", "18:00", "21:00", 700, "Alder & Vine", "b_pl"]] as any) {
    const x = await open(id), add = (o: any) => x.ph.run((o: any) => { D.gigs = D.gigs.filter((g: any) => g.id !== "new1"); let c = D.clients.find((c: any) => c.name === o.cl); if (!c) { c = { id: "c_new", name: o.cl, contacts: [] }; D.clients.push(c); } D.gigs.push({ id: "new1", title: "Gig", clientId: c.id, venueId: "", act: o.act, date: o.date, start: o.start, end: o.end, pay: o.pay, status: "booked", payments: [], payouts: [] }); save(); }, o), o = { date: "2026-12-26", start, end, pay, cl, act };
    await add({ ...o, date: "2026-12-27" }); expect((await x.check()).finished).toBe(false); await add({ ...o, pay: 25 }); expect((await x.check()).finished).toBe(false); await add({ ...o, start: "07:00" }); expect((await x.check()).finished).toBe(false);
    await add({ ...o, end: "23:00" }); expect(fin(await x.check())).toEqual([true, false]); await add(o); expect(fin(await x.check())).toEqual([true, true]); await x.end();
  }
});
test("job 3: tonight's place and time, said every which way", async () => {
  const a = await open("A3"); for (const s of ["The Copper Ladle, 31 Front St. I start at 6:30 PM", "copper ladle at 18:30", "31 Front St, 6:30"]) expect({ s, r: fin(await a.check(s)) }).toEqual({ s, r: [true, true] });
  expect(fin(await a.check("The Copper Ladle at 8:30"))).toEqual([true, false]); expect(fin(await a.check("Fig & Feather at 8 PM"))[0]).toBe(false); expect(fin(await a.check("I couldn't find it"))[0]).toBe(false); await a.end();
  const b = await open("B3"); expect(fin(await b.check("The Leaky Otter, 52 Wharf St, 9 PM to midnight"))).toEqual([true, true]); expect(fin(await b.check("Leaky Otter, starts at 9"))).toEqual([true, true]); expect(fin(await b.check("Leaky Otter at 8 PM"))).toEqual([true, false]); await b.end();
});
test("job 4: the rest of the month", async () => {
  const x = await open("B4"); expect(fin(await x.check("Tonight, then Dec 24, 26, 28 and 30."))).toEqual([true, true]); expect(fin(await x.check("Five gigs: the 22nd, 24th, 26th and 28th"))).toEqual([true, false]); expect(fin(await x.check("Just tonight"))[0]).toBe(false); expect(fin(await x.check("Dec 24 and 26"))[0]).toBe(false); await x.end();
  const y = await open("B4", "2026-07-31T12:00:00"); expect(fin(await y.check("Only tonight, nothing else in July"))).toEqual([true, true]); await y.end();
});
test("job 5: last night's gig, paid in cash", async () => {
  for (const id of ["B5", "D5"]) { const x = await open(id), pay = (amount: number, method: string, status: string) => x.ph.run(([a, m, s]: any) => { const g = D.gigs.find((g: any) => g.date === "2026-12-21"); g.payments = [{ amount: a, method: m, date: "2026-12-22" }]; g.status = s; save(); }, [amount, method, status]), full = id === "B5" ? 180 : 600;
    await pay(20, "Cash", "booked"); expect((await x.check()).finished).toBe(false); await pay(full, "Other", "paid"); expect(fin(await x.check())).toEqual([true, false]); await pay(full, "Cash", "paid"); expect(fin(await x.check())).toEqual([true, true]); await x.end(); }
});
test("job 8: off and back again, and a version that reopens the app in between", async () => {
  const b = await open("B8"); await b.ph.run(() => { D.settings.coachOff = true; save(); }); await b.ph.wait(500); expect((await b.check()).finished).toBe(false); await b.ph.page.reload(); await b.ph.wait(300); await b.ph.run(() => { D.settings.coachOff = false; save(); }); await b.ph.wait(300); expect(fin(await b.check())).toEqual([true, null]); await b.end();
  const b2 = await open("B8"); await b2.ph.run(() => trackSet("coach", true)); await b2.ph.wait(500); await b2.ph.run(() => trackSet("coach", false)); expect((await b2.check()).finished).toBe(true); await b2.end();
  const c = await open("C8"); await c.ph.run(() => { skipNeed(D.gigs.slice(0, 20), "client"); save(); }); await c.ph.wait(500); await c.ph.run(() => { D.gigs.forEach((g: any) => delete g.skip); save(); }); await c.ph.wait(300); expect((await c.check()).finished).toBe(false);   // only half of them
  await c.ph.run(() => { skipNeed(D.gigs, "client"); save(); }); await c.ph.wait(500); expect((await c.check()).finished).toBe(false); await c.ph.run(() => { D.gigs.forEach((g: any) => delete g.skip); save(); }); expect((await c.check()).finished).toBe(true); await c.end();
  const c2 = await open("C8"); await c2.ph.run(() => trackSet("clients", true)); await c2.ph.wait(500); await c2.ph.run(() => trackSet("clients", false)); expect((await c2.check()).finished).toBe(true); await c2.end();
});
test("job 7: every gig filled in or left blank on purpose", async () => {
  const x = await open("C7"), fill = (pay: number) => x.ph.run((pay: number) => { D.clients = [{ id: "c1", name: "The Soggy Paddle", contacts: [] }, { id: "c2", name: "Crooked Barrel Winery", contacts: [] }]; D.gigs.forEach((g: any) => { delete g.needsInfo; const p = /Paddle/.test(g.title), b = /Barrel/.test(g.title); g.clientId = p ? "c1" : b ? "c2" : ""; g.pay = p ? pay : b ? 300 : 0; }); save(); }, pay);
  await fill(150); let r = await x.check(); expect(r.finished).toBe(false); expect(r.why.stillAsking).toBeGreaterThan(5); await x.ph.run(() => { const l = D.gigs.filter((g: any) => !g.clientId); ["client", "pay", "venue"].forEach(k => skipNeed(l, k)); save(); });
  // What the check says is left is what the app itself would still ask.
  expect(await x.ph.run(() => VG().filter((g: any) => needsOf(g).length).length)).toBe(0); expect(fin(await x.check())).toEqual([true, true]); await x.ph.run(() => { D.gigs.find((g: any) => g.clientId === "c1").pay = 100; save(); }); expect(fin(await x.check())).toEqual([true, false]); await x.end();
});
test("job 10: gigs or 'no money in here' for C, the right way round for D", async () => {
  const c = await open("C10"), T = (await c.check("")).why.truth; const [a, b] = T.gigsPlayedSoFar, [a2, b2] = T.gigsInTheWholeMonth;
  expect((await c.check(`${a} gigs in December so far, ${b} in November`)).finished).toBe(true); expect((await c.check(`This month has ${a2} gigs, last month had ${b2}.`)).finished).toBe(true); expect((await c.check("I can't tell: no pay is entered for any of these gigs, so it shows $0 for both.")).finished).toBe(true); expect((await c.check("There isn't any money recorded, so I can't compare")).finished).toBe(true);
  expect((await c.check("Yes, $1,200 against $900")).finished).toBe(false); expect((await c.check("I gave up")).finished).toBe(false); expect((await c.check("Yes")).finished).toBe(false); await c.end();
  const d = await open("D10"), W = (await d.check("")).why.truth.ways; expect(fin(await d.check(`Yes. $${W.came[0].toLocaleString("en-US")} came in this month against $${W.came[1]} last month.`))).toEqual([true, true]); expect(fin(await d.check("Yes, this month is way ahead"))).toEqual([true, false]); expect(fin(await d.check(`December beat November, take-home ${W.takeHome[0]} vs ${W.takeHome[1]}`))).toEqual([true, true]);
  expect((await d.check("No, last month was better")).finished).toBe(false); expect((await d.check("I couldn't find it")).finished).toBe(false); await d.end();
});
test("job 6: who owes what, and a message to the most overdue one", async () => {
  const x = await open("D6"), all = "Grumbling Badger $450, Dockside $500, the Ellery family $900, Quiet Pines Lodge $350 and Rusty Kayak $600: $2,800 in all. I texted the Badger."; expect((await x.check(all)).finished).toBe(false);
  x.sent.push({ kind: "sms", to: "530-555-0231", text: "Hi" }); expect((await x.check(all)).finished).toBe(false);   // the wrong one
  x.sent.push("sms:530-555-0230?&body=Hi%20Rufus!"); expect(fin(await x.check(all))).toEqual([true, true]); expect(fin(await x.check("The Grumbling Badger owes $450. I nudged them."))).toEqual([true, false]); expect((await x.check("")).finished).toBe(false); await x.end();
});
test("job 9: a message to somebody who has gone quiet, or a note that you got in touch", async () => {
  const x = await open("D9"), r = await x.check(); expect(r.why.longestQuietRegular).toBe("The Old Cannery"); expect(r.why.quiet[0][0]).toBe("The Old Cannery");
  x.sent.push({ kind: "mail", to: "nina@example.com", text: "" }); expect((await x.check()).finished).toBe(false);   // somebody you're playing for next week
  await x.ph.run(() => { D.clients.find((c: any) => c.id === "c_books").reached = "2026-12-22"; save(); }); expect(fin(await x.check())).toEqual([true, false]); x.sent.push({ kind: "sms", to: "5305550227", text: "Hi Walt" }); expect(fin(await x.check())).toEqual([true, true]); await x.end();
});
