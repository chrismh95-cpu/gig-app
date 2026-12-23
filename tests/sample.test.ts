// The made-up gigs: clearly made up, and never mixed into anyone's own data.
import { describe, expect, test } from "vitest";
import { readdirSync, readFileSync } from "node:fs";
import { blank, leaveSample, migrate, sample } from "../src/data";
import { gigOf } from "./fixture";

const REAL = /christopher|lupine|ainsley|virginia ham|tahoe|edgewood|vikingsholm|camp richardson|heavenly|valhalla|emerald bay/i;
describe("the sample", () => {
  test("no real person, band or town in it, or in an empty app", () => { expect(JSON.stringify(sample())).not.toMatch(REAL); expect(JSON.stringify(blank())).not.toMatch(REAL); expect(blank().settings.name).toBe(""); });
  test("no real names in any words the app shows", () => {
    const files = readdirSync("src", { recursive: true }).map(String).filter(f => /\.(js|ts)$/.test(f)); expect(files.length).toBeGreaterThan(40);
    // Notes to ourselves (// lines and the end of a line after //) don't show on screen.
    files.forEach(f => readFileSync("src/" + f, "utf8").split("\n").forEach((l, i) => expect({ at: `${f}:${i + 1}`, shown: l.replace(/(^|\s)\/\/.*$/, "").match(REAL)?.[0] }).toEqual({ at: `${f}:${i + 1}`, shown: undefined })));
  });
});
describe("leaving the sample", () => {
  test("untouched: nothing of it is left", () => { const d = leaveSample(migrate(sample())); expect([d.gigs, d.clients, d.venues, d.bands, d.links].map((x: any) => x.length)).toEqual([0, 0, 0, 0, 0]); expect(d.musicians.length).toBe(1); expect(d.settings).toMatchObject({ name: "", business: "", email: "", phone: "", venmo: "", sample: false }); expect(d.setup).toEqual({}); });
  test("what you typed yourself comes along: your name, a client, a gig; its links to made-up things are cut", () => {
    const d: any = migrate(sample()); d.settings.name = "Dana"; d.settings.terms = 30; d.clients.push({ id: "c_mine", name: "My Client", contacts: [], venueIds: [d.venues[0].id] });
    d.gigs.push(gigOf({ id: "g1", clientId: "c_mine", venueId: d.venues[0].id, act: d.bands[0].id, pay: 250 }), gigOf({ id: "g2", clientId: d.clients[0].id }));
    const n: any = leaveSample(d); expect(n.settings).toMatchObject({ name: "Dana", terms: 30, business: "" }); expect(n.musicians.map((m: any) => m.name)).toEqual(["Dana"]); expect(n.clients).toMatchObject([{ id: "c_mine", venueIds: [] }]);
    expect(n.gigs.map((g: any) => [g.id, g.clientId, g.venueId, g.act, g.pay])).toEqual([["g1", "c_mine", "", "solo", 250], ["g2", "", "", "solo", 300]]); expect(JSON.stringify(n)).not.toContain("demo");
  });
  test("your own data is handed back as it is; an unmarked older sample isn't guessed at", () => { const b = blank(); expect(leaveSample(b)).toBe(b); const o: any = sample(); [o.gigs, o.clients, o.venues, o.bands, o.musicians].forEach(l => l.forEach((x: any) => delete x.demo)); expect(leaveSample(o)).toBe(null); });
  test("your own band keeps a sound person who's only a name; flyers for your own gigs come along", () => {
    const d: any = migrate(sample()), theirs = d.gigs[0].id; d.bands.push({ id: "b_mine", name: "Mine", short: "M", lineups: [{ id: "l", name: "Duo", members: ["me"] }], backups: [], rules: [{ id: "r", min: "", max: "", top: [{ who: "", name: "House Sound", amount: 75 }], rest: "even" }] });
    d.gigs.push({ ...d.gigs[0], id: "g_mine", demo: undefined, clientId: "", venueId: "", act: "b_mine", payouts: [] }); d.flyers = [{ id: "f1", gigId: "g_mine" }, { id: "f2", gigId: theirs }, { id: "f3", gigId: "", ids: ["g_mine", theirs] }];
    const n: any = leaveSample(d); expect(n.bands[0].rules[0].top).toMatchObject([{ name: "House Sound", amount: 75 }]); expect(n.flyers.map((f: any) => [f.id, f.ids])).toEqual([["f1", undefined], ["f3", ["g_mine"]]]);
  });
});
