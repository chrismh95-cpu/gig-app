// A gig's data is its own (Christopher, Dec 25): played gigs keep their split, a change passed down to several gigs never
// rewrites the money on one that's done, and a new gig saved as Paid has its payment.
import { describe, expect, test } from "vitest";
import { gigOf, setup } from "./fixture";
import { follows, joinLink, keepsOwn, linkPass, linkPush, makeLink, ownSplit, paidTotal, paidUp, resplit, rulePayouts, settleNew, splitMoves, syncSplits, takeHome } from "../src/logic";

const PLAYED = "2026-12-01", AHEAD = "2027-01-10";   // today is Dec 22, 2026
// Data that this version has already opened once (so "the first time" is behind it), with every split worked out.
const opened = (x: any) => { const d = setup(x); syncSplits(); return d; };
const four = (d: any) => { d.musicians.push({ id: "m4", name: "Robin" }); d.bands[0].lineups[1].members.push("m4"); };
const po = (g: any) => (g.payouts || []).map((p: any) => `${p.name} ${p.amount}`).join(", ");

describe("played gigs keep their split", () => {
  test("adding a player to a lineup changes gigs still to come, never one that's been played", () => {
    const d = opened({ gigs: [gigOf({ id: "was", date: PLAYED, act: "b1", lineupId: "trio", pay: 300, status: "paid" }), gigOf({ id: "next", date: AHEAD, act: "b1", lineupId: "trio", pay: 300 }), gigOf({ id: "tonight", date: "2026-12-22", act: "b1", lineupId: "trio", pay: 300 })] });
    expect(d.gigs.map(takeHome)).toEqual([100, 100, 100]);
    four(d); syncSplits();
    expect(d.gigs.map(takeHome)).toEqual([100, 75, 75]);   // a gig dated today hasn't been played yet
    expect(po(d.gigs[0])).toBe("Ainsley 100, Derek 100"); expect(po(d.gigs[1])).toBe("Ainsley 75, Derek 75, Robin 75");
  });
  test("a new split rule: the same", () => {
    const d = opened({ gigs: [gigOf({ id: "was", date: PLAYED, act: "b1", lineupId: "duo", pay: 400 }), gigOf({ id: "next", date: AHEAD, act: "b1", lineupId: "duo", pay: 400 })] });
    d.bands[0].rules = [{ id: "r", min: "", max: "", top: [{ who: "", name: "House Sound", amount: 100 }], rest: "even" }] as any; syncSplits();
    expect(d.gigs.map(takeHome)).toEqual([200, 150]);
  });
  test("a played gig is split again only when the gig itself changes: its pay, who played, its lineup", () => {
    const d = opened({ gigs: [gigOf({ id: "a", date: PLAYED, act: "b1", lineupId: "trio", pay: 300 }), gigOf({ id: "b", date: PLAYED, act: "b1", lineupId: "trio", pay: 300 }), gigOf({ id: "c", date: PLAYED, act: "b1", lineupId: "trio", pay: 300 }), gigOf({ id: "d", date: PLAYED, act: "b1", lineupId: "trio", pay: 300 })] });
    four(d);
    d.gigs[0].notes = "Great night"; d.gigs[0].title = "Renamed"; d.gigs[0].status = "paid";   // not the money
    d.gigs[1].pay = 400; d.gigs[2].lineupId = "duo"; d.gigs[3].act = "solo";
    syncSplits();
    expect(po(d.gigs[0])).toBe("Ainsley 100, Derek 100");
    expect(po(d.gigs[1])).toBe("Ainsley 100, Derek 100, Robin 100");   // its pay changed: today's lineup
    expect(po(d.gigs[2])).toBe("Ainsley 150");
    expect(po(d.gigs[3])).toBe("Ainsley 100, Derek 100");              // a played gig that went Solo behind your back keeps its rows…
    resplit(d.gigs[3]); expect(d.gigs[3].payouts).toEqual([]);          // …and drops them when you made it Solo yourself (the editors call resplit)
    syncSplits(); syncSplits(); expect(po(d.gigs[1])).toBe("Ainsley 100, Derek 100, Robin 100");
  });
  test("the first time this version opens saved data, nothing on a played gig moves", () => {
    // Saved by the version before: a percent rule that only knew the first lineup, so a trio gig paid Derek nothing. Wrong, but it's what the phone showed.
    const rules = [{ id: "r", min: "", max: "", top: [], rest: { me: 50, m2: 50 } }];
    const saved = () => [{ name: "Ainsley", amount: 300, rule: true }];
    const d = setup({ gigs: [gigOf({ id: "was", date: PLAYED, act: "b1", lineupId: "trio", pay: 600, status: "paid", payouts: saved() }), gigOf({ id: "next", date: AHEAD, act: "b1", lineupId: "trio", pay: 600, payouts: saved() })] });
    d.bands[0].rules = rules;
    syncSplits(); syncSplits();
    expect(d.gigs[0].payouts).toEqual(saved()); expect(takeHome(d.gigs[0])).toBe(300);
    expect(po(d.gigs[1])).toBe("Ainsley 200, Derek 200");   // still to come: the fixed rule (whoever played shares)
    expect(d.settings.splitKeep).toBe(1);
    // After that, a played gig that never had a split (just made, or handed over without one) gets today's.
    d.gigs.push(gigOf({ id: "new", date: PLAYED, act: "b1", lineupId: "trio", pay: 600 })); syncSplits();
    expect(po(d.gigs[2])).toBe("Ainsley 200, Derek 200");
  });
  test("made-up data that never had its splits worked out gets them the first time, the way it always did", () => {
    const d = setup({ gigs: [gigOf({ id: "was", date: PLAYED, act: "b1", lineupId: "trio", pay: 300 })] }); syncSplits();
    expect(po(d.gigs[0])).toBe("Ainsley 100, Derek 100");
  });
  test("locked, complicated and set-aside gigs are never touched; one that comes out of the later pile gets its split", () => {
    const mine = [{ name: "Sub", amount: 5 }];
    const d = opened({ gigs: [gigOf({ id: "locked", date: AHEAD, act: "b1", lineupId: "duo", pay: 400, payouts: mine, splitLock: true }), gigOf({ id: "cx", date: AHEAD, act: "b1", lineupId: "duo", pay: 400, payouts: mine, cx: true }), gigOf({ id: "later", date: PLAYED, act: "b1", lineupId: "duo", pay: 400, payouts: [], later: "split" })] });
    expect(d.gigs.map(follows)).toEqual([false, false, false]); expect(d.gigs[0].payouts).toBe(mine); expect(d.gigs[1].payouts).toBe(mine); expect(d.gigs[2].payouts).toEqual([]);
    delete d.gigs[2].later; syncSplits(); expect(po(d.gigs[2])).toBe("Ainsley 200");
  });
  test("a gig still to come that goes Solo drops the rows its band's rules made; rows typed by hand stay", () => {
    const d = opened({ gigs: [gigOf({ id: "next", date: AHEAD, act: "b1", lineupId: "duo", pay: 400 }), gigOf({ id: "solo", date: AHEAD, act: "solo", pay: 400, payouts: [{ name: "Agent", pct: 10 }] })] });
    d.gigs[0].act = "solo"; syncSplits();
    expect(d.gigs[0].payouts).toEqual([]); expect(po(d.gigs[1])).toBe("Agent undefined"); expect(takeHome(d.gigs[1])).toBe(360);
  });
  test("deleting a lineup: a played gig keeps what everyone was paid, even when its pay is edited later", () => {
    const d = opened({ gigs: [gigOf({ id: "was", date: PLAYED, act: "b1", lineupId: "trio", pay: 300 }), gigOf({ id: "next", date: AHEAD, act: "b1", lineupId: "trio", pay: 300 })] });
    // What the lineup's Delete does: played gigs take their rows as their own, gigs still to come move to another lineup.
    ownSplit(d.gigs[0]); d.gigs[1].lineupId = "duo"; d.bands[0].lineups = d.bands[0].lineups.filter((l: any) => l.id !== "trio"); syncSplits();
    expect(d.gigs[0].payouts).toEqual([{ name: "Ainsley", amount: 100 }, { name: "Derek", amount: 100 }]); expect(d.gigs[0].splitLock).toBe(true);
    expect(po(d.gigs[1])).toBe("Ainsley 150");
    d.gigs[0].pay = 330; resplit(d.gigs[0]); syncSplits(); expect(po(d.gigs[0])).toBe("Ainsley 100, Derek 100"); expect(takeHome(d.gigs[0])).toBe(130);
  });
  test("deleting a band: its gigs go Solo and keep what everyone was paid, as rows of their own, with no lock", () => {
    const d = opened({ gigs: [gigOf({ id: "was", date: PLAYED, act: "b1", lineupId: "duo", pay: 300 })] }), g = d.gigs[0];
    d.bands = []; g.act = "solo"; g.lineupId = ""; ownSplit(g); syncSplits();
    expect(g.payouts).toEqual([{ name: "Ainsley", amount: 150 }]); expect(g.splitLock).toBeUndefined();
    g.notes = "x"; g.pay = 300; resplit(g); syncSplits(); expect(takeHome(g)).toBe(150);   // a later edit doesn't wipe them
  });
  test("deleting a musician: played gigs keep the name they were paid under; gigs still to come follow the lineup without them", () => {
    const d = opened({ gigs: [gigOf({ id: "was", date: PLAYED, act: "b1", lineupId: "trio", pay: 300 }), gigOf({ id: "next", date: AHEAD, act: "b1", lineupId: "trio", pay: 300 })] });
    const without = d.bands.map((b: any) => ({ ...b, lineups: b.lineups.map((l: any) => ({ ...l, members: l.members.filter((m: string) => m !== "m3") })) }));
    expect(splitMoves(without, "m3").map(g => g.id)).toEqual(["next"]);   // what the question counts, before anything is deleted
    d.musicians = d.musicians.filter((m: any) => m.id !== "m3"); d.bands = without; syncSplits();
    expect(po(d.gigs[0])).toBe("Ainsley 100, Derek 100"); expect(po(d.gigs[1])).toBe("Ainsley 150");
  });
  test("what a lineup or rule change would move: only gigs still to come that follow the band and would really pay out differently", () => {
    const d = opened({ gigs: [gigOf({ id: "was", date: PLAYED, act: "b1", lineupId: "trio", pay: 300 }), gigOf({ id: "next", date: AHEAD, act: "b1", lineupId: "trio", pay: 300 }), gigOf({ id: "duo", date: AHEAD, act: "b1", lineupId: "duo", pay: 300 }),
      gigOf({ id: "locked", date: AHEAD, act: "b1", lineupId: "trio", pay: 300, splitLock: true }), gigOf({ id: "off", date: AHEAD, act: "b1", lineupId: "trio", pay: 300, status: "cancelled" }), gigOf({ id: "free", date: AHEAD, act: "b1", lineupId: "trio", pay: 0 })] });
    const b = d.bands[0], more = { ...b, lineups: b.lineups.map((l: any) => l.id === "trio" ? { ...l, members: [...l.members, "m9"] } : l) };
    expect(splitMoves([more]).map(g => g.id)).toEqual(["next"]);
    expect(splitMoves([{ ...b, lineups: b.lineups.map((l: any) => ({ ...l, name: "Renamed" })) }])).toEqual([]);   // a new name moves no money
    expect(rulePayouts(d.gigs[1], more)!.length).toBe(3); expect(po(d.gigs[1])).toBe("Ainsley 100, Derek 100");      // a what-if: nothing was written
  });
});

describe("a change passed down to several gigs never rewrites the money on one that's done", () => {
  const gigs = () => [gigOf({ id: "played", title: "Fri", date: PLAYED, pay: 300, act: "b1", lineupId: "duo" }), gigOf({ id: "paid", title: "Fri", date: AHEAD, pay: 300, status: "paid", payments: [{ amount: 300, date: "2026-12-20" }] }),
    gigOf({ id: "deposit", title: "Fri", date: AHEAD, pay: 300, payments: [{ amount: 100, date: "2026-12-20" }] }), gigOf({ id: "next", title: "Fri", date: "2027-02-10", pay: 300 })];
  test("what counts as done: the pay once it's played or paid in full; who played once it's played", () => {
    setup(); const [played, paid, deposit, next] = gigs();
    expect([played, paid, deposit, next].map(paidUp)).toEqual([false, true, false, false]);
    expect([played, paid, deposit, next].map(g => keepsOwn(g, "pay"))).toEqual([true, true, false, false]);
    expect([played, paid, deposit, next].map(g => keepsOwn(g, "act"))).toEqual([true, false, false, false]);
    expect([played, paid].map(g => keepsOwn(g, "start") || keepsOwn(g, "venueId") || keepsOwn(g, "title"))).toEqual([false, false]);
  });
  test("all linked gigs: a new pay goes to the ones still to come that aren't paid; paid gigs stay paid; times go to all", () => {
    const d = setup({ gigs: gigs() }), l = makeLink(d.gigs, "Fri");
    l.d.pay = 350; l.d.start = "20:30"; l.d.act = "solo"; linkPass(l, ["pay", "start", "act"]);
    expect(d.gigs.map(g => g.pay)).toEqual([300, 300, 350, 350]); expect(d.gigs.map(g => g.status)).toEqual(["booked", "paid", "booked", "booked"]);
    expect(d.gigs.map(g => g.start)).toEqual(["20:30", "20:30", "20:30", "20:30"]);
    expect(d.gigs.map(g => g.act)).toEqual(["b1", "solo", "solo", "solo"]);   // who played stays on the played one
  });
  test("a lock still wins, and a busy-season rule only reaches its own months", () => {
    const d = setup({ gigs: [gigOf({ id: "a", date: "2027-07-04", pay: 300 }), gigOf({ id: "b", date: "2027-07-11", pay: 300 }), gigOf({ id: "c", date: "2027-03-01", pay: 300 }), gigOf({ id: "d", date: "2026-07-04", pay: 300 })] }), l = makeLink(d.gigs, "");
    d.gigs[1].locks = { pay: true }; l.rules!.push({ id: "r1", name: "Summer", months: [6, 7, 8], set: { pay: 450 } }); linkPass(l, ["pay"], g => [6, 7, 8].includes(+g.date.slice(5, 7)));
    expect(d.gigs.map(g => g.pay)).toEqual([450, 300, 300, 300]);   // d is a July gig too, but it's been played
  });
  test("a gig that joins a link keeps its own pay if it's played or paid, and who played if it's played", () => {
    const d = setup({ gigs: [gigOf({ id: "a", title: "Fri", date: AHEAD, pay: 300, start: "20:00" }), gigOf({ id: "b", title: "Fri", date: AHEAD, pay: 300, start: "20:00" }), gigOf({ id: "old", title: "x", date: PLAYED, pay: 250, start: "10:00", act: "b1", lineupId: "duo" }), gigOf({ id: "new", title: "x", date: AHEAD, pay: 250, start: "10:00", act: "b1" })] });
    const l = makeLink(d.gigs.slice(0, 2), "Fri"); joinLink(d.gigs[2], l); joinLink(d.gigs[3], l);
    expect(d.gigs[2]).toMatchObject({ title: "Fri", start: "20:00", pay: 250, act: "b1" }); expect(d.gigs[3]).toMatchObject({ title: "Fri", start: "20:00", pay: 300, act: "solo" });
  });
  test("a calendar event that just became a gig still takes everything from its link (linkPush)", () => {
    const d = setup({ gigs: [gigOf({ id: "a", date: PLAYED, pay: 0 })] }), l = makeLink(d.gigs, ""); l.d.pay = 300; linkPush(l, ["pay"]);
    expect(d.gigs[0].pay).toBe(300);
  });
});

describe("a new gig saved as Paid or Invoiced", () => {
  test("Paid records a payment for the gig pay, dated the gig day (today for a gig still to come)", () => {
    setup(); const g = gigOf({ date: "2026-11-14", pay: 450, status: "paid" }); settleNew(g);
    expect(g.payments).toEqual([{ amount: 450, method: "Other", date: "2026-11-14", note: "Marked paid" }]); expect(paidTotal(g)).toBe(450);
    const ahead = gigOf({ date: AHEAD, pay: 200, status: "paid" }); settleNew(ahead); expect(ahead.payments![0].date).toBe("2026-12-22");
  });
  test("Invoiced is marked invoiced with the terms it follows; Booked, a free gig and one that already has payments are left alone", () => {
    setup(); const inv = gigOf({ date: "2026-11-14", pay: 450, status: "invoiced", clientId: "c2" }); settleNew(inv);
    expect(inv.invoice).toEqual({ sentAt: "2026-11-14", terms: 45, manual: true }); expect(inv.payments).toEqual([]);
    const booked = gigOf({ pay: 450 }), free = gigOf({ pay: 0, status: "paid" }), had = gigOf({ pay: 450, status: "paid", payments: [{ amount: 100, date: "2026-12-02" }] });
    [booked, free, had].forEach(settleNew); expect([booked, free, had].map(g => g.payments!.length)).toEqual([0, 0, 1]); expect(booked.invoice).toBe(null);
  });
});
