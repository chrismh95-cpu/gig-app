// Matching calendar events to the clients, venues and bands you already have, and Coach's rules.
import { beforeEach, describe, expect, test } from "vitest";
import { guessGig, matchIn, nextUp, rateFloor, seasoned, setData, songsNeeded, stepDone, AUTO } from "../src/logic";
import { CMODS, CQ, CSTEPS, CTOPICS, CTRACKS } from "../src/data/coach";
import { gigOf, setup } from "./fixture";

const L = (...n: string[]) => n.map(name => ({ id: name, name })), hit = (t: string, ...n: string[]) => (matchIn(t, L(...n)) || { name: null }).name;
describe("matching names", () => {
  test("same name whatever the capitals, accents, The or $", () => { expect(hit("bluebird cafe $300", "Bluebird Café")).toBe("Bluebird Café"); expect(hit("Driftwood Bar", "The Driftwood Bar")).toBe("The Driftwood Bar"); });
  test("inside a longer title; the longest name wins", () => { expect(hit("LF @ Corner Tap 8pm", "Corner Tap", "Harbor")).toBe("Corner Tap"); expect(hit("Corner Tap Patio Friday", "Corner Tap", "Corner Tap Patio")).toBe("Corner Tap Patio"); });
  test("the short version of one name, or one letter off", () => { expect(hit("Harbor Lights", "Harbor Lights Agency")).toBe("Harbor Lights Agency"); expect(hit("Cornr Tap", "Corner Tap")).toBe("Corner Tap"); });
  test("never guesses between two, on part of a word, or on a vague word", () => { expect(hit("Harbor", "Harbor Lights", "Harbor House")).toBe(null); expect(hit("Tapestry class", "Tap")).toBe(null); expect(hit("Church picnic", "Church")).toBe(null); expect(hit("Dentist", "Corner Tap")).toBe(null); expect(hit("", "Corner Tap")).toBe(null); });
});
describe("guessing a gig's client, venue and band", () => {
  beforeEach(() => { setup({ clients: [{ id: "c1", name: "Corner Tap", contacts: [], venueIds: ["v1"] }, { id: "c2", name: "Harbor Lights Agency", contacts: [], venueIds: ["v2"] }], venues: [{ id: "v1", name: "Corner Tap", rooms: [] }, { id: "v2", name: "Lakeside Inn", rooms: [] }] } as any); });
  test("a venue brings the client who books there", () => expect(guessGig({ title: "Friday dinner set", location: "Lakeside Inn, Lake Tahoe Blvd" })).toEqual({ clientId: "c2", venueId: "v2", act: "" }));
  test("a client brings their one place, and the band's initials say who played", () => expect(guessGig({ title: "LF Corner Tap" })).toEqual({ clientId: "c1", venueId: "v1", act: "b1" }));
  test("a place that isn't yours is never swapped for one that is", () => expect(guessGig({ title: "Harbor Lights party", location: "Edgewood" })).toEqual({ clientId: "c2", venueId: "", act: "" }));
  test("two clients at one venue: the client stays blank", () => { const d = setup({ gigs: [gigOf({ venueId: "v2", clientId: "c1" }), gigOf({ venueId: "v2", clientId: "c2" })] }); d.venues[1].name = "Lakeside Inn"; setData(d); expect(guessGig({ title: "Set", location: "Lakeside Inn" }).clientId).toBe(""); });
});
describe("Coach", () => {
  const coach = (quiz: any, x: any = {}) => setup({ coach: { quiz, done: {}, ...x } } as any);
  test("every module has one home on the path, a real topic, and ids that never repeat", () => {
    const placed = [...CSTEPS, ...CTRACKS].flatMap(s => s.mods); expect(placed.slice().sort()).toEqual(CMODS.map(m => m.id).sort());
    const ids = CMODS.flatMap(m => m.items.map((i: any) => i.id)); expect(new Set(ids).size).toBe(ids.length);
    CMODS.forEach(m => { expect(CTOPICS.some(t => t.id === m.cat)).toBe(true); if (m.sys) expect([...CQ.have.map(h => h[0]), "sound"]).toContain(m.sys); m.items.forEach((i: any) => { if (i.auto) expect(AUTO[i.auto]).toBeTypeOf("function"); }); });
  });
  test("a beginner gets the path in order", () => { coach({ gigs: "none", sound: "no", have: [], goal: "first" }); expect(seasoned()).toBe(false); expect(nextUp(3).map(x => x.m.id)).toEqual(["pa1", "set", "bag"]); expect(nextUp(1)[0].why).toMatch(/^Step 1/); });
  test("someone who has played has the first steps crossed off and gets what they asked for, one of a kind", () => {
    coach({ gigs: "lots", sound: "yes", have: [], goal: "more", how: [], kinds: [] }); expect(CSTEPS.every(stepDone)).toBe(true);
    const n = nextUp(3); expect(["t1", "t2"].some(t => CTRACKS.find(x => x.id === t)!.mods.includes(n[0].m.id))).toBe(true); expect(new Set(n.map(x => [...CSTEPS, ...CTRACKS].find(s => s.mods.includes(x.m.id))!.id)).size).toBe(3);
  });
  test("what you have a system for isn't suggested first; sample gigs never count as yours", () => {
    coach({ gigs: "lots", sound: "yes", have: ["followup"], goal: "more", how: [], kinds: [] }); expect(nextUp(3).map(x => x.m.id)).not.toContain("follow");
    const d = coach({ gigs: "none" }); d.gigs = [gigOf()]; expect(seasoned()).toBe(true); d.settings.sample = true; expect(seasoned()).toBe(false); expect(AUTO.booked()).toBe(false);
  });
  test("the calculators", () => { expect(songsNeeded(90, 3.5)).toBe(27); expect(songsNeeded(0, 3)).toBe(0); expect(rateFloor(3, 20, 40, 60, 30)).toEqual({ hours: 3 + 130 / 60, floor: 210 }); });
});
