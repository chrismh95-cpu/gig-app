import { describe, expect, test } from "vitest";
import { gigOf, setup } from "./fixture";
import { guessPay, parseICS, reconcile, splitLocation } from "../src/logic";

const ev = (lines: string[]) => "BEGIN:VCALENDAR\n" + lines.map(l => "BEGIN:VEVENT\n" + l + "\nEND:VEVENT").join("\n") + "\nEND:VCALENDAR";

describe("reading a calendar file", () => {
  test("a weekly repeat: skipped dates are left out and a moved date isn't doubled", () => {
    setup();
    const out = parseICS(ev([
      "UID:a1\nSUMMARY:Corner Tap $250\nLOCATION:Corner Tap\\n12 Main St\nDTSTART:20261205T190000\nDTEND:20261205T220000\nRRULE:FREQ=WEEKLY;COUNT=4\nEXDATE:20261212T190000",
      "UID:a1\nRECURRENCE-ID:20261219T190000\nSUMMARY:Corner Tap moved\nDTSTART:20261220T200000\nDTEND:20261220T230000",
    ]));
    expect(out.map(e => [e.date, e.start, e.title])).toEqual([["2026-12-05", "19:00", "Corner Tap $250"], ["2026-12-20", "20:00", "Corner Tap moved"], ["2026-12-26", "19:00", "Corner Tap $250"]]);
    expect(out[0].key).toBe("a1|2026-12-05"); expect(guessPay(out[0])).toBe(250);
    expect(splitLocation(out[0].location)).toEqual({ name: "Corner Tap", address: "12 Main St" });
  });
  test("monthly on the first Friday, until a date", () => {
    setup();
    const out = parseICS(ev(["UID:m\nSUMMARY:First Friday\nDTSTART:20261106T180000\nRRULE:FREQ=MONTHLY;BYDAY=1FR;UNTIL=20270301"]));
    expect(out.map(e => e.date)).toEqual(["2026-11-06", "2026-12-04", "2027-01-01", "2027-02-05"]);
  });
  test("this app's own feed and cancelled events are never imported", () => {
    setup();
    expect(parseICS(ev(["UID:x@gig-app\nSUMMARY:own\nDTSTART:20261224T100000", "UID:c\nSUMMARY:off\nSTATUS:CANCELLED\nDTSTART:20261224T100000"]))).toEqual([]);
  });
  test("all-day events have no time", () => {
    setup();
    expect(parseICS(ev(["UID:d\nSUMMARY:All day\nDTSTART;VALUE=DATE:20261224"]))[0]).toMatchObject({ date: "2026-12-24", start: "", end: "" });
  });
  test("repeats stop 400 days out", () => {
    setup();
    const out = parseICS(ev(["UID:w\nSUMMARY:Forever\nDTSTART:20261201T190000\nRRULE:FREQ=WEEKLY"]));
    expect(out.at(-1).date <= "2028-01-26").toBe(true); expect(out.length).toBe(61);
  });
});

describe("matching events to gigs (no duplicates)", () => {
  const e = (x: any) => ({ key: x.uid + "|" + x.date, title: "t", start: "", end: "", location: "", ...x });
  test("a gig typed in by hand on the same day and start time gets linked to the event", () => {
    const d = setup({ gigs: [gigOf({ id: "hand", date: "2026-12-30", start: "19:00" })] });
    expect(reconcile([e({ uid: "u", date: "2026-12-30", start: "19:00", end: "22:00" })])).toBe(1);
    expect(d.gigs[0].calKey).toBe("u|2026-12-30"); expect(d.gigs.length).toBe(1);
  });
  test("same day and same place also links", () => {
    const d = setup({ gigs: [gigOf({ id: "hand", date: "2026-12-30", start: "18:00", venueId: "v1" })] });
    reconcile([e({ uid: "u", date: "2026-12-30", start: "19:00", end: "22:00", location: "corner tap, 12 Main St" })]);
    expect(d.gigs[0].calKey).toBe("u|2026-12-30"); expect(d.gigs[0].start).toBe("19:00");
  });
  test("an event moved to another day moves the gig", () => {
    const d = setup({ gigs: [gigOf({ id: "g", date: "2026-12-30", start: "19:00", calKey: "u|2026-12-30" })] });
    reconcile([e({ uid: "u", date: "2026-12-31", start: "20:00", end: "23:00" })]);
    expect(d.gigs[0]).toMatchObject({ date: "2026-12-31", start: "20:00", end: "23:00", calKey: "u|2026-12-31" });
  });
  test("a changed time in the calendar changes the gig", () => {
    const d = setup({ gigs: [gigOf({ id: "g", date: "2026-12-30", start: "19:00", end: "22:00", calKey: "u|2026-12-30" })] });
    expect(reconcile([e({ uid: "u", date: "2026-12-30", start: "18:00", end: "21:00" })])).toBe(1);
    expect(d.gigs[0]).toMatchObject({ start: "18:00", end: "21:00" });
  });
  test("an unrelated event changes nothing", () => {
    const d = setup({ gigs: [gigOf({ id: "g", date: "2026-12-30", start: "19:00" })] });
    expect(reconcile([e({ uid: "u", date: "2027-01-02", start: "12:00" })])).toBe(0); expect(d.gigs[0].calKey).toBeUndefined();
  });
});
