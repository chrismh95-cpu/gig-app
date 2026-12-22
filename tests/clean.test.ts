// Loaded data is tidied before the app uses it, and real data comes through exactly as it was.
import { describe, expect, test } from "vitest";
import { blank, cleanData, migrate, sample } from "../src/data";
const copy = (x: any) => JSON.parse(JSON.stringify(x));

describe("tidying loaded data", () => {
  test("ordinary data is not changed at all", () => { for (const d of [sample(), blank()]) { const was = copy(d); expect(copy(cleanData(d))).toEqual(was); } });
  test("odd ids become plain ones and everything still points at the right thing", () => {
    const d: any = sample(), odd = (s: string) => s + ` ('"<b>)`;
    const c = d.clients[0].id, v = d.venues[0].id, b = d.bands[0].id, m = d.musicians[1].id;
    d.clients[0].id = odd(c); d.clients[0].venueIds = [odd(v)]; d.venues[0].id = odd(v); d.bands[0].id = odd(b); d.musicians[1].id = odd(m);
    d.bands[0].rules = [{ id: "r1", top: [{ who: odd(m), amount: 50 }], rest: { [odd(m)]: 100 } }];
    d.gigs.forEach((g: any) => { if (g.clientId === c) g.clientId = odd(c); if (g.venueId === v) g.venueId = odd(v); if (g.act === b) g.act = odd(b); }); d.bands.forEach((x: any) => { x.lineups.forEach((l: any) => l.members = l.members.map((i: string) => i === m ? odd(m) : i)); });
    const nc = d.gigs.filter((g: any) => g.clientId === odd(c)).length, name = d.clients[0].name; migrate(d);
    const id = d.clients[0].id; expect(id).toMatch(/^[\w-]+$/); expect(d.clients[0].name).toBe(name); expect(d.gigs.filter((g: any) => g.clientId === id).length).toBe(nc); expect(nc).toBeGreaterThan(0);
    expect(d.clients[0].venueIds).toEqual([d.venues[0].id]); const mid = d.musicians[1].id; expect(d.bands[0].lineups[0].members).toContain(mid); expect(d.bands[0].rules[0].top[0].who).toBe(mid); expect(Object.keys(d.bands[0].rules[0].rest)).toEqual([mid]);
    expect(d.gigs.some((g: any) => g.act === d.bands[0].id)).toBe(true);
  });
  test("two odd ids that look alike stay two different things; names and notes keep every character", () => {
    const d: any = sample(); d.clients[0].id = "a<b"; d.clients[1].id = "a>b"; d.clients[0].name = d.clients[0].notes = `Tom & "Jerry's" <Bar>`; cleanData(d);
    expect(d.clients[0].id).not.toBe(d.clients[1].id); expect(d.clients[0].name).toBe(`Tom & "Jerry's" <Bar>`); expect(d.clients[0].notes).toBe(d.clients[0].name);
  });
});
