// Loaded data is tidied before the app uses it, and real data comes through exactly as it was.
import { describe, expect, test } from "vitest";
import { blank, cleanData, migrate, PERSONAS, sample } from "../src/data";
import { setup } from "./fixture";
const copy = (x: any) => JSON.parse(JSON.stringify(x));

describe("tidying loaded data", () => {
  test("ordinary data is not changed at all", () => { for (const d of [sample(), blank()]) { const was = copy(d); expect(copy(cleanData(d))).toEqual(was); } });
  test("nor is any of the made-up people's (a calendar brought in, bands, expenses, campaigns)", () => { setup(); for (const p of PERSONAS as any[]) { const d = p.make(), was = copy(d); expect(copy(cleanData(d))).toEqual(was); } });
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
  test("ids, dates and numbers are always plain, whatever a file put there; a list or a box in their place is dropped", () => {
    const d: any = sample(), odd = `x'+"<b>`, g = d.gigs[0], g2 = d.gigs[1], n = d.gigs.length;
    g.id = [odd]; g.venueId = [odd]; g.no = [odd]; g.date = { a: odd }; g.pay = [odd]; g2.clientId = { a: 1 }; g2.start = [odd];
    g2.invoice = { number: [odd], sentAt: "2026-12-01", terms: 14, items: [{ desc: `Music <b>`, qty: odd + "2", rate: `<i>300` }, { desc: "x", qty: [odd], rate: { a: 1 } }], notes: odd };
    d.settings.camp = { name: `Steady <b>`, min: `3${odd}`, days: [odd] }; d.settings.terms = `14${odd}`; d.settings.nextNo = [odd]; d.settings.cut.silver = `250${odd}`; d.settings.car = { year: "2019", make: `Su<b>`, mpg: `27${odd}`, gas: [odd] };
    d.bands[0].rules = [{ id: "r1", min: `100${odd}`, max: [odd], top: [{ who: [odd], amount: `50${odd}`, pct: [odd] }], rest: "even" }];
    d.expenses = [{ id: [odd], date: [odd], amount: `12${odd}`, what: odd }]; d.gear = [{ id: "ok1", price: `99${odd}`, name: odd }];
    migrate(d);
    const flat = (o: any, skip: string[]): string[] => o && typeof o === "object" ? Object.entries(o).flatMap(([k, v]) => skip.includes(k) ? [] : flat(v, skip)) : [String(o)];
    // Outside the words people type (names, notes, descriptions), nothing odd is left anywhere.
    const words = ["name", "title", "notes", "desc", "what", "make", "model", "note", "why", "raw", "address", "tags", "role", "kind", "lead", "phones", "emails", "invEmails", "otherEmails", "phone", "email", "label", "text", "from", "business", "venmo", "zelle", "checks", "home", "dismissReasons", "gigWords", "skipWords", "inst", "part", "short", "invoiceAs", "method", "plays", "level", "status", "city", "pa", "paNote", "power", "stage", "loadIn", "act"];
    for (const v of flat(d, words)) expect(v).not.toMatch(/[<>'"+]/);
    expect(d.gigs.length).toBe(n); expect(d.gigs[0].id).toMatch(/^[\w-]+$/); expect(new Set(d.gigs.map((x: any) => x.id)).size).toBe(n); expect(typeof d.gigs[0].no).toBe("number");
    expect(d.gigs[1].invoice.items[0]).toEqual({ desc: `Music <b>`, qty: "2", rate: "300" }); expect(d.gigs[1].invoice.items[1]).toEqual({ desc: "x", qty: "", rate: "" });
    expect(d.settings.camp.name).toBe(`Steady <b>`); expect(d.settings.camp.min).toBe("3"); expect(d.settings.terms).toBe("14"); expect(d.settings.car.mpg).toBe("27");
    expect(d.bands[0].rules[0].top[0].amount).toBe("50"); expect(d.expenses[0].amount).toBe("12"); expect(d.gear[0].price).toBe("99"); expect(d.gear[0].name).toBe(odd);
  });
});
