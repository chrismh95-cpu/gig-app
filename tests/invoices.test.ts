import { describe, expect, test } from "vitest";
import { gigOf, setup, data } from "./fixture";
import { autoInvoice, defaultFrom, dueDate, fromNames, inhTerms, invTotal, isLate, isLocked, numberGigs, termsOf } from "../src/logic";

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
    expect(inhTerms(gigOf({ clientId: "c1" }))).toEqual({ n: 14, from: "your usual" });
    expect(inhTerms(gigOf({ clientId: "c2" }))).toEqual({ n: 45, from: "Big Hotel" });
    expect(inhTerms(gigOf({ clientId: "c2", linkId: "L" }))).toEqual({ n: 30, from: "its linked gigs" });
    expect(termsOf(gigOf({ clientId: "c2", linkId: "L0" }))).toBe(45);
    expect(termsOf(gigOf({ clientId: "c2", linkId: "L", terms: 7 }))).toBe(7);
    expect(termsOf(gigOf({ clientId: "c2", terms: 0 }))).toBe(0);
    expect(termsOf(gigOf({ clientId: "c2", terms: "" }))).toBe(45);
  });
  test("a gig with its own terms, split or changed fields is locked", () => {
    setup();
    expect(isLocked(gigOf())).toBe(false); expect(isLocked(gigOf({ locks: {} }))).toBe(false);
    expect(isLocked(gigOf({ terms: 7 }))).toBe(true); expect(isLocked(gigOf({ splitLock: true }))).toBe(true); expect(isLocked(gigOf({ locks: { pay: true } }))).toBe(true);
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
