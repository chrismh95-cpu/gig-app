// Made-up data for the tests. "Today" is frozen at Dec 22, 2026 (see setup()).
import { vi } from "vitest";
import { setData } from "../src/logic";
import type { Data, Gig } from "../src/logic/types";

export const TODAY = "2026-12-22";
export function gigOf(x: Partial<Gig> = {}): Gig {
  return { id: "g" + Math.random().toString(36).slice(2), title: "Gig", date: "2026-12-01", start: "19:00", end: "22:00", act: "solo", pay: 300, status: "booked", clientId: "", venueId: "", roomId: "", payments: [], payouts: [], invoice: null, ...x };
}
export function data(x: Partial<Data> = {}): Data {
  return {
    gigs: [], links: [], templates: [],
    clients: [{ id: "c1", name: "Corner Tap", contacts: [] }, { id: "c2", name: "Big Hotel", contacts: [], terms: 45 }],
    venues: [{ id: "v1", name: "Corner Tap", address: "12 Main St", rooms: [{ id: "r1", name: "Patio" }] }, { id: "v2", name: "Big Hotel", rooms: [] }],
    musicians: [{ id: "me", name: "You", me: true }, { id: "m2", name: "Ainsley" }, { id: "m3", name: "Derek" }],
    bands: [{ id: "b1", name: "Lupine Friday", invoiceAs: "Lupine Friday Music", rules: [], lineups: [{ id: "duo", name: "Duo", members: ["me", "m2"] }, { id: "trio", name: "Trio", members: ["me", "m2", "m3"] }] }],
    settings: { name: "Christopher", business: "", terms: 14, cut: { silver: 250, gold: 500, diamondGig: 1000, v: 4 } },
    ...x,
  };
}
// Freeze the clock and load data. Returns the data so a test can poke at it.
export function setup(x: Partial<Data> = {}): Data {
  vi.useFakeTimers(); vi.setSystemTime(new Date(2026, 11, 22, 12));
  const d = data(x); setData(d); return d;
}
