import { describe, expect, test } from "vitest";
import { gigOf, setup } from "./fixture";
import { evenOut, isPay, jarN, jarShare, owed, paidTotal, payoutTotal, rulePayouts, splitBy, syncSplits, takeHome, tipEst, tipsOf, vis, VG } from "../src/logic";

describe("take-home", () => {
  test("gig pay minus what you pay others", () => {
    setup();
    expect(takeHome(gigOf({ pay: 600, payouts: [{ name: "Ainsley", amount: 250 }, { name: "Sound", pct: 10 }] }))).toBe(290);
    expect(payoutTotal(gigOf({ pay: 600, payouts: [{ name: "Sound", pct: 10 }] }))).toBe(60);
  });
  test("never goes below zero before tips", () => {
    setup();
    expect(takeHome(gigOf({ pay: 100, payouts: [{ name: "A", amount: 150 }], tips: 20 }))).toBe(20);
  });
  test("your tips and your share of the band tip jar are added", () => {
    setup();
    expect(takeHome(gigOf({ pay: 300, tips: 40 }))).toBe(340);
    const g = gigOf({ pay: 600, act: "b1", lineupId: "trio", pool: 100, tips: 0 });
    expect(jarN(g)).toBe(3); expect(jarShare(g)).toBe(33.33); expect(takeHome(g)).toBe(633.33);
    expect(jarN(gigOf({ pool: 100, poolN: 5 }))).toBe(5);
    expect(jarN(gigOf({ payouts: [{ name: "A", amount: 1 }, { name: "B", amount: 1 }] }))).toBe(3);
  });
});

describe("tip estimates", () => {
  const link = { id: "L", name: "Sat", d: {}, rules: [], tipFloor: 15, tipRules: [{ id: "t", name: "Summer", months: [6, 7, 8], amount: 60 }] };
  test("a number you saved is verified, even zero", () => {
    setup({ settings: { cut: { silver: 225, gold: 500, diamondGig: 750 }, tipFloor: 8 } });
    expect(tipsOf(gigOf({ tips: 0 }))).toBe(0); expect(tipsOf(gigOf({ tips: 33.5 }))).toBe(33.5);
  });
  test("a played gig with none: link's busy-season tips, then the link's slow-night number, then yours", () => {
    setup({ links: [link], settings: { cut: { silver: 225, gold: 500, diamondGig: 750 }, tipFloor: 8 } });
    expect(tipEst(gigOf({ date: "2026-07-04", linkId: "L" }))).toBe(60);
    expect(tipEst(gigOf({ date: "2026-11-07", linkId: "L" }))).toBe(15);
    expect(tipEst(gigOf({ date: "2026-11-07" }))).toBe(8);
  });
  test("no estimate for gigs that haven't happened, or that don't count", () => {
    setup({ settings: { cut: { silver: 225, gold: 500, diamondGig: 750 }, tipFloor: 8 } });
    expect(tipEst(gigOf({ date: "2026-12-22" }))).toBe(0);
    expect(tipEst(gigOf({ date: "2027-01-05" }))).toBe(0);
    expect(tipEst(gigOf({ date: "2026-11-07", status: "cancelled" }))).toBe(0);
    expect(tipEst(gigOf({ date: "2026-11-07", status: "inquiry" }))).toBe(0);
  });
});

describe("owed", () => {
  test("what's left after payments, for played or invoiced gigs", () => {
    setup();
    expect(owed(gigOf({ pay: 300, date: "2026-12-01", payments: [{ amount: 100, date: "2026-12-02" }] }))).toBe(200);
    expect(paidTotal(gigOf({ payments: [{ amount: "100", date: "x" }, { amount: 50.5, date: "x" }] }))).toBe(150.5);
    expect(owed(gigOf({ pay: 300, status: "invoiced", date: "2027-02-01" }))).toBe(300);
  });
  test("nothing owed for upcoming booked gigs, paid, holds, inquiries or cancelled", () => {
    setup();
    expect(owed(gigOf({ date: "2026-12-22" }))).toBe(0);
    for (const status of ["paid", "hold", "inquiry", "cancelled"]) expect(owed(gigOf({ status }))).toBe(0);
  });
});

describe("percents that even themselves out", () => {
  test("typed ones stay, paid ones get nothing, the rest share what's left and it adds up to 100", () => {
    expect(evenOut(["a", "b", "c"], {}, new Set())).toEqual({ a: 34, b: 33, c: 33 });
    expect(evenOut(["a", "b", "c"], { a: 50 }, new Set(["a"]))).toEqual({ a: 50, b: 25, c: 25 });
    expect(evenOut(["a", "b", "c"], { a: 50, b: 20, c: 25 }, new Set(["a", "b"]))).toEqual({ a: 50, b: 20, c: 30 });
    expect(evenOut(["a", "b"], {}, new Set(), new Set(["b"]))).toEqual({ a: 100, b: 0 });
    expect(evenOut(["a", "b"], { a: 120 }, new Set(["a"]))).toEqual({ a: 120, b: 0 });
  });
  test("a flat rate from $100 up is pay, unless the fine print says another number; a percent never is", () => {
    setup(); expect([99, 100].map(amount => isPay({ who: "a", amount }))).toEqual([false, true]); expect(isPay({ who: "a", pct: 60 })).toBe(false);
  });
});

describe("band splits", () => {
  test("someone with only a name is paid first and shows up by that name", () => {
    setup(); const b: any = { rules: [{ min: "", max: "", top: [{ who: "", name: "House Sound", amount: 50 }], rest: "even" }] };
    expect(splitBy(b, 250, ["me", "m2"])).toEqual({ "~House Sound": 50, me: 100, m2: 100 });
  });
  const band = (rules: any[]) => ({ id: "b1", name: "LF", rules, lineups: [{ id: "duo", members: ["me", "m2"] }, { id: "trio", members: ["me", "m2", "m3"] }] });
  test("no rules: split evenly", () => {
    setup();
    expect(splitBy(band([]), 300, ["me", "m2", "m3"])).toEqual({ me: 100, m2: 100, m3: 100 });
    expect(splitBy(band([]), 100, ["me", "m2", "m3"])).toEqual({ me: 33.33, m2: 33.33, m3: 33.33 });
  });
  test("the first rule whose pay range fits wins; the top end of a range is not included", () => {
    setup();
    const b = band([{ id: "low", min: "", max: 300, top: [], rest: "even" }, { id: "high", min: 300, max: "", top: [{ who: "me", amount: 50 }], rest: "even" }]);
    expect(splitBy(b, 299, ["me", "m2"])).toEqual({ me: 149.5, m2: 149.5 });
    expect(splitBy(b, 300, ["me", "m2"])).toEqual({ me: 175, m2: 125 });
  });
  test("off-the-top amounts ($ or %) come out first, then the rest by percent", () => {
    setup();
    const b = band([{ id: "r", top: [{ who: "me", amount: 50 }, { who: "m3", pct: 10 }], rest: { me: 60, m2: 40 } }]);
    expect(splitBy(b, 1000, ["me", "m2", "m3"])).toEqual({ me: 560, m3: 100, m2: 340 });
  });
  // By percent follows who actually played (v0.62). Before, the percents were paid as typed whoever played: a rule written for the
  // duo paid the other two in a four-piece nothing.
  const four = ["me", "m2", "m3", "m4"];
  test("a duo's percents on a four-piece gig: the two the rule doesn't name get an even share, the two it names split what's left 60 / 40", () => {
    setup(); const b = band([{ id: "r", top: [], rest: { me: 60, m2: 40 } }]);
    expect(splitBy(b, 1000, ["me", "m2"])).toEqual({ me: 600, m2: 400 });            // the people it was written for: as typed
    expect(splitBy(b, 1000, four)).toEqual({ m3: 250, m4: 250, me: 300, m2: 200 });
    expect(splitBy(b, 1000, four, true)).toEqual({ me: 600, m2: 400 });             // how it used to come out
  });
  test("a four-piece's percents on a duo gig: nobody who didn't play is paid, and the two who did split it all in the same proportions", () => {
    setup(); const b = band([{ id: "r", top: [], rest: { me: 40, m2: 20, m3: 20, m4: 20 } }]);
    expect(splitBy(b, 600, ["me", "m2"])).toEqual({ me: 400, m2: 200 });
    expect(splitBy(b, 600, ["me", "m9"])).toEqual({ m9: 300, me: 300 });             // a sub the rule never heard of: an even share
    expect(splitBy(b, 600, ["m8", "m9"])).toEqual({ m8: 300, m9: 300 });             // every percent belongs to someone who didn't play: evenly
  });
  test("a flat $150 that's someone's whole pay, then the rest", () => {
    setup();
    // Saved by the rule form in a duo: the rest went By percent on its own, 0 for you and 100 for the other one.
    const old = band([{ id: "r", top: [{ who: "me", amount: 150 }], rest: { me: 0, m2: 100 } }]);
    expect(splitBy(old, 400, ["me", "m2"])).toEqual({ me: 150, m2: 250 });           // the first lineup: exactly as before
    expect(splitBy(old, 800, four)).toEqual({ me: 150, m3: 216.67, m4: 216.67, m2: 216.67 });   // it was m2 650 and the other two nothing
    // Saved now in a band with more than one lineup: the rest stays even, and `whole` leaves you out of it.
    const now = band([{ id: "r", top: [{ who: "me", amount: 150, whole: true }], rest: "even" }]);
    expect(splitBy(now, 400, ["me", "m2"])).toEqual({ me: 150, m2: 250 }); expect(splitBy(now, 800, four)).toEqual({ me: 150, m2: 216.67, m3: 216.67, m4: 216.67 });
    // A flat rate without the mark is a fee on top of a share, as it always was.
    expect(splitBy(band([{ id: "r", top: [{ who: "me", amount: 50 }], rest: "even" }]), 250, ["me", "m2"])).toEqual({ me: 150, m2: 100 });
    // A typed 0 is no share, whoever else plays. Someone with a rate of their own and no percent doesn't share either.
    expect(splitBy(band([{ id: "r", top: [{ who: "m3", pct: 10 }], rest: { me: 60, m2: 40 } }]), 1000, four)).toEqual({ m3: 100, m4: 300, me: 360, m2: 240 });
  });
  test("percents that don't add up to 100: as typed for the people they name, made to fill the rest when someone else plays", () => {
    setup(); const b = band([{ id: "r", top: [], rest: { me: 50, m2: 30 } }]);
    expect(splitBy(b, 1000, ["me", "m2"])).toEqual({ me: 500, m2: 300 });            // the other 20% stays with you (your take-home is what's left)
    expect(splitBy(b, 1200, ["me", "m2", "m3"])).toEqual({ m3: 400, me: 500, m2: 300 });   // m3 a third; 50 and 30 share the other two thirds
    expect(Object.values(splitBy(b, 1200, ["me", "m2", "m3"])).reduce((a, x) => a + x, 0)).toBe(1200);
  });
  test("payouts list everyone but you", () => {
    setup();
    expect(rulePayouts(gigOf({ act: "b1", lineupId: "trio", pay: 600 }))).toEqual([{ name: "Ainsley", amount: 200, rule: true }, { name: "Derek", amount: 200, rule: true }]);
    expect(rulePayouts(gigOf({ act: "solo", pay: 600 }))).toBe(null);
    expect(rulePayouts(gigOf({ act: "b1", pay: 0 }))).toBe(null);
  });
  test("a gig with no lineup picked uses the band's first lineup", () => {
    setup();
    expect(rulePayouts(gigOf({ act: "b1", lineupId: "", pay: 300 }))).toEqual([{ name: "Ainsley", amount: 150, rule: true }]);
  });
  test("band gigs follow the band's split unless locked, complicated, or waiting in the later pile", () => {
    const mine = [{ name: "Sub", amount: 5 }];
    const d = setup({ gigs: [
      gigOf({ id: "follow", act: "b1", lineupId: "duo", pay: 400, payouts: mine }),
      gigOf({ id: "locked", act: "b1", lineupId: "duo", pay: 400, payouts: mine, splitLock: true }),
      gigOf({ id: "cx", act: "b1", lineupId: "duo", pay: 400, payouts: mine, cx: true }),
      gigOf({ id: "later", act: "b1", lineupId: "duo", pay: 400, payouts: mine, later: "split" }),
      gigOf({ id: "solo", act: "solo", pay: 400, payouts: mine }),
    ] });
    syncSplits();
    const po = Object.fromEntries(d.gigs.map(g => [g.id, g.payouts]));
    expect(po.follow).toEqual([{ name: "Ainsley", amount: 200, rule: true }]);
    expect(po.locked).toBe(mine); expect(po.cx).toBe(mine); expect(po.later).toBe(mine); expect(po.solo).toBe(mine);
  });
});

describe("hidden repeating gigs", () => {
  test("repeating gigs more than 90 days out are hidden; one-offs never are", () => {
    setup({ gigs: [
      gigOf({ id: "near", date: "2027-03-22", seriesId: "s" }),
      gigOf({ id: "far", date: "2027-03-23", seriesId: "s" }),
      gigOf({ id: "oneoff", date: "2027-09-01" }),
      gigOf({ id: "cal1", date: "2027-06-01", calKey: "u1|2027-06-01" }), gigOf({ id: "cal2", date: "2027-06-08", calKey: "u1|2027-06-08" }),
      gigOf({ id: "calsolo", date: "2027-06-01", calKey: "u2|2027-06-01" }),
    ] });
    expect(VG().map(g => g.id)).toEqual(["near", "oneoff", "calsolo"]);
    expect(vis(gigOf({ date: "2027-03-23", seriesId: "s" }))).toBe(false);
  });
});

// What a gig pays per hour, door to door.
import { gigMinutes, hourly, hourlyOf } from "../src/logic";
describe("per hour, door to door", () => {
  test("playing + your usual load-in and pack-out + the drive both ways", () => {
    const d = setup();
    const g = gigOf({ start: "19:00", end: "22:00", pay: 300 });
    expect(gigMinutes(g)).toMatchObject({ play: 180, before: 60, after: 30, drive: 0, total: 270 });   // usual: 60 before, 30 after
    expect(gigMinutes(g, 25)).toMatchObject({ drive: 50, total: 320 });
    expect(hourly(g, 30)).toBeCloseTo(300 / 5.5);
    d.settings.loadInMin = 90; d.settings.packOutMin = 0;
    expect(gigMinutes(g)).toMatchObject({ before: 90, after: 0, total: 270 });
  });
  test("a load-in or call time on the gig replaces your usual load-in (the earlier one counts)", () => {
    setup();
    expect(gigMinutes(gigOf({ start: "19:00", end: "22:00", loadIn: "17:00" }))).toMatchObject({ before: 120, ownBefore: true });
    expect(gigMinutes(gigOf({ start: "19:00", end: "22:00", loadIn: "18:00", call: "16:30" } as any))).toMatchObject({ before: 150 });
  });
  test("past midnight still adds up; no times means no answer", () => {
    setup();
    expect(gigMinutes(gigOf({ start: "21:00", end: "01:00" }))!.play).toBe(240);
    expect(gigMinutes(gigOf({ start: "", end: "" }))).toBe(null); expect(hourly(gigOf({ start: "19:00", end: "" }))).toBe(null);
  });
  test("several gigs: all the take-home over all the hours, skipping gigs without times", () => {
    setup();
    const gs = [gigOf({ start: "19:00", end: "22:00", pay: 450 }), gigOf({ start: "18:00", end: "20:00", pay: 175 }), gigOf({ start: "", end: "", pay: 999 })];
    const r = hourlyOf(gs)!; expect(r.n).toBe(2); expect(r.hours).toBe(4.5 + 3.5); expect(r.rate).toBeCloseTo(625 / 8);
  });
});
