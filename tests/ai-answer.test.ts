// A long AI job: the phone gets blanks while it waits, then the answer; and the answer is kept, so a phone that lost the line
// can ask for it again instead of paying twice.
import { describe, expect, test } from "vitest";
import { server } from "./server";
const items = [{ id: "0", title: "Corner Tap", n: 1 }], text = (x: any) => ({ stop_reason: "end_turn", content: [{ type: "text", text: typeof x === "string" ? x : JSON.stringify(x) }] });
const good = { items: [{ id: "0", gig: "gig", why: "", group: "" }], groups: [] }, wait = (ms: number) => new Promise(r => setTimeout(r, ms));
async function run(answer: () => any, vars: Record<string, string> = {}) {
  const s = await server({ ANTHROPIC_API_KEY: "test", AI_CALLS_PER_MONTH: "3", ...vars }), t = await s.join(), sdk = (await import("./fake-ai")) as any; sdk.ai.asked.length = 0; sdk.ai.answer = answer;
  return { s, t, asked: sdk.ai.asked, sort: (rid?: string, token = t) => s.call("/api/ai/sort", { items, rid }, { token }), get: (rid: string, token = t) => s.call("/api/ai/answer/" + rid, undefined, { token }) };
}
describe("a long AI job", () => {
  test("a quick one answers the usual way, and its answer can be asked for again", async () => {
    const x = await run(() => text(good)), r = await x.sort("abcdefgh12");
    expect(r).toMatchObject({ status: 200, left: 2, items: [{ gig: "yes" }] });
    expect(await x.get("abcdefgh12")).toMatchObject({ status: 200, left: 2, items: [{ gig: "yes" }] }); expect(x.asked.length).toBe(1);
  });
  test("a slow one still arrives whole, after the blanks", async () => {
    const x = await run(async () => { await wait(120); return text(good); }, { AI_SOON_MS: "20" });
    const raw = await x.s.raw("/api/ai/sort", { items, rid: "slow-one-1" }, { token: x.t }), body = await raw.text();
    expect(raw.status).toBe(200); expect(body.startsWith(" ")).toBe(true); expect(JSON.parse(body)).toMatchObject({ left: 2, items: [{ gig: "yes" }] });
    expect(await x.get("slow-one-1")).toMatchObject({ status: 200, left: 2 });
  });
  test("a slow one that fails says so in the answer, counts as it should, and the kept answer says the same", async () => {
    const x = await run(async () => { await wait(80); return text("not json"); }, { AI_SOON_MS: "20" }), r = await x.sort("slow-fail-1");
    expect(r.status).toBe(200); expect(r.failed).toBe(502); expect(r.error).toMatch(/counts toward/);
    expect(await x.get("slow-fail-1")).toMatchObject({ failed: 502 }); expect((await x.s.call("/api/me", undefined, { token: x.t })).aiLeft).toBe(2);
  });
  test("while it's still running the answer isn't there yet; an id nobody used, and someone else's, are not found", async () => {
    const x = await run(async () => { await wait(150); return text(good); }, { AI_SOON_MS: "20" }), going = x.sort("still-going");
    await wait(60); expect((await x.get("still-going")).status).toBe(202);
    await going; expect((await x.get("still-going")).status).toBe(200); expect((await x.get("never-used-1")).status).toBe(404);
    const other = await x.s.join("b@example.com"); expect((await x.get("still-going", other)).status).toBe(404);
  });
  test("no id sent: nothing is kept; deleting the account takes the kept answer with it", async () => {
    const x = await run(() => text(good)); await x.sort(); expect(x.s.rows("ai_answers").length).toBe(0);
    await x.sort("keep-me-123"); expect(x.s.rows("ai_answers").length).toBe(1);
    await x.s.call("/api/account/delete", { current: "password-1" }, { token: x.t }); expect(x.s.rows("ai_answers").length).toBe(0);
  });
});
