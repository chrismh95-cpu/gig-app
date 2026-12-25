// Reading clients and gigs with the AI (a pretend one), and the switchboard that turns the paid features off.
import { describe, expect, test } from "vitest";
import { server, slow } from "./server";
const text = (x: any, stop = "end_turn") => ({ stop_reason: stop, content: [{ type: "text", text: JSON.stringify(x) }] }), pic = { type: "image/jpeg", data: "aGVsbG8=" };
const one = { clients: [{ line: 1, name: "Basecamp Pizza", contacts: [{ name: "Bob Jones", role: "", phones: ["555 5555"], emails: [] }], venues: [{ name: "Basecamp Pizza", address: "" }], notes: "" }, { line: 2, name: " ", contacts: [], venues: [], notes: "" }] };
async function run(answer: any, vars: any = {}) {
  const s = await server({ ANTHROPIC_API_KEY: "test", ...vars }), t = await s.join(), sdk = (await import("./fake-ai")) as any; sdk.ai.asked.length = 0; sdk.ai.answer = typeof answer === "function" ? (p: any) => answer(p, sdk.default) : () => answer;
  return { ...s, t, asked: sdk.ai.asked, read: (b: any) => s.call("/api/ai/read", { kind: "clients", today: "2026-12-23", ...b }, { token: t }), me: () => s.call("/api/me", undefined, { token: t }) };
}
test("typed lines: numbered, sent once to the small model, blanks dropped", async () => {
  const x = await run(text(one)), r = await x.read({ lines: ["", "bob, 555 5555, basecamp"] }); expect(r).toMatchObject({ status: 200, left: 39 }); expect(r.clients.map((c: any) => c.name)).toEqual(["Basecamp Pizza"]);
  expect(x.asked).toHaveLength(1); expect(x.asked[0].model).toMatch(/haiku/); expect(x.asked[0].messages[0].content[0].text).toMatch(/2\. bob, 555 5555, basecamp/);
});
test("photos and PDFs go along as pictures and documents, on their own count", async () => {
  const x = await run(text(one)); expect(await x.read({ files: [pic, { type: "application/pdf", data: "aGk=" }] })).toMatchObject({ status: 200, left: 19 }); expect(x.asked[0].messages[0].content.map((c: any) => c.type)).toEqual(["image", "document", "text"]);
  expect((await x.read({ lines: ["a, b"] })).left).toBe(39);
});
test("gigs: only real dates and times come back; what couldn't be read is counted", async () => {
  const g = { title: "Corner Tap", start: "19:00", end: "late", place: "Corner Tap", address: "", pay: 300, notes: "" }, x = await run(text({ gigs: [{ ...g, date: "2026-12-31" }, { ...g, date: "2026-02-31" }, { ...g, date: "\"><img>" }], unreadable: 1 }));
  expect(await x.read({ kind: "gigs", text: "NYE corner tap 7-late" })).toMatchObject({ gigs: [{ date: "2026-12-31", start: "19:00", end: "", pay: 300 }], unreadable: 3 }); expect(x.asked[0].messages[0].content[0].text).toMatch(/^Today is 2026-12-23/);
});
test("nothing goes to the AI for bad or oversized input", async () => {
  const x = await run(text(one)); for (const b of [{}, { kind: "x", text: "a" }, { files: [{ type: "text/html", data: "aGk=" }] }, { files: [{ type: "image/png", data: "http://x" }] }, { files: Array(5).fill(pic) }, { text: "a".repeat(40001) }, { lines: Array(41).fill("a") }]) expect((await x.read(b)).status).toBe(400); expect(x.asked).toHaveLength(0);
});
test("a read that was turned down is given back; one that ran counts; the monthly limit holds", async () => {
  let x = await run((_: any, A: any) => { throw new A.APIError(529); }, { AI_CAP_READ_TEXT: "1" }); expect((await x.read({ lines: ["a, b"] })).error).not.toMatch(/counts/); expect((await x.read({ lines: ["a, b"] })).status).toBe(502);
  x = await run(text(one, "max_tokens"), { AI_CAP_READ_TEXT: "1" }); expect((await x.read({ lines: ["a, b"] })).error).toMatch(/counts toward/); expect((await x.read({ lines: ["a, b"] })).status).toBe(429); expect(x.asked).toHaveLength(1);
});
test("reads sent together: one runs, and the limit holds after that", async () => {
  const x = await run(() => new Promise(r => setTimeout(() => r(text(one)), 150)), { AI_CAP_READ_TEXT: "3" }); slow(x.env); const read = () => x.read({ lines: ["a, b"] }), r = (await Promise.all(Array.from({ length: 30 }, read))).map(y => y.status);
  expect([r.filter(n => n === 200).length, r.filter(n => n === 409).length]).toEqual([1, 29]); expect(x.asked).toHaveLength(1); expect(x.rows("ai_reads")).toMatchObject([{ calls: 1 }]);
  const next = []; for (let i = 0; i < 4; i++) next.push((await read()).status); expect(next).toEqual([200, 200, 429, 429]); expect(x.asked).toHaveLength(3); expect(x.rows("ai_reads")).toMatchObject([{ calls: 3 }]);
});
test("deleting the account deletes the counts", async () => { const x = await run(text(one)); await x.read({ lines: ["a, b"] }); expect(x.rows("ai_reads")).toHaveLength(1); const r = await x.call("/api/account/delete", { current: "password-1" }, { token: x.t }); if (r.status === 200) expect(x.rows("ai_reads")).toHaveLength(0); else throw new Error(JSON.stringify(r)); });
describe("the switchboard", () => {
  const all = async (vars: any) => { const x = await run(text(one), vars), m = await x.me(); return { on: [m.ai, m.reads.text, m.reads.files], tried: [(await x.read({ lines: ["a, b"] })).status, (await x.read({ files: [pic] })).status, (await x.call("/api/ai/sort", { items: [{ id: "0", title: "x" }] }, { token: x.t })).status], asked: x.asked.length }; };
  test("free: every paid feature is off, on the server too", async () => expect(await all({ AI_PLAN: "free" })).toEqual({ on: [false, false, false], tried: [503, 503, 503], asked: 0 }));
  test("a plan name nobody knows counts as free", async () => expect((await all({ AI_PLAN: "gold" })).asked).toBe(0));
  test("basic leaves out photos and files", async () => expect((await all({ AI_PLAN: "basic" })).on).toEqual([true, true, false]));
  test("one feature switched off on its own", async () => expect((await all({ AI_OFF: "sort, read_files" })).on).toEqual([false, true, false]));
  test("a cap of 0 means none", async () => { const x = await run(text(one), { AI_CAP_READ_FILES: "0" }); expect((await x.read({ files: [pic] })).status).toBe(429); expect(x.asked).toHaveLength(0); });
  test("no key: nothing is on", async () => expect((await all({ ANTHROPIC_API_KEY: "" })).on).toEqual([false, false, false]));
});
