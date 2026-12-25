// Accounts on the server: passwords, staying signed in, deleting, reset codes, limits. Made-up people only.
import { afterEach, beforeEach, describe, expect, test, vi } from "vitest";
import { createHash } from "node:crypto";
import { server, slow } from "./server";
const DAY = 864e5, A = "a@example.com", OWNER = "owner@example.com";
const me = (s: any, token: string) => s.call("/api/me", undefined, { token }).then((r: any) => r.status);
beforeEach(() => { vi.useFakeTimers({ toFake: ["Date"] }); vi.setSystemTime(Date.UTC(2026, 11, 23)); }); afterEach(() => { vi.useRealTimers(); });

describe("passwords and devices", () => {
  test("changing it needs the current one, signs out the other devices and keeps this one", async () => {
    const s = await server(), t1 = await s.join(), t2 = (await s.call("/api/login", { email: A, password: "password-1" })).token, other = await s.join("b@example.com");
    expect((await s.call("/api/password", { current: "wrong", password: "password-2" }, { token: t1 })).status).toBe(403); expect((await s.call("/api/password", { current: "password-1", password: "short" }, { token: t1 })).status).toBe(400); expect(await me(s, t2)).toBe(200);
    expect((await s.call("/api/password", { current: "password-1", password: "password-2" }, { token: t1 })).status).toBe(200);
    expect([await me(s, t1), await me(s, t2), await me(s, other)]).toEqual([200, 401, 200]);
    expect((await s.call("/api/login", { email: A, password: "password-1" })).status).toBe(401); expect((await s.call("/api/login", { email: A, password: "password-2" })).status).toBe(200);
  });
  test("guessing the current password from a signed-in phone runs out of tries", async () => { const s = await server(), t = await s.join(); for (let i = 0; i < 10; i++) expect((await s.call("/api/password", { current: "no" + i, password: "password-2" }, { token: t })).status).toBe(403); expect((await s.call("/api/password", { current: "password-1", password: "password-2" }, { token: t })).status).toBe(429); });
  test("tries sent all at once still count", async () => { const s = await server(); await s.join(); const r = await Promise.all(Array.from({ length: 15 }, () => s.call("/api/login", { email: A, password: "no" }))); expect(r.filter(x => x.status === 401).length).toBe(10); expect(r.filter(x => x.status === 429).length).toBe(5); });
  test("sign out: only this one; sign out everywhere: all of mine, nobody else's", async () => {
    const s = await server(), t1 = await s.join(), t2 = (await s.call("/api/login", { email: A, password: "password-1" })).token, t3 = (await s.call("/api/login", { email: A, password: "password-1" })).token, other = await s.join("b@example.com");
    await s.call("/api/logout", {}, { token: t1 }); expect([await me(s, t1), await me(s, t2)]).toEqual([401, 200]);
    await s.call("/api/logout-all", {}, { token: t2 }); expect([await me(s, t2), await me(s, t3), await me(s, other)]).toEqual([401, 401, 200]); expect(s.rows("session_seen").length).toBe(1);
  });
});
describe("staying signed in", () => {
  test("90 days without use ends it; using it keeps it going", async () => {
    const s = await server(), used = await s.join(), idle = (await s.call("/api/login", { email: A, password: "password-1" })).token, t0 = Date.now();
    for (const d of [60, 120, 180]) { vi.setSystemTime(t0 + d * DAY); expect(await me(s, used)).toBe(200); }
    expect(await me(s, idle)).toBe(401); expect(s.rows("sessions").length).toBe(1);
    vi.setSystemTime(t0 + 271 * DAY); expect(await me(s, used)).toBe(401); expect(s.rows("sessions").length).toBe(0);
  });
  // The tables exactly as the live version makes them today, with someone who signed in long ago.
  const token = "ab".repeat(32), OLD = `CREATE TABLE users (id TEXT PRIMARY KEY, email TEXT UNIQUE NOT NULL, salt TEXT NOT NULL, hash TEXT NOT NULL, created INTEGER NOT NULL, data TEXT, version INTEGER NOT NULL DEFAULT 0, updated INTEGER, cal_urls TEXT NOT NULL DEFAULT '[]', feed_token TEXT UNIQUE);
    CREATE TABLE sessions (token_hash TEXT PRIMARY KEY, user_id TEXT NOT NULL, created INTEGER NOT NULL); CREATE TABLE attempts (key TEXT PRIMARY KEY, n INTEGER NOT NULL, since INTEGER NOT NULL);
    CREATE TABLE ai_usage (user_id TEXT NOT NULL, month TEXT NOT NULL, calls INTEGER NOT NULL DEFAULT 0, PRIMARY KEY (user_id, month));
    INSERT INTO users (id, email, salt, hash, created, data, version, feed_token) VALUES ('u1', '${A}', 'c2FsdA==', 'aGFzaA==', 1, '{"gigs":[{"id":"g1"}]}', 7, 'feed'); INSERT INTO sessions VALUES ('${createHash("sha256").update(token).digest("hex")}', 'u1', ${Date.UTC(2025, 0, 1)});`;
  test("a database from before: old sign-ins still work, data and version untouched, and the 90 days start now", async () => {
    let s = await server({}, OLD); const users = JSON.stringify(s.rows("users")); expect(await s.call("/api/data", undefined, { token })).toMatchObject({ status: 200, version: 7, data: { gigs: [{ id: "g1" }] } }); expect(JSON.stringify(s.rows("users"))).toBe(users);
    s = await server({}, OLD); vi.setSystemTime(Date.UTC(2026, 11, 22) + 89 * DAY); expect(await me(s, token)).toBe(200);
    s = await server({}, OLD); vi.setSystemTime(Date.UTC(2026, 11, 22) + 91 * DAY); expect(await me(s, token)).toBe(401);
  });
});
describe("deleting an account", () => {
  test("needs the password; then every trace of that person goes and nobody else's", async () => {
    const s = await server({ OWNER_EMAIL: OWNER }), t = await s.join(), b = await s.join("b@example.com"); const id = s.rows("users")[0].id, idB = s.rows("users")[1].id;
    await s.call("/api/data", { data: { gigs: [] }, base: 0 }, { token: t, method: "PUT" }); for (const u of [id, idB]) { s.db.exec(`INSERT INTO ai_usage VALUES ('${u}', '2026-12', 3); INSERT INTO attempts VALUES ('ai:${u}', 1, 1); INSERT INTO reset_codes VALUES ('${u}', 'x', 1)`); } await s.call("/api/login", { email: A, password: "no" });
    expect((await s.call("/api/account/delete", { current: "no" }, { token: t })).status).toBe(403); expect(s.rows("users").length).toBe(2);
    expect((await s.call("/api/account/delete", { current: "password-1" }, { token: t })).status).toBe(200);
    expect(JSON.stringify(["users", "sessions", "session_seen", "ai_usage", "attempts", "reset_codes"].map(s.rows))).not.toMatch(new RegExp(id + "|" + A)); expect(["users", "sessions", "session_seen", "ai_usage", "reset_codes"].map(x => s.rows(x).length)).toEqual([1, 1, 1, 1, 1]);
    // What's left: the other person's, and the two counts that belong to a place, not a person.
    expect(s.rows("attempts").map(x => x.key.split(":")[0]).sort()).toEqual(["ai", "loginfrom", "signup"]);
    expect([await me(s, t), await me(s, b)]).toEqual([401, 200]); expect(await s.join()).toBeTruthy();
  });
});
describe("reset codes", () => {
  const start = async () => { const s = await server(); const o = await s.join(OWNER), t = await s.join(); (s.env as any).OWNER_EMAIL = "Owner@Example.com "; return { s, o, t, make: (token: string, email = A, current = "password-1") => s.call("/api/reset-code", { email, current }, { token }) }; };
  const use = (s: any, code: string, password = "password-9", email = A, ip?: string) => s.call("/api/reset", { email, code, password }, { ip });
  test("only the owner can make one, with their own password; with no owner set nobody can", async () => {
    const { s, o, t, make } = await start(); expect((await make(t)).status).toBe(404); expect((await make(o, A, "no")).status).toBe(403); expect((await make(o, "nobody@example.com")).status).toBe(404); expect((await make(o)).code).toMatch(/^[A-HJKMNP-Z2-9]{5}-[A-HJKMNP-Z2-9]{5}$/);
    expect((await s.call("/api/me", undefined, { token: o })).owner).toBe(true); expect((await s.call("/api/me", undefined, { token: t })).owner).toBe(false); delete (s.env as any).OWNER_EMAIL; expect((await make(o)).status).toBe(404);
  });
  test("works once, however it's typed; signs in here and out everywhere else; the code itself is never stored", async () => {
    const { s, o, t, make } = await start(), code = (await make(o)).code; expect(JSON.stringify(s.rows("reset_codes"))).not.toContain(code.replace("-", ""));
    expect((await use(s, "AAAAA-AAAAA")).status).toBe(403); expect((await use(s, code, "password-9", OWNER)).status).toBe(403); expect((await use(s, code, "short")).status).toBe(400);
    const both = await Promise.all([use(s, " " + code.toLowerCase().replace("-", " ")), use(s, code)]); expect(both.map(r => r.status).sort()).toEqual([200, 403]); expect(await me(s, both.find(r => r.token)!.token)).toBe(200); expect([await me(s, t), await me(s, o)]).toEqual([401, 200]);
    expect((await s.call("/api/login", { email: A, password: "password-9" })).status).toBe(200); expect((await s.call("/api/login", { email: A, password: "password-1" })).status).toBe(401);
  });
  test("runs out after an hour, a new one replaces the last, and changing the password cancels it", async () => {
    const { s, o, t, make } = await start(); let c = (await make(o)).code; vi.setSystemTime(Date.now() + 61 * 60e3); expect((await use(s, c)).status).toBe(403);
    c = (await make(o)).code; const c2 = (await make(o)).code; expect((await use(s, c)).status).toBe(403); await s.call("/api/password", { current: "password-1", password: "password-3" }, { token: t }); expect((await use(s, c2)).status).toBe(403);
  });
  test("guesses run out where they come from, and don't stop the real person", async () => { const { s, o, make } = await start(), code = (await make(o)).code; for (let i = 0; i < 10; i++) await use(s, "AAAAA-AAAA" + "BCDEFGHJKM"[i], "password-9", A, "198.51.100.7"); expect((await use(s, code, "password-9", A, "198.51.100.7")).status).toBe(429); expect((await use(s, code, "password-9", A, "203.0.113.50")).status).toBe(200); });
  test("nobody can sign up with the owner's email", async () => { const s = await server({ OWNER_EMAIL: OWNER }); expect((await s.call("/api/signup", { email: OWNER, password: "password-1" })).status).toBe(403); });
});
describe("invite codes", () => {
  const up = (s: any, code: string, email: string, ip: string) => s.call("/api/signup", { email, password: "password-1", code }, { ip }).then((r: any) => r.status);
  test("ten wrong guesses stop one place, not anyone else, and only for a while", async () => {
    const s = await server({ SIGNUP_CODE: "letmein" }); for (let i = 0; i < 10; i++) expect(await up(s, "no" + i, "x@example.com", "198.51.100.7")).toBe(403);
    expect(await up(s, "letmein", "x@example.com", "198.51.100.7")).toBe(429); expect(await up(s, "letmein", "friend@example.com", "203.0.113.9")).toBe(200);
    vi.setSystemTime(Date.now() + 16 * 60e3); expect(await up(s, "letmein", "x@example.com", "198.51.100.7")).toBe(200); expect(JSON.stringify(s.rows("attempts"))).not.toContain("198.51");
  });
  test("one line can't dodge the limit by changing the end of its address", async () => { const s = await server({ SIGNUP_CODE: "letmein" }); for (let i = 0; i < 10; i++) await up(s, "no", "x@example.com", `2001:db8:1:2::${i + 1}`); expect(await up(s, "letmein", "x@example.com", "2001:db8:1:2:ffff::9")).toBe(429); expect(await up(s, "letmein", "x@example.com", "2001:db8:1:3::9")).toBe(200); });
});
describe("signing in is counted per place", () => {
  const P1 = "198.51.100.7", P2 = "203.0.113.50", login = (s: any, password: string, ip: string, email = A) => s.call("/api/login", { email, password }, { ip }).then((r: any) => r.status), many = async (n: number, f: (i: number) => Promise<number>) => { const r = []; for (let i = 0; i < n; i++) r.push(await f(i)); return r; };
  test("ten wrong ones from one place: that place waits, another signs in", async () => {
    const s = await server(); await s.join(); expect(new Set(await many(10, () => login(s, "no", P1)))).toEqual(new Set([401])); expect(await login(s, "password-1", P1)).toBe(429); expect(await login(s, "password-1", P2)).toBe(200);
    vi.setSystemTime(Date.now() + 16 * 60e3); expect(await login(s, "password-1", P1)).toBe(200);
  });
  test("the right password starts that place's count over", async () => { const s = await server(); await s.join(); for (const _ of [1, 2]) { expect(await many(9, () => login(s, "no", P1))).not.toContain(429); expect(await login(s, "password-1", P1)).toBe(200); } });
  test("30 tries from one place across different emails, then it waits", async () => { const s = await server(); await s.join(); expect(await many(31, i => login(s, "no", P1, `x${i}@example.com`))).toEqual([...Array(30).fill(401), 429]); expect(await login(s, "password-1", P1)).toBe(429); expect(await login(s, "password-1", P2)).toBe(200); });
  test("100 for one email from everywhere; tries already stopped at their own place don't add to it", async () => {
    const s = await server(); const t = await s.join(); await many(40, () => login(s, "no", P1)); expect(s.rows("attempts").find(a => a.key === "login:" + A).n).toBe(10);
    await many(90, i => login(s, "no", "192.0.2." + (i % 9))); expect(await login(s, "password-1", P2)).toBe(429);
    expect((await s.call("/api/password", { current: "password-1", password: "password-2" }, { token: t })).status).toBe(200); expect(await login(s, "password-2", P2)).toBe(200);
  });
  test("a new password clears the count where you are", async () => { const s = await server(), t = await s.join(); await many(11, () => login(s, "no", P1)); await s.call("/api/password", { current: "password-1", password: "password-2" }, { token: t, ip: P1 }); expect(await login(s, "password-2", P1)).toBe(200); });
});
describe("new accounts a day", () => {
  const up = (s: any, n: any, ip = "198.51.100.7") => s.call("/api/signup", { email: `n${n}@example.com`, password: "password-1" }, { ip }), FULL = { status: 429, error: "Too many new accounts today. Try again tomorrow." };
  test("five from one place; another place still works; a day later it does again", async () => {
    const s = await server(); for (let i = 0; i < 5; i++) { expect((await up(s, "bad email")).status).toBe(400); expect((await up(s, i)).status).toBe(200); expect((await up(s, i)).status).toBe(409); }
    expect(await up(s, 5)).toMatchObject(FULL); expect((await up(s, 5, "203.0.113.50")).status).toBe(200); vi.setSystemTime(Date.now() + DAY); expect((await up(s, 6)).status).toBe(200);
  });
  test("the overall limit holds, and being turned down by it doesn't use up a place's spots", async () => {
    const s = await server({ SIGNUPS_PER_DAY: "3" }); for (let i = 0; i < 3; i++) expect((await up(s, i, "192.0.2." + i)).status).toBe(200);
    for (let i = 0; i < 7; i++) expect(await up(s, 9)).toMatchObject(FULL); expect(s.rows("users").length).toBe(3); vi.setSystemTime(Date.now() + DAY); expect((await up(s, 9)).status).toBe(200);
  });
  test("25 overall when nothing is set, and 0 means none", async () => { let s = await server(); const r = []; for (let i = 0; i < 26; i++) r.push((await up(s, i, "192.0.2." + i)).status); expect(r).toEqual([...Array(25).fill(200), 429]); s = await server({ SIGNUPS_PER_DAY: "0" }); expect(await up(s, 1)).toMatchObject(FULL); });
  test("sign-ups sent together count too", async () => {
    let s = await server(); await s.call("/api/me"); slow(s.env); let r = await Promise.all(Array.from({ length: 12 }, (_, i) => up(s, i))); expect(r.filter(x => x.status === 200).length).toBe(5);
    s = await server({ SIGNUPS_PER_DAY: "3" }); await s.call("/api/me"); slow(s.env); r = await Promise.all(Array.from({ length: 12 }, (_, i) => up(s, i, "192.0.2." + i))); expect(r.filter(x => x.status === 200).length).toBe(3); expect(s.rows("users").length).toBe(3);
  });
});
