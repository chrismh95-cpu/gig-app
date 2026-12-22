import { describe, expect, test } from "vitest";
import { gigOf, setup } from "./fixture";
import { gigTier, stats, tierOf, venueTier } from "../src/logic";

describe("gig tiers (on your take-home)", () => {
  test("silver from $250, gold from $500: the cutoff itself is in the higher tier", () => {
    setup();
    expect(gigTier(0)).toBe("bronze"); expect(gigTier(249.99)).toBe("bronze"); expect(gigTier(250)).toBe("silver");
    expect(gigTier(499)).toBe("silver"); expect(gigTier(500)).toBe("gold"); expect(gigTier(5000)).toBe("gold");
  });
});

describe("client tiers", () => {
  test("one gig at a tier's amount puts the client there (best gig in 12 months, not the average)", () => {
    setup({ gigs: [
      gigOf({ clientId: "c1", pay: 200, date: "2026-11-01" }), gigOf({ clientId: "c1", pay: 200, date: "2026-10-01" }),
      gigOf({ clientId: "c1", pay: 200, date: "2026-09-01" }), gigOf({ clientId: "c1", pay: 700, date: "2026-08-01" }),
      gigOf({ clientId: "c2", pay: 200, date: "2026-11-01" }), gigOf({ clientId: "c2", pay: 250, date: "2026-10-01" }),
    ] });
    const s = stats("c1");
    expect(s.avg).toBe(325); expect(s.best).toBe(700); expect(s.tier).toBe("gold"); expect(s.n).toBe(4);
    expect(tierOf("c2")).toBe("silver");
  });
  test("cancelled gigs, inquiries, holds and gigs over a year old don't count", () => {
    setup({ gigs: [
      gigOf({ clientId: "c1", pay: 100, date: "2026-11-01" }),
      gigOf({ clientId: "c1", pay: 900, date: "2026-11-02", status: "cancelled" }),
      gigOf({ clientId: "c1", pay: 900, date: "2026-11-03", status: "inquiry" }),
      gigOf({ clientId: "c1", pay: 900, date: "2026-11-04", status: "hold" }),
      gigOf({ clientId: "c1", pay: 900, date: "2025-12-21", status: "paid" }),
    ] });
    expect(stats("c1").n).toBe(1); expect(tierOf("c1")).toBe("bronze");
  });
  test("diamond: one gig from $1,000, or 3 gold gigs, or picked by hand", () => {
    const d = setup({ gigs: [gigOf({ clientId: "c1", pay: 100 }), gigOf({ clientId: "c1", pay: 1000 }), gigOf({ clientId: "c2", pay: 999 }), gigOf({ clientId: "c2", pay: 500 })] });
    expect(tierOf("c1")).toBe("diamond"); expect(tierOf("c2")).toBe("gold");      // two golds: still gold
    d.gigs.push(gigOf({ clientId: "c2", pay: 600 })); expect(tierOf("c2")).toBe("diamond"); expect(stats("c2").golds).toBe(3);
    d.gigs.length = 2; d.clients[1].diamond = true; d.gigs.push(gigOf({ clientId: "c2", pay: 100 }));
    expect(tierOf("c2")).toBe("diamond"); expect(stats("c2").manual).toBe(true);
  });
  test("no counted gigs: no tier", () => {
    setup(); expect(tierOf("c1")).toBe(null); expect(tierOf("")).toBe(null);
  });
  test("hero numbers: last 30 days, this year, owed, earned", () => {
    setup({ gigs: [
      gigOf({ clientId: "c1", pay: 300, date: "2026-12-10", status: "paid", payments: [{ amount: 300, date: "2026-12-11" }], payouts: [{ name: "A", amount: 100 }] }),
      gigOf({ clientId: "c1", pay: 400, date: "2026-11-22" }), // exactly 30 days back: not in "30 days"
      gigOf({ clientId: "c1", pay: 500, date: "2026-03-01", status: "invoiced", invoice: { sentAt: "2026-03-02", terms: 14 }, payments: [{ amount: 100, date: "2026-03-05" }] }),
      gigOf({ clientId: "c1", pay: 250, date: "2027-01-15" }),
    ] });
    const s = stats("c1");
    expect(s.d30).toBe(300); expect(s.ytd).toBe(1200); expect(s.owe).toBe(800); expect(s.earned).toBe(1100);
    expect(s.played).toBe(3); expect(s.upcoming).toBe(1); expect(s.last).toBe("2026-12-10"); expect(s.next).toBe("2027-01-15");
  });
});

describe("venue tiers", () => {
  test("same rule as clients: the best gig there in 12 months; diamond = one gig from $1,000 or 3 gold gigs", () => {
    setup({ gigs: [gigOf({ venueId: "v1", pay: 300 }), gigOf({ venueId: "v1", pay: 200 }), gigOf({ venueId: "v2", pay: 100 }), gigOf({ venueId: "v2", pay: 1000 })] });
    expect(venueTier("v1")).toBe("silver"); expect(venueTier("v2")).toBe("diamond"); expect(venueTier("nope")).toBe(null);
  });
});
