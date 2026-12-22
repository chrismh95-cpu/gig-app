import { describe, expect, test } from "vitest";
import { gigOf, setup } from "./fixture";
import { D, markBlank, needLevel, needRows, needTitle, needsOf, showUpNeeds, skipNeed, tidySkips } from "../src/logic";

// The clock is frozen at Dec 22 2026.
const imp = (o: any = {}) => gigOf({ needsInfo: true, clientId: "", venueId: "", pay: 0, start: "", date: "2026-11-01", ...o });
const old = (o: any = {}) => gigOf({ clientId: "c1", venueId: "v1", pay: 300, status: "booked", date: "2026-11-01", ...o });

describe("Needs you: what gigs still need, one row per need, in order", () => {
  test("a gig fresh from the calendar needs everything; who played is always asked; paid or not only once played", () => {
    setup();
    expect(needsOf(imp())).toEqual(["client", "who", "pay", "paid", "venue"]);
    expect(needsOf(imp({ clientId: "c1", pay: 300, venueId: "v1" }))).toEqual(["who", "paid"]);
    expect(needsOf(imp({ date: "2027-01-10" }))).toEqual(["client", "who", "pay", "venue"]);
    expect(needLevel(imp())).toBe(0); expect(needLevel(imp({ clientId: "c1" }))).toBe(1); expect(needLevel(old())).toBe(9);
  });
  test("a filled-in gig is still asked for a blank client, pay (once played) or venue (once played); cancelled and set-aside gigs never", () => {
    setup();
    expect(needsOf(old())).toEqual([]);
    expect(needsOf(old({ clientId: "", pay: 0, venueId: "" }))).toEqual(["client", "pay", "venue"]);
    expect(needsOf(old({ clientId: "", pay: 0, venueId: "", date: "2027-02-01" }))).toEqual(["client"]);
    expect(needsOf(old({ clientId: "", status: "cancelled" }))).toEqual([]);
    expect(needsOf(imp({ later: "split" }))).toEqual([]);
  });
  test("rows come in order with their own counts", () => {
    setup();
    const gs = [imp(), imp(), imp({ clientId: "c1", pay: 300, venueId: "v1" }), old({ clientId: "" })];
    expect(needRows(gs).map(r => [r.k, r.n, r.fresh])).toEqual([["client", 3, 2], ["who", 3, 3], ["pay", 2, 2], ["paid", 3, 3], ["venue", 2, 2]]);
    expect(needTitle(3, "a client")).toBe("3 gigs need a client"); expect(needTitle(1, "the pay")).toBe("1 gig needs the pay");
  });
  test("stop asking: the row goes, and filling the thing in later forgets the skip", () => {
    const g = old({ clientId: "", venueId: "" }); setup({ gigs: [g] });
    skipNeed([g], "client"); expect(needsOf(g)).toEqual(["venue"]);
    markBlank(g); expect(needsOf(g)).toEqual([]);
    (g as any).clientId = "c1"; tidySkips(); expect((D.gigs[0] as any).skip).toEqual({ venue: true });
    (g as any).venueId = "v1"; tidySkips(); expect((D.gigs[0] as any).skip).toBeUndefined();
  });
  test("a booked gig in the next 30 days with no time or venue can't wait; later ones, past ones and holds can", () => {
    setup();
    const up = (o: any) => gigOf({ status: "booked", date: "2027-01-05", start: "19:00", venueId: "v1", ...o });
    expect(showUpNeeds(up({ start: "" }))).toBe("a start time");
    expect(showUpNeeds(up({ start: "", venueId: "" }))).toBe("a start time and a venue");
    expect(showUpNeeds(up({}))).toBe("");
    expect(showUpNeeds(up({ venueId: "", date: "2027-03-01" }))).toBe("");
    expect(showUpNeeds(up({ venueId: "", date: "2026-12-01" }))).toBe("");
    expect(showUpNeeds(up({ venueId: "", status: "hold" }))).toBe("");
  });
});
