// The monthly AI sorts: a failed one is given back only when nothing was charged for it.
import { describe, expect, test } from "vitest";
import { server, slow } from "./server";
const items = [{ id: "0", title: "Corner Tap", n: 1 }], text = (x: any, stop = "end_turn") => ({ stop_reason: stop, content: [{ type: "text", text: typeof x === "string" ? x : JSON.stringify(x) }] });
const good = { items: [{ id: "0", gig: "gig", why: "", group: "" }], groups: [] }, unsure = { items: [{ id: "0", gig: "not_sure", why: "", group: "" }], groups: [] };
async function run(answer: (n: number, ai: any, SDK: any) => any) {
  const s = await server({ ANTHROPIC_API_KEY: "test", AI_CALLS_PER_MONTH: "3" }), t = await s.join(), sdk = (await import("./fake-ai")) as any; let n = 0; sdk.ai.asked.length = 0; sdk.ai.answer = (p: any) => answer(n++, p, sdk.default);
  const sort = () => s.call("/api/ai/sort", { items }, { token: t }), left = async () => (await s.call("/api/me", undefined, { token: t })).aiLeft;
  return { s, t, sort, left, asked: sdk.ai.asked };
}
describe("failed AI sorts", () => {
  test("turned down before any work (busy, down, bad key): given back", async () => {
    for (const status of [401, 429, 500, 529]) { const x = await run((_, __, A) => { throw status === 429 ? new A.RateLimitError() : new A.APIError(status); }); const r = await x.sort(); expect(r.status).toBe(502); expect(r.error).not.toMatch(/counts toward/); expect(await x.left()).toBe(3); }
  });
  test("Claude ran but the answer was cut off, refused or unreadable: it counts, and says so", async () => {
    for (const a of [text(good, "max_tokens"), text("", "refusal"), text("not json")]) { const x = await run(() => a); const r = await x.sort(); expect(r.status).toBe(502); expect(r.error).toMatch(/counts toward/); expect(await x.left()).toBe(2); }
  });
  test("the line dropped, so it may have been charged: it counts", async () => { const x = await run((_, __, A) => { throw new A.APIConnectionError(); }); expect((await x.sort()).status).toBe(502); expect(await x.left()).toBe(2); });
  test("a sort that works counts once, second look or not, and even if the second look fails", async () => {
    let x = await run(() => text(good)); expect(await x.sort()).toMatchObject({ status: 200, left: 2 }); expect(x.asked.length).toBe(1);
    x = await run((n, _, A) => { if (n) throw new A.APIError(500); return text(unsure); }); expect(await x.sort()).toMatchObject({ status: 200, left: 2, items: [{ gig: "maybe" }] }); expect(x.asked.length).toBe(2); expect(await x.left()).toBe(2);
  });
  test("failures that count can't go past the monthly limit, and the next try isn't stuck behind the last", async () => { const x = await run(() => text("not json")); for (let i = 0; i < 3; i++) expect((await x.sort()).status).toBe(502); expect((await x.sort()).status).toBe(429); expect(x.asked.length).toBe(3); });
});
describe("sorts sent together", () => {
  const later = (x: any) => new Promise(r => setTimeout(() => r(x), 150)), tally = (r: any[]) => [200, 409, 429].map(n => r.filter(x => x.status === n).length);
  test("one runs, the rest are told to wait; one after another they stop at the monthly limit", async () => {
    const x = await run(() => later(text(good))); slow(x.s.env); expect(tally(await Promise.all(Array.from({ length: 30 }, x.sort)))).toEqual([1, 29, 0]); expect(x.asked.length).toBe(1); expect(x.s.rows("ai_usage")).toMatchObject([{ calls: 1 }]);
    const r = []; for (let i = 0; i < 5; i++) r.push(await x.sort()); expect(tally(r)).toEqual([2, 0, 3]); expect(r.map(y => y.left)).toEqual([1, 0, undefined, undefined, undefined]); expect(r[4].error).toBe("You've used this month's 3 AI sorts. They reset on the 1st."); expect(x.asked.length).toBe(3); expect(x.s.rows("ai_usage")).toMatchObject([{ calls: 3 }]); expect(x.s.rows("attempts").filter(a => a.key.startsWith("ai:"))).toEqual([]);
  });
  test("a turn that never finished runs out after 3 minutes, and only one of the next ones takes it over", async () => {
    const x = await run(() => later(text(good))), lock = (ago: number) => x.s.db.prepare("INSERT OR REPLACE INTO attempts VALUES (?, 1, ?)").run("ai:" + x.s.rows("users")[0].id, Date.now() - ago); slow(x.s.env);
    lock(170e3); expect((await x.sort()).status).toBe(409); lock(181e3); expect(tally(await Promise.all(Array.from({ length: 10 }, x.sort)))).toEqual([1, 9, 0]); expect(x.asked.length).toBe(1);
  });
  test("a turn that ran out doesn't end the one that came after it", async () => { const x = await run(() => { x.s.db.exec("UPDATE attempts SET since = since + 200000 WHERE key LIKE 'ai:%'"); return text(good); }); expect((await x.sort()).status).toBe(200); expect(x.s.rows("attempts").filter(a => a.key.startsWith("ai:")).length).toBe(1); });
});
