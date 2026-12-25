import { describe, expect, test } from "vitest";
import { gigOf, setup } from "./fixture";
import { findTemplate, joinLink, linkInit, linkPush, linkVal, linked, makeLink, normTitle, subKey, subName } from "../src/logic";

const three = () => [gigOf({ id: "a", title: "Sat Night", pay: 300, start: "20:00", date: "2026-11-07" }), gigOf({ id: "b", title: "Sat Night", pay: 300, start: "20:00", date: "2026-07-04" }), gigOf({ id: "c", title: "Sat Night", pay: 350, start: "21:00", date: "2026-12-05" })];

describe("linking", () => {
  test("linking never changes the gigs and never creates locks; the link remembers the most common details", () => {
    const d = setup({ gigs: three() }); const before = JSON.stringify(d.gigs.map(({ linkId, ...g }) => g));
    const l = makeLink(d.gigs, "Sat night");
    expect(JSON.stringify(d.gigs.map(({ linkId, ...g }) => g))).toBe(before);
    expect(d.gigs.every(g => g.linkId === l.id && !g.locks)).toBe(true);
    expect(l.d.pay).toBe(300); expect(l.d.start).toBe("20:00"); expect(l.name).toBe("Sat night"); expect(linked(l.id).length).toBe(3);
  });
  test("a change pushed to all linked gigs skips what a gig locked", () => {
    const d = setup({ gigs: three() }); const l = makeLink(d.gigs, "");
    d.gigs[2].locks = { pay: true }; l.d.pay = 400; l.d.start = "19:30";
    linkPush(l, ["pay", "start"]);
    expect(d.gigs.map(g => g.pay)).toEqual([400, 400, 350]); expect(d.gigs.map(g => g.start)).toEqual(["19:30", "19:30", "19:30"]);
  });
  test("busy-season rule: its months get the rule's value, the rest the default", () => {
    const d = setup({ gigs: three() }); const l = makeLink(d.gigs, "");
    l.rules.push({ id: "r1", name: "Summer", months: [6, 7, 8], set: { pay: 450 } });
    expect(linkVal(l, d.gigs[1], "pay")).toBe(450); expect(linkVal(l, d.gigs[0], "pay")).toBe(300); expect(linkVal(l, d.gigs[1], "start")).toBe("20:00");
    expect(subKey(d.gigs[1])).toBe("r1"); expect(subName(d.gigs[1])).toBe("Summer"); expect(subKey(d.gigs[0])).toBe("default"); expect(subName(d.gigs[0])).toBe("Default");
    linkPush(l, ["pay"]);
    expect(d.gigs.map(g => g.pay)).toEqual([300, 450, 300]);
  });
  test("raising the pay on a paid gig reopens it", () => {
    const d = setup({ gigs: [gigOf({ id: "p", pay: 300, status: "paid", payments: [{ amount: 300, date: "2026-12-02" }] }), gigOf({ id: "q", pay: 300, status: "paid", payments: [{ amount: 300, date: "2026-12-02" }], invoice: { sentAt: "2026-12-01" } })] });
    const l = makeLink(d.gigs, ""); l.d.pay = 350; linkPush(l, ["pay"]);
    expect(d.gigs.map(g => g.status)).toEqual(["booked", "invoiced"]);
  });
  test("a gig that joins a link takes on its details", () => {
    const d = setup({ gigs: [...three(), gigOf({ id: "new", title: "x", pay: 1, start: "10:00", date: "2027-01-09", locks: { pay: true } })] });   // one still to come (a played gig keeps its pay: tests/local.test.ts)
    const l = makeLink(d.gigs.slice(0, 3), "Sat"); joinLink(d.gigs[3], l);
    expect(d.gigs[3]).toMatchObject({ linkId: l.id, title: "Sat", pay: 300, start: "20:00" }); expect(d.gigs[3].locks).toBeUndefined();
  });
  test("names match ignoring capitals, punctuation and a price in the title", () => {
    expect(normTitle("The Corner-Tap $250!")).toBe("the corner tap"); expect(normTitle("corner tap")).toBe("corner tap");
  });
  test("old templates become links once, and matching gigs get linked", () => {
    const d = setup({ gigs: [gigOf({ id: "a", title: "Hotel lounge $200", clientId: "c2" }), gigOf({ id: "b", title: "Hotel Lounge", clientId: "c1" }), gigOf({ id: "c", title: "x", tplId: "t1" })],
      templates: [{ id: "t1", title: "Hotel Lounge", match: "Hotel Lounge", clientId: "c2", act: "solo", start: "18:00", pay: 200, terms: 30 }] });
    linkInit(); linkInit();
    expect(d.links.length).toBe(1); expect(d.links[0].d).toMatchObject({ clientId: "c2", pay: 200, terms: 30 });
    expect(d.gigs.map(g => !!g.linkId)).toEqual([true, false, true]); expect(d.templates).toEqual([]); expect(d.templatesOld.length).toBe(1);
    expect(findTemplate(gigOf({ title: "hotel lounge" }))).toMatchObject({ isLink: true, id: d.links[0].id, pay: 200 });
    expect(findTemplate(gigOf({ title: "something else" }))).toBe(null);
  });
});
