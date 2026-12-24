import { beforeEach, describe, expect, test, vi } from "vitest";
import { setup } from "./fixture";
import { blank, KEY, loadSaved, migrate, sample, store } from "../src/data";

function fakeStorage() {
  const m = new Map<string, string>();
  vi.stubGlobal("localStorage", { getItem: (k: string) => m.has(k) ? m.get(k) : null, setItem: (k: string, v: string) => void m.set(k, String(v)), removeItem: (k: string) => void m.delete(k) });
  return m;
}
beforeEach(() => { setup(); });

describe("old backups still load", () => {
  test("a v0.1-style backup (venue as text, no payouts, single phone/email) is brought up to date", () => {
    const old: any = { gigs: [{ id: "g1", title: "Bar gig", date: "2026-05-01", venue: "The Bar", address: "1 Lake Rd", pay: 200, status: "paid", act: "solo" }, { id: "g2", title: "Bar gig", date: "2026-06-01", venue: "the bar", pay: 200, status: "booked", act: "solo" }],
      clients: [{ id: "c1", name: "Bar", contacts: [{ name: "Sam", phone: "555-0100", email: "sam@example.com" }] }], musicians: [], bands: [{ id: "b1", name: "LF", lineups: [] }],
      settings: { terms: 14, cut: { silver: 200, gold: 350 }, nextInv: 1001 } };
    const d = migrate(old);
    expect(d.venues.length).toBe(1); expect(d.venues[0]).toMatchObject({ name: "The Bar", address: "1 Lake Rd" });
    expect(d.gigs.every(g => g.venueId === d.venues[0].id && g.roomId === "" && Array.isArray(g.payouts))).toBe(true);
    expect(d.clients[0].contacts[0]).toMatchObject({ phones: ["555-0100"], emails: ["sam@example.com"], invEmails: [] });
    expect(d.clients[0].autoInvoice).toBe(false); expect(d.bands[0]).toMatchObject({ invoiceAs: "LF", rules: [] });
    expect(d.settings.cut).toMatchObject({ silver: 250, gold: 500, diamondGig: 1000, v: 4 });
    expect(d.gigs.map(g => g.no)).toEqual([1, 2]); expect(d.links).toEqual([]); expect(d.cal.skipAllDay).toBe(true);
  });
  test("every gig ends up on one of the five statuses: On hold becomes Inquiry, a missing or unknown one becomes Booked", () => {
    const G = (id: string, status?: string) => ({ id, title: id, date: "2027-01-0" + id.slice(1), pay: 100, act: "solo", ...(status === undefined ? {} : { status }) });
    const d = migrate({ gigs: [G("g1", "hold"), G("g2"), G("g3", ""), G("g4", "tentative"), G("g5", "inquiry"), G("g6", "invoiced"), G("g7", "paid"), G("g8", "cancelled")], clients: [], musicians: [], bands: [], settings: { terms: 14, cut: {} } } as any);
    expect(d.gigs.map(g => g.status)).toEqual(["inquiry", "booked", "booked", "booked", "inquiry", "invoiced", "paid", "cancelled"]);
  });
  test("running it again changes nothing", () => {
    const d = migrate(sample()); const once = JSON.stringify(d);
    expect(JSON.stringify(migrate(d))).toBe(once);
  });
  test("cutoffs you set yourself (v4) are left alone; older ones move to the v0.31 amounts once", () => {
    const d = sample(); d.settings.cut = { silver: 300, gold: 600, diamondGig: 900, v: 4 };
    expect(migrate(d).settings.cut).toEqual({ silver: 300, gold: 600, diamondGig: 900, v: 4 });
    const o = sample(); o.settings.cut = { silver: 225, gold: 500, diamondGig: 750, v: 3 };
    expect(migrate(o).settings.cut).toEqual({ silver: 250, gold: 500, diamondGig: 1000, v: 4 });
  });
  test("a Drummer Mode pick from before v0.58 (when both modes showed everything) becomes Manager Mode once; a pick made since stays", () => {
    const old = sample(); delete old.settings.modeV; old.settings.level = "simple"; migrate(old); expect([old.settings.level, old.settings.modeV]).toEqual(["advanced", 1]);
    old.settings.level = "simple"; migrate(old); expect(old.settings.level).toBe("simple");   // picked on v0.58: it sticks
    const fresh = blank(); expect(fresh.settings.modeV).toBe(1); fresh.settings.level = "simple"; expect(migrate(fresh).settings.level).toBe("simple");
    const never = sample(); delete never.settings.modeV; migrate(never); expect([never.settings.level, never.settings.modeV]).toEqual([undefined, 1]);
  });
  test("a gig's terms that just repeat your usual aren't a lock (once)", () => {
    const d = sample(); delete d.settings.lockV; d.settings.terms = 14; d.gigs[0].terms = 14; d.gigs[1].terms = 30;
    migrate(d); expect(d.gigs[0].terms).toBeUndefined(); expect(d.gigs[1].terms).toBe(30); expect(d.settings.lockV).toBe(1);
  });
});

describe("what the app opens with", () => {
  test("nothing saved: an empty app with the startup wizard still to run", () => { fakeStorage(); const d = loadSaved(); expect(d.settings.sample).toBe(false); expect(d.gigs.length).toBe(0); expect(d.settings.name).toBe(""); expect(d.setup).toEqual({}); });
  test("data from before the wizard never gets the wizard on its own", () => { expect(migrate(sample()).setup).toBeUndefined(); });
  test("your saved copy", () => { fakeStorage(); const b = blank(); b.settings.name = "Kept"; store(JSON.stringify(b)); expect(loadSaved().settings.name).toBe("Kept"); });
  test("a broken saved copy opens an empty app, and the unreadable copy is kept to one side", () => { const m = fakeStorage(); m.set(KEY, "{not json"); expect(loadSaved().gigs).toEqual([]); expect(m.get(KEY + "-unreadable")).toBe("{not json"); });
  test("data saved under the old working name is moved over once", () => {
    const m = fakeStorage(); const b = blank(); b.settings.name = "Old"; m.set("gig" + "ger-data", JSON.stringify(b));
    expect(loadSaved().settings.name).toBe("Old"); expect(m.has("gig" + "ger-data")).toBe(false); expect(m.has(KEY)).toBe(true);
  });
  test("an empty app has no gigs, clients, venues or bands, and only you as a musician", () => {
    const b = blank(); expect([b.gigs, b.clients, b.venues, b.bands].map(x => x.length)).toEqual([0, 0, 0, 0]); expect(b.musicians.length).toBe(1); expect(b.settings.sample).toBe(false);
  });
});
