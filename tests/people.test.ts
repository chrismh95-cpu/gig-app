// The four made-up people: every fact a job in tools/judge/jobs.mjs leans on holds, on the test day and on awkward ones.
import { readFileSync } from "node:fs";
import { beforeEach, describe, expect, test, vi } from "vitest";
import { PERSONAS, STAGES, mcParsed, migrate, sample } from "../src/data";
import * as Logic from "../src/logic";
import { MC_SRC, mcEvents, mcLink, mcText, newVenue } from "../src/data";
import { addD, campDue, costRows, costSum, counts, dueDate, getData, guessGig, isLate, needsOf, owed, setData, stats, takeHome, today, tripOf } from "../src/logic";

const REAL = /christopher|lupine|ainsley|virginia ham|tahoe|edgewood|vikingsholm|camp richardson|heavenly|valhalla|emerald bay/i;
const make = (id: string): any => { const d = [...PERSONAS, ...STAGES].find(p => p.id === id)!.make(); setData(d); return d; };
const on = (d: any, n: number) => d.gigs.filter((g: any) => g.date === addD(today(), n));
const sum = (l: number[]) => l.reduce((a, b) => a + b, 0);
// The frozen test day; the last day of a month; New Year's Day; the second of March; a leap day; a Friday (residency night).
const DAYS: [string, number, number, number][] = [["Dec 22", 2026, 11, 22], ["Jul 31", 2026, 6, 31], ["Jan 1", 2027, 0, 1], ["Mar 2", 2027, 2, 2], ["Feb 29", 2028, 1, 29], ["Fri Oct 16", 2026, 9, 16]];

describe.each(DAYS)("opened on %s", (_, y, m, day) => {
  beforeEach(() => { vi.useFakeTimers(); vi.setSystemTime(new Date(y, m, day, 12)); });

  test("everyone loads, means the same after loading again, and has no real names", () => {
    const was = migrate(sample()); setData(was);
    [...PERSONAS, ...STAGES].forEach(p => {
      const d: any = p.make(), said = JSON.stringify(d); expect(getData()).toBe(was);   // making one never touches what's open
      expect(said).not.toMatch(REAL); expect(said).not.toContain("undefined"); expect(d.settings.sample).toBe(false);
      expect(JSON.parse(JSON.stringify(migrate(JSON.parse(said))))).toEqual(JSON.parse(said));
      const ids = [d.gigs, d.clients, d.venues, d.bands, d.musicians, d.links, d.expenses, d.gear, d.campaigns].flatMap((l: any[]) => l.map(x => x.id)); expect(new Set(ids).size).toBe(ids.length);
      const has = (l: any[], id: string) => !id || l.some(x => x.id === id);
      d.gigs.forEach((g: any) => expect([g.id, has(d.clients, g.clientId), has(d.venues, g.venueId), g.act === "solo" || has(d.bands, g.act), has(d.links, g.linkId)]).toEqual([g.id, true, true, true, true]));
      // Example numbers and addresses only.
      (said.match(/\d{3}-\d{3}-\d{4}/g) || []).forEach(x => expect(x).toMatch(/^530-555-0/)); (said.match(/[\w.]+@[\w.]+\.\w+/g) || []).forEach(x => expect(x).toMatch(/@example\.com$/));
    });
    expect(PERSONAS.map(p => p.id)).toEqual(["A", "B", "C", "D"]);
  });
  test("A: the setup is due at first; then a name and no gigs; then three gigs, one tonight", () => {
    const a = make("A"); expect([a.setup, a.gigs.length]).toEqual([{}, 0]);
    const a2 = make("A2"); expect([!!a2.setup.done, a2.settings.name, a2.settings.plays, a2.gigs.length]).toEqual([true, "Wren", "solo", 0]);
    const a3 = make("A3"), g = on(a3, 0)[0]; expect([a3.gigs.length, on(a3, 0).length, g.start, g.status]).toEqual([3, 1, "18:30", "booked"]); expect(a3.venues.find((v: any) => v.id === g.venueId).address).toMatch(/^\d+ .+, Pine Harbor$/);
  });
  test("B: last night unpaid, tonight complete, the rest of this month and next, no invoices or splits", () => {
    const d = make("B"), last = on(d, -1), now = on(d, 0), t = today(); expect([d.settings.level, d.settings.plays, d.gigs.length, d.clients.length]).toEqual(["simple", "hired", 14, 3]);
    expect(last.length).toBe(1); expect([last[0].pay, last[0].status, owed(last[0])]).toEqual([180, "booked", 180]);
    expect(now.length).toBe(1); expect(now[0]).toMatchObject({ start: "21:00", call: "20:00", pay: 150 }); expect(d.venues.find((v: any) => v.id === now[0].venueId)).toMatchObject({ name: "The Leaky Otter", address: "52 Wharf St, Pine Harbor" });
    expect(d.gigs.filter((g: any) => owed(g)).length).toBe(1); expect(d.gigs.filter((g: any) => g.status === "paid").length).toBe(4); expect(d.gigs.some((g: any) => g.invoice || g.payouts.length)).toBe(false); expect(d.expenses).toEqual([]);
    const ahead = d.gigs.filter((g: any) => g.date > t), month = ahead.filter((g: any) => g.date.slice(0, 7) === t.slice(0, 7)); expect(ahead.length).toBe(8);
    if (day <= 23) expect(month.length).toBeGreaterThanOrEqual(4); if (day === 22) expect(ahead.length - month.length).toBeGreaterThanOrEqual(3);
  });
  test("C: exactly 40 gigs with nothing filled in, and six events still waiting on gig or not", () => {
    const d = make("C"), fresh = d.gigs.filter((g: any) => g.needsInfo), t = today(); expect([d.gigs.length, fresh.length, d.clients.length]).toEqual([40, 40, 0]);
    expect(fresh.every((g: any) => g.calKey && g.calSrc === MC_SRC && g.title && g.start && g.end && !g.pay && !g.clientId && g.status === "booked")).toBe(true);
    expect([fresh.filter((g: any) => g.date < t).length, fresh.filter((g: any) => g.date >= t).length]).toEqual([27, 13]); expect(fresh.every((g: any) => g.date > addD(t, -160))).toBe(true);
    const n = (k: string) => fresh.filter((g: any) => g.title === k).length; expect([n("Soggy Paddle"), n("Crooked Barrel patio set"), n("Sunday service")]).toEqual([20, 7, 8]);
    expect(fresh.every((g: any) => needsOf(g).includes("client") && needsOf(g).includes("who"))).toBe(true);
    const evs = mcParsed(t), open = evs.filter(e => !d.cal.seen[e.key] && e.start); expect([evs.length, open.length, mcEvents(t).filter(e => e.gig === "maybe").length]).toEqual([60, 6, 6]);
    // Later on the calendar hasn't moved: every gig still finds its event.
    vi.setSystemTime(new Date(y, m, day + 9, 12)); const keys = new Set(mcParsed(d.cal.made).map(e => e.key)); expect(fresh.every((g: any) => keys.has(g.calKey))).toBe(true); expect(mcText(d.cal.made)).toContain("mc-paddle");
  });
  test("C is what the app's own addCalGig makes of the same events", () => {
    const c = make("C"), src = readFileSync("src/screens/more/import.js", "utf8"), at = src.indexOf("function addCalGig("), body = src.slice(at, src.indexOf("\nfunction ", at + 10)), L: any = Logic;
    const d: any = PERSONAS[0].make(); d.settings.name = "Juniper"; mcLink(d); setData(d);
    const names = ["leaveSample", "band", "splitLocation", "matchIn", "newVenue", "uid", "guessGig", "findTemplate", "applyTemplate", "setPaid", "addD", "today"];
    const add = new Function("D", ...names, body + "; return addCalGig;")(d, () => null, L.band, L.splitLocation, L.matchIn, newVenue, L.uid, guessGig, L.findTemplate, () => { throw new Error("no templates here"); }, () => {}, addD, today);
    const kind = (e: any) => L.normTitle(e.title) + "|" + e.location.split("\n")[0].toLowerCase();
    mcParsed(today()).filter(e => e.start).map(e => ({ ...e, pay: 0, ai: d.cal.ai[kind(e)] })).filter(e => e.ai.gig === "yes").forEach(e => add(e, "solo"));
    const plain = (x: any) => JSON.parse(JSON.stringify(migrate(x).gigs.map((g: any) => ({ ...g, id: "", venueId: (x.venues.find((v: any) => v.id === g.venueId) || {}).name || "" }))));
    expect(plain(c)).toEqual(plain(d)); expect(c.venues.map((v: any) => [v.name, v.address])).toEqual(d.venues.map((v: any) => [v.name, v.address]));
  });
  test("D: two bands, invoices in every state, last night and tonight, who owes what, who has gone quiet", () => {
    const d = make("D"), t = today(), last = on(d, -1), now = on(d, 0); expect([d.settings.level, d.settings.plays, d.bands.length]).toEqual(["advanced", "leader", 2]); expect(d.clients.length).toBeGreaterThanOrEqual(10);
    expect(d.clients.every((c: any) => c.contacts[0].phone && c.contacts[0].email)).toBe(true); expect(d.bands.every((b: any) => b.rules.length)).toBe(true);
    expect(d.gigs.filter((g: any) => g.date >= t).length).toBe(15); const past = d.gigs.filter((g: any) => g.date < t && g.date >= addD(t, -366)).length; expect(past).toBeGreaterThanOrEqual(52); expect(past).toBeLessThanOrEqual(68);
    expect(last.length).toBe(1); Logic.syncSplits(); expect([last[0].status, owed(last[0]), last[0].payouts.map((p: any) => p.amount), takeHome(last[0])]).toEqual(["booked", 600, [150, 150], 300]);
    expect(now.length).toBe(1); expect(takeHome(now[0])).toBe(1137.5);
    const owing = d.gigs.filter((g: any) => owed(g) > 0).sort((a: any, b: any) => a.date.localeCompare(b.date)), nm = (g: any) => d.clients.find((c: any) => c.id === g.clientId).name;
    expect(owing.map((g: any) => [nm(g), owed(g), isLate(g)])).toEqual([["The Grumbling Badger", 450, true], ["Dockside Supper Club", 500, true], ["Ellery Family", 900, false], ["Quiet Pines Lodge", 350, false], ["Rusty Kayak Brewing", 600, false]]);
    expect(owing.filter(isLate).sort((a: any, b: any) => dueDate(a).localeCompare(dueDate(b)))[0]).toBe(owing[0]);   // the oldest by date and by due date
    const due = d.clients.filter((c: any) => campDue(c.id)).map((c: any) => c.id); expect(due.sort()).toEqual(["c_books", "c_cannery", "c_turnip"]); expect(stats("c_cannery")).toMatchObject({ last: addD(t, -152), next: undefined, owe: 0 });
    for (let n = 1; n < 8; n++) if (new Date(addD(t, n) + "T12:00").getDay() === 6) expect(on(d, n)).toEqual([]);   // free this Saturday
    expect(d.links.length).toBe(3); expect(d.expenses.length).toBeGreaterThan(4); expect(d.gear.length).toBeGreaterThan(4); expect(d.settings.car.mpg).toBe(24); expect(d.gigs.some((g: any) => +g.tips > 0)).toBe(true);
    // Every place has its drive filled in: nothing is ever looked up on a map.
    expect(d.gigs.every((g: any) => tripOf(g).miles)).toBe(true);
  });
  test("D: this month beats last month, however you count", () => {
    const d = make("D"); Logic.syncSplits(); const t = today(), mon = t.slice(0, 7), was = addD(mon + "-01", -1).slice(0, 7);
    const pays = (m: string) => sum(d.gigs.flatMap((g: any) => g.payments).filter((p: any) => p.date.slice(0, 7) === m).map((p: any) => +p.amount));
    const by = (m: string, f: (g: any) => number, till = t) => sum(d.gigs.filter((g: any) => g.date.slice(0, 7) === m && g.date <= till && counts(g)).map(f));
    const ways: Record<string, [number, number]> = {
      "came in": [pays(mon), pays(was)], "take-home, played": [by(mon, takeHome), by(was, takeHome)], "gig pay, played": [by(mon, g => +g.pay), by(was, g => +g.pay)],
      "take-home, the whole month": [by(mon, takeHome, "9"), by(was, takeHome)], "left over": [pays(mon) - costSum(costRows(mon + "-01", mon + "-31")), pays(was) - costSum(costRows(was + "-01", was + "-31"))] };
    Object.entries(ways).forEach(([k, [a, b]]) => expect({ k, a, b, ok: a > b * 1.25 && b > 0 }).toEqual({ k, a, b, ok: true }));
    // The numbers written down in people.ts.
    if (day === 22) expect([ways["came in"], ways["take-home, played"], ways["gig pay, played"]]).toEqual([[4150, 650], [3032.5, 460], [7650, 650]]);
  });
});
