import { describe, expect, test } from "vitest";
import { gigOf, setup, data } from "./fixture";
import { autoInvoice, defaultFrom, dueDate, fromNames, inhTerms, invTotal, isLate, isLocked, numberGigs, termsOf, termsLock, fieldLock, tidyLocks } from "../src/logic";

describe("gig numbers", () => {
  test("old gigs are numbered oldest first, starting from the next number", () => {
    const d = data({ gigs: [gigOf({ id: "b", date: "2026-05-01" }), gigOf({ id: "a", date: "2026-01-01" }), gigOf({ id: "c", date: "2026-05-01", start: "09:00" })] });
    d.settings.nextNo = 1001; numberGigs(d);
    expect(Object.fromEntries(d.gigs.map(g => [g.id, g.no]))).toEqual({ a: 1001, c: 1002, b: 1003 });
    expect(d.settings.nextNo).toBe(1004);
  });
  test("a number never changes, and new gigs go past the highest one", () => {
    const d = data({ gigs: [gigOf({ id: "a", no: 227 }), gigOf({ id: "new" })] });
    d.settings.nextNo = 5; numberGigs(d);
    expect(d.gigs.map(g => g.no)).toEqual([227, 228]); expect(d.settings.nextNo).toBe(229);
  });
  test("a copied number (a repeat) is replaced so no two gigs share one", () => {
    const d = data({ gigs: [gigOf({ id: "a", no: 10 }), gigOf({ id: "copy", no: 10 })] });
    numberGigs(d);
    expect(d.gigs.map(g => g.no)).toEqual([10, 11]);
  });
});

describe("payment terms: you → client → linked gigs → the gig", () => {
  test("each level overrides the one above", () => {
    setup({ links: [{ id: "L", name: "x", d: { terms: 30 } }, { id: "L0", name: "y", d: {} }] });
    expect(termsOf(gigOf({ clientId: "c1" }))).toBe(14);
    expect(inhTerms(gigOf({ clientId: "c1" }))).toEqual({ n: 14, from: "your usual", level: "you" });
    expect(inhTerms(gigOf({ clientId: "c2" }))).toEqual({ n: 45, from: "Big Hotel", level: "client" });
    expect(inhTerms(gigOf({ clientId: "c2", linkId: "L" }))).toEqual({ n: 30, from: "its linked gigs", level: "link" });
    expect(termsOf(gigOf({ clientId: "c2", linkId: "L0" }))).toBe(45);
    expect(termsOf(gigOf({ clientId: "c2", linkId: "L", terms: 7 }))).toBe(7);
    expect(termsOf(gigOf({ clientId: "c2", terms: 0 }))).toBe(0);
    expect(termsOf(gigOf({ clientId: "c2", terms: "" }))).toBe(45);
  });
  // Locks only show where a gig goes against a rule from its linked gigs or its client. Never against your app-wide usual.
  test("no lock for going against your app-wide usual", () => {
    setup();
    expect(isLocked(gigOf())).toBe(false); expect(isLocked(gigOf({ locks: {} }))).toBe(false);
    const g = gigOf({ clientId: "c1", terms: 7 });          // c1 has no terms of its own
    expect(termsOf(g)).toBe(7); expect(termsLock(g)).toBe(false); expect(isLocked(g)).toBe(false);
  });
  test("a lock when the gig goes against its client's or its link's payment terms", () => {
    setup({ links: [{ id: "L", name: "x", d: { terms: 30 } }] });
    expect(termsLock(gigOf({ clientId: "c2", terms: 7 }))).toBe(true);
    expect(termsLock(gigOf({ clientId: "c2", terms: 45 }))).toBe(false);          // same as the client: nothing to lock
    expect(termsLock(gigOf({ clientId: "c1", linkId: "L", terms: 7 }))).toBe(true);
    expect(termsLock(gigOf({ clientId: "c2", linkId: "L", terms: 30 }))).toBe(false);
  });
  test("a linked detail is locked only while it differs from the link", () => {
    setup({ links: [{ id: "L", name: "Gig", d: { pay: 300, start: "19:00" } }] });
    expect(fieldLock(gigOf({ linkId: "L", pay: 400, locks: { pay: true } }), "pay")).toBe(true);
    expect(isLocked(gigOf({ linkId: "L", pay: 400, locks: { pay: true } }))).toBe(true);
    expect(isLocked(gigOf({ linkId: "L", pay: 300, locks: { pay: true } }))).toBe(false);   // matches the link
    expect(isLocked(gigOf({ linkId: "L", pay: 400 }))).toBe(false);                         // differs, but never changed on its own
    expect(isLocked(gigOf({ pay: 400, locks: { pay: true } }))).toBe(false);                // not linked
    expect(isLocked(gigOf({ linkId: "L", notes: "bring the big PA", locks: { notes: true } as any }))).toBe(false); // this gig's notes never lock
    expect(isLocked(gigOf({ splitLock: true }))).toBe(true);
  });
  test("tidying drops what isn't really a lock, and keeps what is", () => {
    const d = setup({ links: [{ id: "L", name: "Gig", d: { pay: 300 } }] });
    const a = gigOf({ clientId: "c1", terms: 14 }), b = gigOf({ clientId: "c2", terms: 45 }), c = gigOf({ clientId: "c2", terms: 7 }), e = gigOf({ clientId: "c1", terms: 30 });
    const f = gigOf({ linkId: "L", pay: 300, start: "20:00", locks: { pay: true, start: true } }), h = gigOf({ pay: 500, locks: { pay: true } });
    d.gigs.push(a, b, c, e, f, h); tidyLocks();
    expect(a.terms).toBeUndefined(); expect(b.terms).toBeUndefined();   // equal to your usual / the client's: they just follow
    expect(c.terms).toBe(7); expect(e.terms).toBe(30);                  // really different: kept (e shows no lock, c does)
    expect(f.locks).toEqual({ start: true });                           // the link sets no start time, so 20:00 differs
    expect(h.locks).toBeUndefined(); expect(h.pay).toBe(500);
    d.clients[1].terms = 7; tidyLocks(); expect(c.terms).toBeUndefined(); // the client moved to the gig's value: lock gone
  });
});

describe("due dates", () => {
  test("a sent invoice keeps the terms printed on it", () => {
    setup();
    const g = gigOf({ clientId: "c2", status: "invoiced", invoice: { sentAt: "2026-12-01", terms: 14 } });
    expect(dueDate(g)).toBe("2026-12-15"); expect(isLate(g)).toBe(true);
  });
  test("auto and outside-the-app invoices follow the gig's current terms", () => {
    setup();
    const g = gigOf({ clientId: "c2", status: "invoiced", invoice: { sentAt: "2026-12-01", terms: 14, auto: true } });
    expect(dueDate(g)).toBe("2027-01-15"); expect(isLate(g)).toBe(false);
  });
  test("due today is not late; not invoiced is never late", () => {
    setup();
    expect(isLate(gigOf({ status: "invoiced", invoice: { sentAt: "2026-12-08", terms: 14 } }))).toBe(false);
    expect(isLate(gigOf({ status: "booked", date: "2026-01-01" }))).toBe(false);
    expect(dueDate(gigOf({ date: "2026-12-05" }))).toBe("2026-12-05");
  });
});

describe("clients who pay without an invoice", () => {
  test("a played, booked gig becomes invoiced (awaiting payment) on its date", () => {
    const d = setup({ gigs: [gigOf({ id: "past", clientId: "c2", date: "2026-12-01" }), gigOf({ id: "future", clientId: "c2", date: "2026-12-30" }), gigOf({ id: "other", clientId: "c1", date: "2026-12-01" }), gigOf({ id: "own", clientId: "c2", date: "2026-12-01", terms: 7 })] });
    d.clients[1].autoInvoice = true; autoInvoice(d);
    const g = Object.fromEntries(d.gigs.map(g => [g.id, g]));
    expect(g.past.status).toBe("invoiced"); expect(g.past.invoice).toEqual({ sentAt: "2026-12-01", terms: 45, auto: true });
    expect(g.own.invoice.terms).toBe(7);
    expect(g.future.status).toBe("booked"); expect(g.other.status).toBe("booked");
  });
});

describe("who an invoice is from", () => {
  test("a band's 'invoices go out as', else your solo name", () => {
    const d = setup();
    expect(defaultFrom(gigOf({ act: "b1" }))).toBe("Lupine Friday Music"); expect(defaultFrom(gigOf())).toBe("Christopher");
    d.settings.business = "Christopher Sings"; expect(defaultFrom(gigOf())).toBe("Christopher Sings");
    expect(fromNames()).toEqual(["Christopher Sings", "Lupine Friday Music", "Christopher"]);
  });
  test("invoice total", () => { expect(invTotal({ items: [{ qty: 2, rate: 150 }, { qty: 1, rate: "50.5" }] })).toBe(350.5); });
});

test("extra days sit on top of whatever the gig follows, sent or not, and aren't a lock", async () => {
  const { dueDate, payDays, isLocked, termsOf } = await import("../src/logic"); setup();
  const g = gigOf({ clientId: "c2", extra: 30, invoice: { sentAt: "2026-12-01", terms: 14 } }); expect(dueDate(g)).toBe("2027-01-14"); expect(termsOf(g)).toBe(45); expect(isLocked(g)).toBe(false);
  expect(dueDate(gigOf({ clientId: "c2", extra: 30, invoice: { sentAt: "2026-12-01", auto: true } }))).toBe("2027-02-14"); expect(payDays(gigOf({ clientId: "c2", extra: 30 }))).toBe(75);
});

describe("how invoices go out", () => {
  test("follows the profile until you change something for invoices; a blank there counts", async () => {
    const { invSet, defaultFrom, fromNames } = await import("../src/logic"); const d: any = setup(); d.settings.business = "Dana Reed"; d.settings.venmo = "@dana";
    expect([invSet("business"), defaultFrom(gigOf()), invSet("venmo")]).toEqual(["Dana Reed", "Dana Reed", "@dana"]);
    d.settings.inv = { business: "Reed Music LLC", venmo: "" }; expect([defaultFrom(gigOf()), invSet("venmo"), fromNames()[0]]).toEqual(["Reed Music LLC", "", "Reed Music LLC"]);
    d.settings.venmo = "@new"; expect(invSet("venmo")).toBe(""); delete d.settings.inv; expect(invSet("venmo")).toBe("@new");
  });
  test("the old Accounts payable tag becomes Invoicing, once, wherever it was", async () => {
    const { migrate, sample } = await import("../src/data"); const d: any = sample(); d.settings.tags = ["Primary", "Accounts payable", "Invoicing"]; d.clients[0].contacts[1].tags = ["Accounts payable"]; migrate(d);
    expect(d.settings.tags).toEqual(["Primary", "Invoicing"]); expect(d.clients[0].contacts[1].tags).toEqual(["Invoicing"]);
  });
});
