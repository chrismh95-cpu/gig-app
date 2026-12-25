// The real server code on a throwaway in-memory database (Node's own SQLite, dressed up as Cloudflare's D1).
import { DatabaseSync } from "node:sqlite";
import { vi } from "vitest";

function d1(db: DatabaseSync) {
  const prepare = (sql: string) => { let args: any[] = []; const numbered = /\?\d/.test(sql);
    const go = (how: "get" | "all" | "run"): any => { const s = db.prepare(sql); return numbered ? (s as any)[how](Object.fromEntries(args.map((v, i) => ["?" + (i + 1), v]).filter(([k]) => sql.includes(k as string)))) : (s as any)[how](...args); };
    const st = { bind(...a: any[]) { args = a; return st; }, async first() { return go("get") ?? null; }, async all() { return { results: go("all") }; }, async run() { return { meta: { changes: Number(go("run").changes) } }; }, now: () => go("run") };
    return st; };
  return { prepare, async batch(l: any[]) { db.exec("BEGIN"); try { const out = l.map(s => ({ results: [], meta: { changes: Number(s.now().changes) } })); db.exec("COMMIT"); return out; } catch (e) { db.exec("ROLLBACK"); throw e; } } };
}
// Makes every database step take a moment, like the real one, so requests sent together really overlap.
export function slow(env: any, ms = 3) {
  const prepare = env.DB.prepare.bind(env.DB), wait = () => new Promise(r => setTimeout(r, ms));
  env.DB.prepare = (sql: string) => { const st = prepare(sql), w = { bind(...a: any[]) { st.bind(...a); return w; }, async first() { await wait(); return st.first(); }, async all() { await wait(); return st.all(); }, async run() { await wait(); return st.run(); }, now: () => st.now() }; return w; };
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
  // The answer as it came, unread (for looking at what was sent before the JSON).
  const raw = (path: string, body: any, o: { token?: string } = {}) => w.fetch(new Request("https://api.test" + path, { method: "POST", headers: { "content-type": "application/json", ...(o.token ? { authorization: "Bearer " + o.token } : {}), "cf-connecting-ip": "203.0.113.1" }, body: JSON.stringify(body) }), env) as Promise<Response>;
  const rows = (t: string) => db.prepare("SELECT * FROM " + t).all() as any[];
  const join = async (email = "a@example.com", password = "password-1") => (await call("/api/signup", { email, password, code: vars.SIGNUP_CODE })).token as string;
  return { db, env, call, raw, rows, join };
}
