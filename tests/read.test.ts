// Typed client lines sorted by the free rules, and the calendar as a second opinion.
import { beforeEach, describe, expect, test } from "vitest";
import { D, fileClient, placeFix, plain, readClient } from "../src/logic";
import { gigOf, setup } from "./fixture";
const kinds = (t: string, keep?: any) => Object.fromEntries(readClient(t, keep).p.map(x => [x.t, x.k])), cap = (s: string) => s;
const mk = (n: string) => { let v = D.venues.find((x: any) => plain(x.name) === plain(n)); if (!v) { v = { id: "v" + (D.venues.length + 1), name: n, address: "" } as any; D.venues.push(v as any); } return v; };
const file = (t: string, c: any = { name: "", contacts: [], notes: "", raw: t }, keep?: any) => fileClient(c, readClient(t, keep).p, cap, mk);
beforeEach(() => { setup({ clients: [], venues: [], gigs: [] } as any); });
describe("reading a line", () => {
  test("his example: who pays, who to call, how", () => {
    expect(kinds("Bob Jones, 555 5555, Basecamp Pizza, bobjones@email.com")).toEqual({ "Bob Jones": "person", "555 5555": "phone", "Basecamp Pizza": "both", "bobjones@email.com": "email" });
    expect(readClient("Bob Jones, 555 5555, Basecamp Pizza, bobjones@email.com").unsure).toBe(false);
    const c = file("Bob Jones, 555 5555, Basecamp Pizza, bobjones@email.com"); expect(c.name).toBe("Basecamp Pizza"); expect(c.contacts).toHaveLength(1);
    expect(c.contacts[0]).toMatchObject({ name: "Bob Jones", phone: "555 5555", email: "bobjones@email.com", phones: ["555 5555"] }); expect(c.venueIds.map((i: string) => D.venues.find((v: any) => v.id === i)!.name)).toEqual(["Basecamp Pizza"]);
  });
  test("just a name is just a client, and never a question", () => { expect(readClient("corner tap")).toEqual({ p: [{ t: "corner tap", k: "client" }], unsure: false }); const c = file("Corner Tap"); expect([c.name, c.contacts, c.venueIds]).toEqual(["Corner Tap", [], []]); });
  test("an agency pays; the places are venues", () => expect(kinds("Harbor Lights Agency, Dana Cole, Lakeside Inn")).toEqual({ "Harbor Lights Agency": "client", "Dana Cole": "person", "Lakeside Inn": "venue" }));
  test("a street address stays whole, a note stays a note, phone and email come out of the middle", () => {
    expect(kinds("The Driftwood Bar, 12 Main St, Truckee, CA 96161, pays $300 cash")).toEqual({ "The Driftwood Bar": "client", "12 Main St, Truckee, CA 96161": "address", "pays $300 cash": "note" });
    expect(kinds("Sam Reed 530-555-0100 sam@x.com")).toEqual({ "sam@x.com": "email", "530-555-0100": "phone", "Sam Reed": "client" });
  });
  test("two people: each keeps their own number", () => { const c = file("Corner Tap, Ann Lee, 555-0101, Bo Diaz, 555-0102"); expect(c.contacts.map((k: any) => [k.name, k.phone])).toEqual([["Ann Lee", "555-0101"], ["Bo Diaz", "555-0102"]]); });
  test("a number with nobody's name goes under the client", () => { expect(file("Corner Tap, 555-0101").contacts.map((k: any) => [k.name, k.phone])).toEqual([["Corner Tap", "555-0101"]]); });
  test("one-word names next to another name are a question", () => { expect(readClient("Bob Jones, Jimmys").unsure).toBe(true); expect(readClient("Bob Jones, Jimmys", [{ t: "Bob Jones", k: "person", own: true }, { t: "Jimmys", k: "both", own: true }])).toMatchObject({ unsure: false, p: [{ k: "person" }, { k: "both" }] }); });
  test("nothing, or nobody in it", () => { expect(readClient("  , ,").p).toEqual([]); expect(file("555-0101")).toBe(null); });
});
test("changing the line swaps what it added and leaves what you added yourself", () => {
  const c = file("Corner Tap, Ann Lee, pays $300 cash"); c.contacts.push({ id: "mine", name: "Zed", phones: ["1"] }); c.notes += "\nLoud room"; const id = c.id;
  file("Corner Tap, Bo Diaz, pays $400 cash", c); expect(c.contacts.map((k: any) => k.name)).toEqual(["Zed", "Bo Diaz"]); expect(c.notes).toBe("pays $400 cash\nLoud room"); expect(c.id).toBe(id);
  file("Corner Tap, Bo Diaz, pays $400 cash", c); expect(c.contacts).toHaveLength(2); expect(c.notes).toBe("pays $400 cash\nLoud room");
});
describe("the calendar as a second opinion", () => {
  const ev = (title: string, n: number, location = "") => Array.from({ length: n }, () => ({ title, location })), add = (t: string) => { const c = file(t); (c as any).id = "c" + D.clients.length; D.clients.push(c as any); return c; };
  test("Jimmy filed as a contact, then a row of gigs called Jimmy: a venue, and the number isn't lost", () => {
    const c = add("Basecamp Agency, Jimmy, 555-0101"); expect(c.contacts[0].name).toBe("Jimmy"); expect(placeFix(ev("Jimmy", 2), mk)).toEqual([]);
    expect(placeFix(ev("Jimmy", 6), mk)).toEqual([{ name: "Jimmy", client: "Basecamp Agency" }]); expect(c.contacts.map((k: any) => [k.name, k.phone])).toEqual([["Basecamp Agency", "555-0101"]]); expect(c.venueIds).toHaveLength(1); expect(placeFix(ev("Jimmy", 6), mk)).toEqual([]);
  });
  test("a first and last name stays a person, unless that's where the gigs are; one you typed in by hand is never moved", () => {
    const c = add("Corner Tap, Bob Jones"); expect(placeFix(ev("Bob Jones", 6), mk)).toEqual([]); expect(placeFix(ev("Friday", 3, "Bob Jones, 4 Elm St"), mk)).toHaveLength(1);
    c.contacts = [{ id: "k", name: "Jimmy", phones: [] }]; expect(placeFix(ev("Jimmy", 6), mk)).toEqual([]);
  });
});
test("a client you already had keeps their name, however it was typed", () => {
  const c: any = { name: "McDonald's Pub & Grill", contacts: [], notes: "", raw: "x" }; fileClient(c, readClient("mcdonalds pub and grill, 555 1234").p, cap, mk, true); expect(c.name).toBe("McDonald's Pub & Grill"); expect(c.contacts[0].phone).toBe("555 1234");
});
