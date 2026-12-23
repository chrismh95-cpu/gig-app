// Marketing: when to check in, whose campaign wins, the best clients, who sent whom.
import { describe, expect, test } from "vitest";
import { campDue, campOf, campPut, forgetClient, leadName, leadSources, premium, sentBy, sentGigs, stats } from "../src/logic";
import { cleanData } from "../src/data/clean";
import { gigOf, setup } from "./fixture";

const days = (n: number) => { const d = new Date(2026, 11, 22, 12); d.setDate(d.getDate() + n); return d.toISOString().slice(0, 10); };
const five = (last = -70, x: any = {}) => [0, 1, 2, 3, 4].map(i => gigOf({ clientId: "c1", date: days(last - i * 20), status: "paid", ...x }));
const mk = (gigs: any[], campaigns: any[] = [], settings: any = {}) => { const d: any = setup({ gigs, campaigns } as any); Object.assign(d.settings, settings); return d; };
const C = (x: any) => ({ id: "k1", name: "Patio", clientIds: ["c1"], kind: "quiet", days: 30, month: 0, off: [], at: days(-10), ...x });

describe("the default campaign", () => {
  test("a steady client, quiet for over 60 days, with nothing booked: same rule and same key as always", () => { mk(five()); expect(campDue("c1")).toMatchObject({ since: days(-70), key: `check:c1:${days(-70)}` }); });
  test("not yet: too recent, too few gigs, or something booked", () => { mk(five(-60)); expect(campDue("c1")).toBe(null); mk(five().slice(1)); expect(campDue("c1")).toBe(null); mk([...five(), gigOf({ clientId: "c1", date: days(9) })]); expect(campDue("c1")).toBe(null); });
  test("its numbers can change, and it can be switched off", () => { mk(five(-40), [], { camp: { days: 30, min: 5 } }); expect(campDue("c1")).toBeTruthy(); mk(five(), [], { camp: { on: false } }); expect(campDue("c1")).toBe(null); });
  test("saying you reached out starts the clock over", () => { const d = mk(five()); d.clients[0].reached = days(-3); expect(campDue("c1")).toBe(null); d.clients[0].reached = days(-61); expect(campDue("c1")!.since).toBe(days(-61)); });
});
describe("a campaign of their own", () => {
  test("beats the default, both ways", () => { mk(five(-40), [C({})]); expect(campOf("c1").id).toBe("k1"); expect(campDue("c1")).toBeTruthy(); mk(five(), [C({ days: 200 })]); expect(campDue("c1")).toBe(null); mk(five(), [C({ kind: "never" })]); expect(campDue("c1")).toBe(null); });
  test("months off: a patio in winter waits, then comes due in spring", () => { mk(five(), [C({ off: [10, 11, 0, 1] })]); expect(campDue("c1")).toBe(null); expect(campDue("c1", stats("c1"), "2027-03-01")).toBeTruthy(); });
  test("on a schedule: booked or not, and dismissing one skips only that turn", () => { mk([...five(-70), gigOf({ clientId: "c1", date: days(9) })], [C({ kind: "every" })]); const a = campDue("c1")!; expect(a.key).toMatch(/e2$/); expect(campDue("c1", stats("c1"), days(25))!.key).toMatch(/e3$/); });
  test("once a year: from the 1st of that month, for two months, until you've reached out", () => {
    const d = mk([], [C({ kind: "year", month: 11 })]); expect(campDue("c1")).toMatchObject({ since: "2026-12-01", key: "check:c1:y2026" }); expect(campDue("c1", undefined, "2027-01-20")!.key).toBe("check:c1:y2026"); expect(campDue("c1", undefined, "2027-02-20")).toBe(null);
    d.clients[0].reached = "2026-12-05"; expect(campDue("c1")).toBe(null); mk([], [C({ kind: "year", month: 2 })]); expect(campDue("c1")).toBe(null); });
  test("a client with no gigs yet counts from the day you made the campaign", () => { mk([], [C({})]); expect(campDue("c1")).toBe(null); mk([], [C({ at: days(-31) })]); expect(campDue("c1")!.since).toBe(days(-31)); });
  test("one campaign each: joining one leaves the other", () => { const d = mk([], [C({}), C({ id: "k2", clientIds: ["c2"] })]); campPut(d.campaigns[1], ["c1", "c2"]); expect(d.campaigns.map((x: any) => x.clientIds)).toEqual([[], ["c1", "c2"]]); });
});
describe("best clients and where they come from", () => {
  test("diamond and gold of the last 12 months, best first, tiers on or off", () => {
    mk([gigOf({ clientId: "c1", pay: 600, status: "paid" }), gigOf({ clientId: "c2", pay: 1200, status: "paid" })], [], { tiersOff: true }); expect(premium().map(x => [x.c.id, x.tier, x.sum])).toEqual([["c2", "diamond", 1200], ["c1", "gold", 600]]);
    mk([gigOf({ clientId: "c1", pay: 300 }), gigOf({ clientId: "c2", pay: 2000, date: "2025-06-01" })]); expect(premium()).toEqual([]); });
  test("a client who sent a client: named, counted, and forgotten when deleted", () => {
    const d = mk([gigOf({ clientId: "c2", pay: 500, status: "paid" }), gigOf({ clientId: "c1" })]); Object.assign(d.clients[1], { lead: "Referral", leadId: "c1" }); d.settings.leads = ["Wedding Fair"];
    expect(leadName(d.clients[1])).toBe("Corner Tap sent them"); expect(sentBy("c1").map(c => c.id)).toEqual(["c2"]); expect(sentGigs("c1").length).toBe(1);
    expect(leadSources()).toEqual({ blank: 1, rows: [{ k: "c:c1", n: 1, sum: 500 }, { k: "Wedding Fair", n: 0, sum: 0 }] });
    d.campaigns = [C({})]; d.clients.shift(); forgetClient("c1"); expect(d.clients[0].leadId).toBe(undefined); expect(leadName(d.clients[0])).toBe("Referral"); expect(d.campaigns[0].clientIds).toEqual([]); });
  test("nothing odd gets in through a backup", () => { const c: any = cleanData({ clients: [{ id: "c", leadId: "x');y('", reached: "2026-01-01<" }], campaigns: [{ id: "k');", clientIds: ["a'b"], days: "3)", at: "x'" }] }); expect(JSON.stringify(c)).not.toMatch(/['<()]/); });
});
