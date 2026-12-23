// What gigging costs: miles, gas, what fills itself in, and what a year adds up to.
import { beforeEach, describe, expect, test } from "vitest";
import { costRows, costSum, gigCost, mapMiles, mileRate, mileage, tripOf } from "../src/logic";
import { cleanData } from "../src/data/clean";
import { gigOf, setup } from "./fixture";
import { findCars, gasPrice } from "../server/src/mpg.js";

const HOME = "1 Home St", mk = (s: any = {}, gigs: any[] = []) => { const d: any = setup({ gigs, expenses: [], gear: [] } as any); Object.assign(d.settings, { home: HOME, travel: "drive", car: { mpg: 25, gas: 4 }, ...s }); d.drive = { [HOME + "|12 Main St"]: { min: 30, mi: 25 } }; return d; };
const G = (x: any = {}) => gigOf({ venueId: "v1", date: "2026-12-01", ...x });
describe("getting there", () => {
  test("a driver's gig fills itself in: miles there and back, gas, and the IRS rate", () => { const g = G(); mk({}, [g]); expect(tripOf(g)).toEqual({ drove: true, miles: 50, own: false, gas: 8, fare: 0, tax: 38 }); expect(gigCost(g)).toBe(8); });
  test("your own miles win; not driving means no miles, just the fare", () => { const g = G({ trip: { miles: 10 } }), h = G({ trip: { drove: false, fare: 22 } }); mk({}, [g, h]); expect(tripOf(g)).toMatchObject({ miles: 10, own: true }); expect(tripOf(h)).toMatchObject({ drove: false, miles: null, gas: 0, fare: 22, tax: 0 }); });
  test("nobody said how they travel, or it depends: nothing is assumed", () => { const g = G(); for (const travel of ["", "mix"]) { mk({ travel }, [g]); expect(tripOf(g).drove).toBe(null); expect(gigCost(g)).toBe(0); } mk({ travel: "ride" }, [g]); expect(tripOf(g).drove).toBe(false); });
  test("no address, no home or no mileage: blank, never a guess", () => { const g = G({ venueId: "v2" }), h = G(); mk({}, [g, h]); expect(mapMiles(g)).toBe(null); expect(tripOf(g).gas).toBe(0); mk({ car: {} }, [h]); expect(tripOf(h)).toMatchObject({ miles: 50, gas: 0 }); mk({ home: "" }, [h]); expect(tripOf(h).miles).toBe(null); });
  test("the IRS rate follows the day you drove (it changed on July 1, 2026)", () => { expect([mileRate("2025-12-31"), mileRate("2026-01-01"), mileRate("2026-06-30"), mileRate("2026-07-01"), mileRate("2026-12-31")]).toEqual([0.70, 0.725, 0.725, 0.76, 0.76]); });
});
describe("a year of costs", () => {
  let d: any; beforeEach(() => { d = mk({}, [G({ id: "a" }), G({ id: "next", date: "2026-12-30" }), G({ id: "off", status: "cancelled" }), G({ id: "noaddr", venueId: "v2" })]); });
  test("typed costs, gear bought that year and played gigs count; upcoming, cancelled and undated don't", () => {
    d.expenses.push({ id: "e1", cat: "mkt", sub: "ads", name: "Ad", amount: 20, date: "2026-03-01" }, { id: "e2", cat: "other", name: "Old", amount: 5, date: "2025-03-01" }); d.gear.push({ id: "k1", name: "Mic", kind: "sound", price: 99, date: "2026-02-01" }, { id: "k2", name: "Guitar", kind: "inst", price: 1000, date: "" });
    const r = costRows("2026-01-01", "2026-12-31"); expect(r.map(x => x.name)).toEqual(["Gas", "Ad", "Mic"]); expect(costSum(r)).toBe(127);
  });
  test("mileage says which gigs it couldn't count", () => { const m = mileage("2026"); expect([m.miles, m.tax, m.rows.length, m.noAddress.map(g => g.id), m.waiting.length]).toEqual([50, 38, 1, ["noaddr"], 0]); });
  test("a backup can't sneak anything odd in through the new lists", () => { const c: any = cleanData({ gigs: [{ id: "g", trip: { miles: "1);x(" } }], expenses: [{ id: "a');b('", gigId: "'x", date: "2026-01-01'", amount: "5<" }], gear: [{ id: "k'", price: "9'" }] }); expect(JSON.stringify(c)).not.toMatch(/['<()]/); });
});
describe("looking up miles per gallon", () => {
  const say = (map: Record<string, any>) => async (u: string) => { const k = Object.keys(map).find(k => u.includes(k)); return { ok: true, text: async () => JSON.stringify(k ? map[k] : null) } as any; };
  const site = say({ "menu/make": { menuItem: [{ text: "Toyota", value: "Toyota" }, { text: "Mercedes-Benz", value: "Mercedes-Benz" }] }, "menu/model": { menuItem: [{ value: "Sienna 2WD" }, { value: "Sienna AWD" }, { value: "Camry" }] }, "menu/options": { menuItem: { text: "Auto 6-spd, 6 cyl", value: "123" } }, "vehicle/123": { comb08: "21" } });
  test("part of the model is enough, whatever the capitals", async () => { expect(await findCars({ year: "2016", make: "toyota", model: "sienna" }, site)).toEqual({ cars: [{ name: "2016 Toyota Sienna 2WD, Auto 6-spd, 6 cyl", mpg: 21 }, { name: "2016 Toyota Sienna AWD, Auto 6-spd, 6 cyl", mpg: 21 }] }); });
  test("no match, or half filled in", async () => { expect(await findCars({ year: "2016", make: "Zzz", model: "x" }, site)).toEqual({ cars: [] }); expect((await findCars({ year: "16", make: "Toyota", model: "x" }, site) as any).error).toMatch(/year/); });
  test("the gas price is one sane number, or a plain failure", async () => { const say2 = (t: string, ok = true) => async () => ({ ok, text: async () => t }) as any; expect(await gasPrice(say2('{"regular":"3.179","e85":"2.5"}'))).toEqual({ regular: 3.18 }); for (const bad of ['{}', '{"regular":"0"}', "<html>"]) await expect(gasPrice(say2(bad))).rejects.toThrow(); await expect(gasPrice(say2("", false))).rejects.toThrow(); });
});
