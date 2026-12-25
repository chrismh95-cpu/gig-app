// The history of copies, and calendars fetched by the server. Made-up data only.
import { afterEach, beforeEach, describe, expect, test, vi } from "vitest";
import { server } from "./server";
const HOUR = 36e5, MIN = 6e4, gigs = (n: number, tag = "g") => ({ gigs: Array.from({ length: n }, (_, i) => ({ id: tag + i })) }), wait = (ms: number) => vi.setSystemTime(Date.now() + ms);
beforeEach(() => { vi.useFakeTimers({ toFake: ["Date"] }); vi.setSystemTime(Date.UTC(2026, 11, 23)); }); afterEach(() => { vi.useRealTimers(); vi.unstubAllGlobals(); });
async function start() {
  const s = await server(), t = await s.join();
  const save = async (data: any, o: any = {}, token = t) => s.call("/api/data", { data, base: (await s.call("/api/me", undefined, { token })).version, ...o }, { token, method: "PUT" });
  return { ...s, t, save, list: async (token = t) => (await s.call("/api/history", undefined, { token })).copies, get: (id: string, token = t) => s.call("/api/history/" + id, undefined, { token }) };
}
describe("a history of copies", () => {
  test("nothing for the first saves; about once a day after that, with the copy from before", async () => {
    const s = await start(); await s.save(gigs(1)); expect(await s.list()).toEqual([]); wait(MIN); await s.save(gigs(2)); expect(await s.list()).toEqual([]);
    wait(21 * HOUR); expect((await s.save(gigs(3))).version).toBe(3); const l = await s.list(); expect(l).toEqual([{ id: expect.stringMatching(/^[a-f0-9]{24}$/), at: Date.now(), version: 2, gigs: 2 }]);
    expect(await s.get(l[0].id)).toEqual({ status: 200, ...l[0], data: gigs(2) }); expect((await s.call("/api/data", undefined, { token: s.t })).data).toEqual(gigs(3));
    wait(MIN); await s.save(gigs(4)); expect((await s.list()).length).toBe(1); wait(21 * HOUR); await s.save(gigs(5)); expect((await s.list()).map((c: any) => c.version)).toEqual([4, 2]);
  });
  test("someone who saves every hour still gets one", async () => { const s = await start(); for (let i = 0; i < 48; i++) { await s.save(gigs(3)); wait(HOUR); } expect((await s.list()).length).toBe(2); });
  test("a lot fewer gigs: kept right away. A few fewer, or a short list: not", async () => {
    const s = await start(); await s.save(gigs(10)); await s.save(gigs(8)); expect(await s.list()).toEqual([]); await s.save(gigs(10)); await s.save(gigs(2)); expect(await s.list()).toMatchObject([{ gigs: 10, version: 3 }]);
    await s.save(gigs(0)); expect((await s.list()).length).toBe(1);
  });
  test("a save that's turned down keeps nothing, also when two phones save at the same moment", async () => {
    const s = await start(); await s.save(gigs(10)); wait(30 * HOUR); expect((await s.save(gigs(2), { base: 0 })).status).toBe(409); expect(await s.list()).toEqual([]);
    const r = await Promise.all([1, 2, 3].map(n => s.call("/api/data", { data: gigs(n), base: 1 }, { token: s.t, method: "PUT" }))); expect(r.map(x => x.status).sort()).toEqual([200, 409, 409]); expect((await s.list()).length).toBe(1);
  });
  test("saving over a newer copy on purpose keeps that one", async () => { const s = await start(); await s.save(gigs(10)); await s.save(gigs(1), { base: 0, force: true }); expect(await s.list()).toMatchObject([{ gigs: 10 }]); });
  test("a saved copy that can't be read counts as 0 gigs and doesn't stop the save", async () => { const s = await start(); await s.save(gigs(10)); s.db.exec("UPDATE users SET data = 'oops'"); wait(21 * HOUR); expect((await s.save(gigs(1))).status).toBe(200); expect(await s.list()).toMatchObject([{ gigs: 0 }]); });
  test("only your own: nobody else can list or open them", async () => {
    const s = await start(), b = await s.join("b@example.com"); await s.save(gigs(10)); await s.save(gigs(0)); const id = (await s.list())[0].id;
    expect(await s.list(b)).toEqual([]); expect((await s.get(id, b)).status).toBe(404); expect((await s.get("ab".repeat(12))).status).toBe(404); expect((await s.get("x")).status).toBe(404); expect((await s.call("/api/history")).status).toBe(401); expect((await s.call("/api/history/" + id)).status).toBe(401);
  });
  test("20 are kept: the next one pushes out the oldest, and nobody else's", async () => {
    const s = await start(), b = await s.join("b@example.com"); await s.save(gigs(9, "b"), {}, b); await s.save(gigs(1), {}, b);
    await s.save(gigs(1)); for (let i = 0; i < 20; i++) { wait(21 * HOUR); await s.save(gigs(1)); } expect((await s.list()).map((c: any) => c.version)).toEqual(Array.from({ length: 20 }, (_, i) => 20 - i));
    wait(21 * HOUR); await s.save(gigs(1)); expect((await s.list()).map((c: any) => c.version)).toEqual(Array.from({ length: 20 }, (_, i) => 21 - i)); expect((await s.list(b)).length).toBe(1);
  });
  test("deleting the account deletes them", async () => {
    const s = await start(), b = await s.join("b@example.com"); for (const t of [s.t, b]) { await s.save(gigs(9), {}, t); await s.save(gigs(1), {}, t); } expect(s.rows("data_history").length).toBe(2);
    expect((await s.call("/api/account/delete", { current: "password-1" }, { token: s.t })).status).toBe(200); expect(s.rows("data_history").length).toBe(1); expect((await s.list(b)).length).toBe(1);
  });
});
test("calendars: one that's too big is refused, the others still come through whole", async () => {
  const s = await start(), ics = (n: number) => "BEGIN:VCALENDAR".padEnd(n, "x"), sizes: any = { "/a.ics": 8e6, "/b.ics": 8e6 + 1 };
  await s.call("/api/calendars", { urls: ["https://cal.test/a.ics", "https://cal.test/b.ics", "https://cal.test/c.ics"] }, { token: s.t, method: "PUT" });
  vi.stubGlobal("fetch", async (u: string) => { const n = sizes[new URL(u).pathname]; return n ? new Response(ics(n)) : new Response("no", { status: 404 }); });
  const c = (await s.call("/api/calendar-events", undefined, { token: s.t })).calendars; expect([c[0].ok, c[0].text.length]).toEqual([true, 8e6]); expect(c.slice(1)).toEqual([{ ok: false, error: "This calendar is too big to read (over 8 MB)" }, { ok: false, error: "Couldn't read this calendar (404)" }]);
});
