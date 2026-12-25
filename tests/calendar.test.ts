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
  test("a monthly repeat on more than one day keeps every day", () => {
    setup();
    const dates = (rule: string, start = "20270101T190000") => parseICS(ev([`UID:r\nSUMMARY:Lakeside\nDTSTART:${start}\nRRULE:${rule}`])).map(e => e.date).filter(d => d <= "2027-03-31");
    expect(dates("FREQ=MONTHLY;BYMONTHDAY=1,15")).toEqual(["2027-01-01", "2027-01-15", "2027-02-01", "2027-02-15", "2027-03-01", "2027-03-15"]);
    expect(dates("FREQ=MONTHLY;BYDAY=1FR,3FR")).toEqual(["2027-01-01", "2027-01-15", "2027-02-05", "2027-02-19", "2027-03-05", "2027-03-19"]);
    expect(dates("FREQ=MONTHLY;BYDAY=-1SA", "20270130T190000")).toEqual(["2027-01-30", "2027-02-27", "2027-03-27"]);
    expect(dates("FREQ=MONTHLY;BYDAY=-2SA", "20270123T190000")).toEqual(["2027-01-23", "2027-02-20", "2027-03-20"]);
    expect(dates("FREQ=MONTHLY;BYDAY=FR;BYSETPOS=2", "20270108T190000")).toEqual(["2027-01-08", "2027-02-12", "2027-03-12"]);   // how Apple writes "the second Friday"
    expect(dates("FREQ=MONTHLY;BYDAY=MO,TU,WE,TH,FR;BYSETPOS=-1", "20270129T190000")).toEqual(["2027-01-29", "2027-02-26", "2027-03-31"]);   // the last weekday
    expect(dates("FREQ=MONTHLY;BYMONTHDAY=-1", "20270131T190000")).toEqual(["2027-01-31", "2027-02-28", "2027-03-31"]);   // the last day
    expect(dates("FREQ=MONTHLY;BYMONTHDAY=31", "20270131T190000")).toEqual(["2027-01-31", "2027-03-31"]);   // no 31st in February: skipped
    expect(dates("FREQ=MONTHLY;BYDAY=5FR", "20270129T190000")).toEqual(["2027-01-29"]);   // no fifth Friday in February or March
    expect(dates("FREQ=MONTHLY;BYDAY=1FR,3FR;COUNT=3")).toEqual(["2027-01-01", "2027-01-15", "2027-02-05"]);
    expect(dates("FREQ=MONTHLY", "20270110T190000")).toEqual(["2027-01-10", "2027-02-10", "2027-03-10"]);
  });
  test("a daily repeat on some weekdays only lands on those days", () => {
    setup();
    const out = parseICS(ev(["UID:d\nSUMMARY:Residency\nDTSTART:20270101T190000\nRRULE:FREQ=DAILY;BYDAY=FR,SA;UNTIL=20270115"]));
    expect(out.map(e => e.date)).toEqual(["2027-01-01", "2027-01-02", "2027-01-08", "2027-01-09", "2027-01-15"]);
  });
  test("an event from a repeat says so; a one-off and a moved date don't", () => {
    setup();
    const out = parseICS(ev(["UID:w\nSUMMARY:Weekly\nDTSTART:20270104T190000\nRRULE:FREQ=WEEKLY;COUNT=2", "UID:w\nRECURRENCE-ID:20270111T190000\nSUMMARY:Weekly\nDTSTART:20270112T190000", "UID:o\nSUMMARY:Once\nDTSTART:20270105T190000"]));
    expect(out.map(e => [e.date, !!e.rec])).toEqual([["2027-01-04", true], ["2027-01-05", false], ["2027-01-12", false]]);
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
