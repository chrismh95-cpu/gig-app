import { describe, expect, test } from "vitest";
import { gigOf, setup } from "./fixture";
import { missingOf, needLevel, needsSummary, needsText, showUpNeeds } from "../src/logic";

// The clock is frozen at Dec 22 2026.
const imp = (o: any = {}) => gigOf({ needsInfo: true, clientId: "", venueId: "", pay: 0, start: "", date: "2026-11-01", ...o });

describe("Needs you: what imported gigs still need, in order", () => {
  test("a bare past gig needs everything; who played is always asked; paid or not only once it's played", () => {
    setup();
    expect(missingOf(imp())).toEqual(["client", "who", "pay", "paid", "venue", "time"]);
    expect(missingOf(imp({ clientId: "c1", pay: 300, venueId: "v1", start: "19:00" }))).toEqual(["who", "paid"]);
    expect(missingOf(imp({ date: "2027-01-10" }))).not.toContain("paid");
    expect(needLevel(imp())).toBe(0); expect(needLevel(imp({ clientId: "c1" }))).toBe(1);
  });
  test("levels: client, then who played and the pay, then paid or not, then venue and time", () => {
    setup();
    const gs = [imp(), imp(), imp({ clientId: "c1", pay: 300, venueId: "v1", start: "19:00" })];
    expect(needsSummary(gs)).toEqual([{ n: 2, what: "a client" }, { n: 3, what: "who played and the pay" }, { n: 3, what: "paid or not" }, { n: 2, what: "a venue and a start time" }]);
  });
  test("the row: top level is the headline, the rest follow with 'then'; a count shows only when it differs", () => {
    setup();
    const gs = [imp({ start: "19:00" }), imp({ start: "19:00" }), imp({ start: "19:00", venueId: "v1" })];
    expect(needsText(gs)).toEqual({ t1: "3 gigs need a client", t2: "Then who played and the pay, then paid or not, then 2 need a venue" });
    expect(needsText([imp({ clientId: "c1", pay: 200, venueId: "v1", start: "19:00", date: "2027-02-01" })])).toEqual({ t1: "1 gig needs who played", t2: "" });
    expect(needsText([])).toEqual({ t1: "", t2: "" });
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
