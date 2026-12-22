// The real server code on a throwaway in-memory database (Node's own SQLite, dressed up as Cloudflare's D1).
import { DatabaseSync } from "node:sqlite";
import { vi } from "vitest";

function d1(db: DatabaseSync) {
  const prepare = (sql: string) => { let args: any[] = []; const numbered = /\?\d/.test(sql);
    const go = (how: "get" | "all" | "run"): any => { const s = db.prepare(sql); return numbered ? (s as any)[how](Object.fromEntries(args.map((v, i) => ["?" + (i + 1), v]).filter(([k]) => sql.includes(k as string)))) : (s as any)[how](...args); };
    const st = { bind(...a: any[]) { args = a; return st; }, async first() { return go("get") ?? null; }, async all() { return { results: go("all") }; }, async run() { return { meta: { changes: Number(go("run").changes) } }; }, now: () => go("run") };
    return st; };
  return { prepare, async batch(l: any[]) { db.exec("BEGIN"); try { l.forEach(s => s.now()); db.exec("COMMIT"); } catch (e) { db.exec("ROLLBACK"); throw e; } } };
}
export async function server(vars: Record<string, string> = {}, setup = "") {
  const db = new DatabaseSync(":memory:"); if (setup) db.exec(setup);
  vi.resetModules(); // @ts-ignore plain JavaScript on the server side
  const w = (await import("../server/src/index.js")).default;
  const env = { DB: d1(db), ALLOWED_ORIGINS: "https://app.test", ...vars };
  const call = async (path: string, body?: any, o: { token?: string; ip?: string; method?: string } = {}) => {
    const r = await w.fetch(new Request("https://api.test" + path, { method: o.method || (body === undefined ? "GET" : "POST"), headers: { "content-type": "application/json", ...(o.token ? { authorization: "Bearer " + o.token } : {}), "cf-connecting-ip": o.ip || "203.0.113.1" }, body: body === undefined ? undefined : JSON.stringify(body) }), env);
    return { status: r.status, ...(await r.json().catch(() => ({}))) } as any;
  };
  const rows = (t: string) => db.prepare("SELECT * FROM " + t).all() as any[];
  const join = async (email = "a@example.com", password = "password-1") => (await call("/api/signup", { email, password, code: vars.SIGNUP_CODE })).token as string;
  return { db, env, call, rows, join };
}
