// Online copy for the gig app: accounts, each user's data, calendar links and a private calendar feed.
// Runs as a Cloudflare Worker with one D1 (SQLite) database bound as DB.
// Accounts and passwords are in accounts.js.
// Every user's data is one JSON document, the same shape the app keeps on the phone.
import { findCars, gasPrice } from "./mpg.js";
import Anthropic from "@anthropic-ai/sdk";
import { ACCOUNT_SCHEMA, isOwner, myAccount, openAccounts, rand, userFrom } from "./accounts.js";
import { capOf, isOn } from "./features.js";
import { HISTORY_SCHEMA, historyRoutes, keepCopy } from "./history.js";
import { readInput, readNotes } from "./read.js";
import { aiTask, sortEvents } from "./sort.js";

const SCHEMA = [
  `CREATE TABLE IF NOT EXISTS users (id TEXT PRIMARY KEY, email TEXT UNIQUE NOT NULL, salt TEXT NOT NULL, hash TEXT NOT NULL, created INTEGER NOT NULL,
    data TEXT, version INTEGER NOT NULL DEFAULT 0, updated INTEGER, cal_urls TEXT NOT NULL DEFAULT '[]', feed_token TEXT UNIQUE)`,
  `CREATE TABLE IF NOT EXISTS sessions (token_hash TEXT PRIMARY KEY, user_id TEXT NOT NULL, created INTEGER NOT NULL)`,
  `CREATE TABLE IF NOT EXISTS attempts (key TEXT PRIMARY KEY, n INTEGER NOT NULL, since INTEGER NOT NULL)`,
  `CREATE TABLE IF NOT EXISTS ai_usage (user_id TEXT NOT NULL, month TEXT NOT NULL, calls INTEGER NOT NULL DEFAULT 0, PRIMARY KEY (user_id, month))`,
  `CREATE TABLE IF NOT EXISTS ai_reads (user_id TEXT NOT NULL, month TEXT NOT NULL, feature TEXT NOT NULL, calls INTEGER NOT NULL DEFAULT 0, PRIMARY KEY (user_id, month, feature))`,
  ...ACCOUNT_SCHEMA,
  HISTORY_SCHEMA,
  // The last AI answer for each person, kept for a day so a phone that lost the line can pick it up without paying again.
  `CREATE TABLE IF NOT EXISTS ai_answers (user_id TEXT PRIMARY KEY, rid TEXT NOT NULL, at INTEGER NOT NULL, body TEXT NOT NULL)`,
];
let ready = null;
const init = env => (ready = ready || env.DB.batch(SCHEMA.map(s => env.DB.prepare(s))).catch(e => { ready = null; throw e; }));

function corsHeaders(req, env) {
  const origin = req.headers.get("origin") || "", ok = String(env.ALLOWED_ORIGINS || "").split(",").map(s => s.trim()).filter(Boolean);
  return { "access-control-allow-origin": ok.includes(origin) ? origin : ok[0] || "", "access-control-allow-headers": "content-type, authorization",
    "access-control-allow-methods": "GET, PUT, POST, DELETE, OPTIONS", "access-control-max-age": "86400", vary: "origin" };
}
const json = (req, env, data, status = 200) => new Response(JSON.stringify(data), { status, headers: { "content-type": "application/json", "cache-control": "no-store", ...corsHeaders(req, env) } });
const fail = (req, env, msg, status = 400) => json(req, env, { error: msg }, status);

const calUrl = (u, env) => { u = String(u || "").trim().replace(/^webcals?:\/\//i, "https://"); try { const x = new URL(u); return x.protocol === "https:" || (env.DEV === "1" && x.protocol === "http:") ? x.href : null; } catch (e) { return null; } };

// ---------- Calendar feed (app -> Apple Calendar) ----------
const icsText = s => String(s || "").replace(/\\/g, "\\\\").replace(/;/g, "\\;").replace(/,/g, "\\,").replace(/\r?\n/g, "\\n");
const fold = line => { const out = []; let s = line; while (s.length > 74) { out.push(s.slice(0, 74)); s = " " + s.slice(74); } out.push(s); return out.join("\r\n"); };
const icsDate = (d, t) => d.replace(/-/g, "") + (t ? "T" + t.replace(":", "") + "00" : "");
function feed(data) {
  const D = data || {}, find = (list, id) => (D[list] || []).find(x => x.id === id);
  const lines = ["BEGIN:VCALENDAR", "VERSION:2.0", "PRODID:-//gig-app//EN", "CALSCALE:GREGORIAN", "X-WR-CALNAME:Gigs", "REFRESH-INTERVAL;VALUE=DURATION:PT1H", "X-PUBLISHED-TTL:PT1H"];
  const stamp = new Date().toISOString().replace(/[-:]/g, "").slice(0, 15) + "Z";
  for (const g of D.gigs || []) {
    if (!g.date || ["cancelled", "inquiry"].includes(g.status)) continue;
    // Gigs that came from your calendar are already in it: sending them back would show them twice.
    if (g.calKey && !(D.cal && D.cal.feedAll)) continue;
    const band = g.act === "solo" ? "Solo" : (find("bands", g.act) || {}).name || "";
    const v = find("venues", g.venueId), room = v && (v.rooms || []).find(r => r.id === g.roomId), c = find("clients", g.clientId);
    const where = v ? [v.name + (room ? " - " + room.name : ""), v.address].filter(Boolean).join(", ") : "";
    lines.push("BEGIN:VEVENT", "UID:" + g.id + "@gig-app", "DTSTAMP:" + stamp);
    if (g.start) {
      lines.push("DTSTART:" + icsDate(g.date, g.start));
      let endDate = g.date; if (g.end && g.end <= g.start) { const x = new Date(g.date + "T12:00:00Z"); x.setUTCDate(x.getUTCDate() + 1); endDate = x.toISOString().slice(0, 10); }
      lines.push("DTEND:" + icsDate(endDate, g.end || g.start));
    } else lines.push("DTSTART;VALUE=DATE:" + icsDate(g.date));
    lines.push(fold("SUMMARY:" + icsText((g.status === "hold" ? "HOLD: " : "") + g.title + (band ? " (" + band + ")" : ""))));
    if (where) lines.push(fold("LOCATION:" + icsText(where)));
    const desc = [c && "Client: " + c.name, g.loadIn && "Load-in: " + g.loadIn, g.notes].filter(Boolean).join("\n");
    if (desc) lines.push(fold("DESCRIPTION:" + icsText(desc)));
    lines.push("END:VEVENT");
  }
  lines.push("END:VCALENDAR");
  return lines.join("\r\n") + "\r\n";
}

// ---------- AI sorter ----------
// The prompts, the two-step flow and the model settings live in sort.js. This is the part that talks to Claude.
// The Claude API key lives only here (Cloudflare secret ANTHROPIC_API_KEY). Each user gets AI_CALLS_PER_MONTH sorts a month
// (one sort = the first pass plus the second look); set a monthly spend limit in the Claude Console as the backstop.
// bill.spent turns true once Claude has done work that costs money: it answered (even if the answer is no use), or the line
// dropped or timed out and there's no telling. Only a request Claude turned down with an error (an HTTP status) is free.
function aiCaller(env, bill) {
  const client = new Anthropic({ apiKey: env.ANTHROPIC_API_KEY, ...(env.ANTHROPIC_BASE_URL ? { baseURL: env.ANTHROPIC_BASE_URL } : {}) });
  return async (task, system, user, schema) => {
    const t = aiTask(env, task);
    const params = { model: t.model, max_tokens: 16000, output_config: { effort: t.effort, format: { type: "json_schema", schema } }, system, messages: [{ role: "user", content: user }] };
    // Haiku has no server-side fallback for a declined request; the bigger models do.
    let r;
    try {
      r = /haiku/.test(t.model) ? await client.messages.create(params)
        : await client.beta.messages.create({ ...params, betas: ["server-side-fallback-2026-07-01"], fallbacks: "default" });
    } catch (e) { if (!(e.status >= 400)) bill.spent = true; throw e; }
    bill.spent = true;
    if (r.stop_reason !== "end_turn") throw new Error("ai-incomplete"); // refused, cut off, or didn't fit the answer format
    return JSON.parse(r.content.filter(x => x.type === "text").map(x => x.text).join(""));
  };
}
const month = () => new Date().toISOString().slice(0, 7);
// Adds one to a monthly count, only while it's under the cap (0 = none). Checks and counts in one step. Answers with the new count, or null when the month is used up.
function countOne(env, table, who, cap) {
  const cols = Object.keys(who), c = "?" + (cols.length + 1);
  return env.DB.prepare(`INSERT INTO ${table} (${cols.join(", ")}, calls) SELECT ${cols.map((_, i) => "?" + (i + 1)).join(", ")}, 1 WHERE ${c} >= 1
    ON CONFLICT (${cols.join(", ")}) DO UPDATE SET calls = calls + 1 WHERE calls + 1 <= ${c} RETURNING calls`).bind(...Object.values(who), cap).first();
}
const giveBack = (env, table, who) => env.DB.prepare(`UPDATE ${table} SET calls = MAX(0, calls - 1) WHERE ${Object.keys(who).map(k => k + " = ?").join(" AND ")}`).bind(...Object.values(who)).run();
// Every paid job runs through here. One at a time per person, so a double tap can't pay twice; counted before calling, so
// retries can't run up the bill; given back only if nothing was charged.
// table + who = the row that holds this month's count.
// A job that takes a while answers in two parts: a blank every few seconds while it works, so the phone doesn't give up on a line
// that's gone quiet, then the answer. (The status is sent before the answer is known, so a failure arrives as { error, failed }.)
// The answer is also kept for a day under the id the phone sent (rid): a phone that lost the line, or was put down, asks for it
// at /api/ai/answer/<rid> instead of paying for the job twice.
const RID = /^[\w-]{8,40}$/;
async function runAI(req, env, ctx, u, E, { rid, table, who, cap, work, busy, full, sorry, spent }) {
  // Taking your turn is one step too. A turn nobody finished runs out after 3 minutes.
  const lock = "ai:" + u.id, now = Date.now();
  if (!await env.DB.prepare("INSERT INTO attempts (key, n, since) VALUES (?1, 1, ?2) ON CONFLICT (key) DO UPDATE SET since = ?2 WHERE ?2 - since >= 180000 RETURNING since").bind(lock, now).first()) return E(busy, 409);
  // Only ends its own turn, never one that started after this one ran out.
  const unlock = () => env.DB.prepare("DELETE FROM attempts WHERE key = ? AND since = ?").bind(lock, now).run(), bill = { spent: false };
  const used = await countOne(env, table, who, cap);
  if (!used) { await unlock(); return E(full, 429); }
  const job = (async () => {
    let out;
    try { out = { status: 200, body: await work(bill, cap - used.calls) }; }
    catch (e) {
      try { if (!bill.spent) await giveBack(env, table, who); } catch (x) {}
      out = { status: 502, body: { error: e instanceof Anthropic.RateLimitError ? "The AI is busy. Try again in a minute." : sorry + (bill.spent ? spent : "") } };
    }
    try { if (RID.test(String(rid || ""))) await env.DB.batch([env.DB.prepare("DELETE FROM ai_answers WHERE at < ?").bind(Date.now() - 864e5), env.DB.prepare("INSERT OR REPLACE INTO ai_answers (user_id, rid, at, body) VALUES (?, ?, ?, ?)").bind(u.id, String(rid), Date.now(), JSON.stringify(out))]); } catch (x) {}
    try { await unlock(); } catch (x) {}
    return out;
  })();
  if (ctx && ctx.waitUntil) ctx.waitUntil(job);   // a phone that hangs up doesn't stop the job on the spot
  const soon = +env.AI_SOON_MS || 4000, quick = await Promise.race([job, new Promise(r => setTimeout(() => r(null), soon))]);
  if (quick) return json(req, env, quick.body, quick.status);
  const { readable, writable } = new TransformStream(), w = writable.getWriter(), enc = new TextEncoder(), blank = () => w.write(enc.encode(" ")).catch(() => {}), beat = setInterval(blank, 8000);
  blank();
  job.then(async out => { clearInterval(beat); try { await w.write(enc.encode(JSON.stringify(late(out)))); await w.close(); } catch (e) {} });
  return new Response(readable, { headers: { "content-type": "application/json", "cache-control": "no-store", ...corsHeaders(req, env) } });
}
const late = out => out.status === 200 ? out.body : { ...out.body, failed: out.status };
const aiCap = env => +env.AI_CALLS_PER_MONTH || 20;
async function aiUsed(env, uid) { const r = await env.DB.prepare("SELECT calls FROM ai_usage WHERE user_id = ? AND month = ?").bind(uid, new Date().toISOString().slice(0, 7)).first(); return r ? r.calls : 0; }

export default {
  async fetch(req, env, ctx) {
    if (req.method === "OPTIONS") return new Response(null, { status: 204, headers: corsHeaders(req, env) });
    await init(env);
    const url = new URL(req.url), path = url.pathname, R = (d, s) => json(req, env, d, s), E = (m, s) => fail(req, env, m, s);
    try {
      // Private feed: anyone with the secret link can read it, so the link is long and can be reset.
      const fm = path.match(/^\/feed\/([a-f0-9]{40})\.ics$/);
      if (fm && req.method === "GET") {
        const u = await env.DB.prepare("SELECT data FROM users WHERE feed_token = ?").bind(fm[1]).first();
        if (!u) return new Response("Not found", { status: 404 });
        return new Response(feed(u.data ? JSON.parse(u.data) : {}), { headers: { "content-type": "text/calendar; charset=utf-8", "cache-control": "no-store" } });
      }
      const open = await openAccounts(path, req, env, R, E); if (open) return open;
      const u = await userFrom(req, env);
      if (!u) return E("Please sign in.", 401);
      const mine = await myAccount(path, req, env, u, R, E); if (mine) return mine;
      if (path === "/api/me" && req.method === "GET")
        return R({ email: u.email, version: u.version, updated: u.updated, calendars: JSON.parse(u.cal_urls).length, feed: url.origin + "/feed/" + u.feed_token + ".ics",
          owner: isOwner(env, u), ai: isOn(env, u, "sort"), reads: { text: isOn(env, u, "read_text"), files: isOn(env, u, "read_files") }, aiLeft: isOn(env, u, "sort") ? Math.max(0, aiCap(env) - await aiUsed(env, u.id)) : 0 });
      if (path === "/api/ai/sort" && req.method === "POST") {
        if (!isOn(env, u, "sort")) return E("The AI sorter isn't switched on yet.", 503);
        const b = await req.json(), cap = aiCap(env);
        if (!Array.isArray(b.items) || !b.items.length) return E("Nothing to sort.");
        return await runAI(req, env, ctx, u, E, {
          rid: b.rid, table: "ai_usage", who: { user_id: u.id, month: month() }, cap, full: `You've used this month's ${cap} AI sorts. They reset on the 1st.`,
          work: async (bill, left) => ({ ...await sortEvents(aiCaller(env, bill), b), left }),
          busy: "Already sorting. Give it a minute.", sorry: "The AI sorter had a problem. Try again, or sort these yourself.", spent: " This one counts toward this month's sorts." });
      }
      // Clients or gigs from notes, photos and documents. Typed notes and files have their own switch and their own count.
      if (path === "/api/ai/read" && req.method === "POST") {
        const b = await req.json(), x = readInput(b); if (x.error) return E(x.error);
        const f = x.files.length ? "read_files" : "read_text", cap = capOf(env, f);
        if (!isOn(env, u, f)) return E("That isn't switched on.", 503);
        return await runAI(req, env, ctx, u, E, {
          rid: b.rid, table: "ai_reads", who: { user_id: u.id, month: month(), feature: f }, cap, full: `You've used this month's ${cap} AI reads. They reset on the 1st.`,
          work: async (bill, left) => ({ ...await readNotes(aiCaller(env, bill), b.kind, x, /^\d{4}-\d\d-\d\d$/.test(b.today) ? b.today : new Date().toISOString().slice(0, 10)), left }),
          busy: "Already reading something. Give it a minute.", sorry: "The AI couldn't read that. Try fewer at once, or a clearer photo.", spent: " This one counts toward this month's reads." });
      }
      // The answer to an AI job this phone started and didn't hear back from: there, still running (202), or not known.
      const am = req.method === "GET" && path.match(/^\/api\/ai\/answer\/([\w-]{8,40})$/);
      if (am) {
        const a = await env.DB.prepare("SELECT body, at FROM ai_answers WHERE user_id = ? AND rid = ?").bind(u.id, am[1]).first();
        if (a && Date.now() - a.at < 864e5) return R(late(JSON.parse(a.body)));
        const on = await env.DB.prepare("SELECT since FROM attempts WHERE key = ?").bind("ai:" + u.id).first();
        return on && Date.now() - on.since < 180e3 ? R({ running: true }, 202) : E("Not found", 404);
      }
      if (path === "/api/mpg" && req.method === "GET") {
        try { const r = await findCars(Object.fromEntries(url.searchParams)); return r.error ? E(r.error) : R(r); }
        catch (e) { return E("The fuel economy list isn't answering right now", 502); }
      }
      if (path === "/api/gas" && req.method === "GET") {
        try { return R(await gasPrice()); } catch (e) { return E("The gas price site isn't answering right now", 502); }
      }
      if (path === "/api/data" && req.method === "GET") return R({ data: u.data ? JSON.parse(u.data) : null, version: u.version, updated: u.updated });
      if (path === "/api/data" && req.method === "PUT") {
        const b = await req.json();
        if (!b.data || !Array.isArray(b.data.gigs)) return E("That doesn't look like app data.");
        const text = JSON.stringify(b.data);
        if (text.length > 5e6) return E("Too much data in one save.", 413);
        // Only save on top of the version this phone last saw, so two phones can't silently overwrite each other.
        if (!b.force && +b.base !== u.version) return R({ conflict: true, version: u.version, updated: u.updated }, 409);
        // Now and then the copy being replaced is put aside first (history.js), all in one go: both happen or neither does.
        const now = Date.now(), keep = await keepCopy(env, u, b.data.gigs.length, now);
        const done = await env.DB.batch([...keep, env.DB.prepare("UPDATE users SET data = ?, version = version + 1, updated = ? WHERE id = ? AND version = ?").bind(text, now, u.id, u.version)]);
        if (!done[keep.length].meta.changes) return R({ conflict: true }, 409);
        return R({ version: u.version + 1, updated: now });
      }
      const old = await historyRoutes(path, req, env, u, R, E); if (old) return old;
      if (path === "/api/calendars" && req.method === "GET") return R({ urls: JSON.parse(u.cal_urls) });
      if (path === "/api/calendars" && req.method === "PUT") {
        const b = await req.json(), urls = (b.urls || []).map(x => calUrl(x, env));
        if (urls.some(x => !x)) return E("One of those links isn't a calendar link (it should start with webcal:// or https://).");
        // Never read our own feed back in: that would loop gigs app -> calendar -> app.
        if (urls.some(x => /\/feed\/[a-f0-9]{40}\.ics/.test(x) || new URL(x).host === url.host)) return E("That's this app's own gig feed. Paste your personal calendar's link instead.");
        await env.DB.prepare("UPDATE users SET cal_urls = ? WHERE id = ?").bind(JSON.stringify(urls.slice(0, 10)), u.id).run();
        return R({ urls });
      }
      // Fetches the user's calendars for them (a web page can't read iCloud directly) and hands back the raw .ics text.
      if (path === "/api/calendar-events" && req.method === "GET") {
        const urls = JSON.parse(u.cal_urls), out = [];
        for (const link of urls) {
          try {
            const r = await fetch(link, { headers: { accept: "text/calendar" }, redirect: "follow" });
            const text = r.ok ? await r.text() : "";
            // Half a calendar would look like the rest of the gigs were deleted, so it's all of it or none.
            if (text.length > 8e6) out.push({ ok: false, error: "This calendar is too big to read (over 8 MB)" });
            else out.push(r.ok && text.includes("BEGIN:VCALENDAR") ? { ok: true, text } : { ok: false, error: "Couldn't read this calendar (" + r.status + ")" });
          } catch (e) { out.push({ ok: false, error: "Couldn't reach this calendar" }); }
        }
        return R({ calendars: out });
      }
      if (path === "/api/feed/reset" && req.method === "POST") {
        const t = rand(20);
        await env.DB.prepare("UPDATE users SET feed_token = ? WHERE id = ?").bind(t, u.id).run();
        return R({ feed: url.origin + "/feed/" + t + ".ics" });
      }
      return E("Not found", 404);
    } catch (e) {
      return E("Something went wrong on the server.", 500);
    }
  },
};
