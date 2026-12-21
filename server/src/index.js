// Online copy for the gig app: accounts, each user's data, calendar links and a private calendar feed.
// Runs as a Cloudflare Worker with one D1 (SQLite) database bound as DB.
// Every user's data is one JSON document, the same shape the app keeps on the phone.
import Anthropic from "@anthropic-ai/sdk";

const SCHEMA = [
  `CREATE TABLE IF NOT EXISTS users (id TEXT PRIMARY KEY, email TEXT UNIQUE NOT NULL, salt TEXT NOT NULL, hash TEXT NOT NULL, created INTEGER NOT NULL,
    data TEXT, version INTEGER NOT NULL DEFAULT 0, updated INTEGER, cal_urls TEXT NOT NULL DEFAULT '[]', feed_token TEXT UNIQUE)`,
  `CREATE TABLE IF NOT EXISTS sessions (token_hash TEXT PRIMARY KEY, user_id TEXT NOT NULL, created INTEGER NOT NULL)`,
  `CREATE TABLE IF NOT EXISTS attempts (key TEXT PRIMARY KEY, n INTEGER NOT NULL, since INTEGER NOT NULL)`,
  `CREATE TABLE IF NOT EXISTS ai_usage (user_id TEXT NOT NULL, month TEXT NOT NULL, calls INTEGER NOT NULL DEFAULT 0, PRIMARY KEY (user_id, month))`,
];
let ready = null;
const init = env => (ready = ready || env.DB.batch(SCHEMA.map(s => env.DB.prepare(s))).catch(e => { ready = null; throw e; }));

const enc = new TextEncoder();
const b64 = u8 => btoa(String.fromCharCode(...u8));
const unb64 = s => Uint8Array.from(atob(s), c => c.charCodeAt(0));
const hex = u8 => [...u8].map(b => b.toString(16).padStart(2, "0")).join("");
const rand = n => hex(crypto.getRandomValues(new Uint8Array(n)));
const sha = async s => hex(new Uint8Array(await crypto.subtle.digest("SHA-256", enc.encode(s))));
async function pbkdf2(pw, salt) {
  const key = await crypto.subtle.importKey("raw", enc.encode(pw), "PBKDF2", false, ["deriveBits"]);
  return new Uint8Array(await crypto.subtle.deriveBits({ name: "PBKDF2", hash: "SHA-256", salt, iterations: 100000 }, key, 256));
}
const same = (a, b) => { if (a.length !== b.length) return false; let x = 0; for (let i = 0; i < a.length; i++) x |= a.charCodeAt(i) ^ b.charCodeAt(i); return x === 0; };

function corsHeaders(req, env) {
  const origin = req.headers.get("origin") || "", ok = String(env.ALLOWED_ORIGINS || "").split(",").map(s => s.trim()).filter(Boolean);
  return { "access-control-allow-origin": ok.includes(origin) ? origin : ok[0] || "", "access-control-allow-headers": "content-type, authorization",
    "access-control-allow-methods": "GET, PUT, POST, DELETE, OPTIONS", "access-control-max-age": "86400", vary: "origin" };
}
const json = (req, env, data, status = 200) => new Response(JSON.stringify(data), { status, headers: { "content-type": "application/json", "cache-control": "no-store", ...corsHeaders(req, env) } });
const fail = (req, env, msg, status = 400) => json(req, env, { error: msg }, status);

async function userFrom(req, env) {
  const m = (req.headers.get("authorization") || "").match(/^Bearer ([a-f0-9]{64})$/);
  if (!m) return null;
  const s = await env.DB.prepare("SELECT user_id FROM sessions WHERE token_hash = ?").bind(await sha(m[1])).first();
  return s ? env.DB.prepare("SELECT * FROM users WHERE id = ?").bind(s.user_id).first() : null;
}
async function newSession(env, userId) {
  const token = rand(32);
  await env.DB.prepare("INSERT INTO sessions (token_hash, user_id, created) VALUES (?, ?, ?)").bind(await sha(token), userId, Date.now()).run();
  return token;
}
// Slows down password guessing: 10 tries per email per 15 minutes.
async function tooMany(env, key) {
  const now = Date.now(), row = await env.DB.prepare("SELECT n, since FROM attempts WHERE key = ?").bind(key).first();
  if (!row || now - row.since > 15 * 60e3) { await env.DB.prepare("INSERT OR REPLACE INTO attempts (key, n, since) VALUES (?, 1, ?)").bind(key, now).run(); return false; }
  await env.DB.prepare("UPDATE attempts SET n = n + 1 WHERE key = ?").bind(key).run();
  return row.n >= 10;
}
const cleanEmail = e => String(e || "").trim().toLowerCase();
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

// ---------- AI sorter: gig or not, and which gigs belong together ----------
// The Claude API key lives only here (Cloudflare secret ANTHROPIC_API_KEY). Each user gets AI_CALLS_PER_MONTH sorts a month;
// set a monthly spend limit in the Claude Console as the backstop.
const SORT_PROMPT = `You help a working musician sort their calendar for a gig-tracking app.
Each input line is one kind of calendar event (a repeating event appears once, with how many times it happens).

For each line decide "gig": "yes" if it is paid music work (playing a show, wedding, party, residency, happy hour, sound/tech job, teaching a paid lesson counts as "no"), "no" if it is anything else (meetings, appointments, rehearsals, travel, personal plans, reminders, birthdays), or "maybe" if you can't tell.
Set "sure" to true only when you're confident; when it could go either way (a jam night that's sometimes paid, a vague title), set "sure" false. Give a short "why" (under 10 words), e.g. "has a venue and a $ amount" or "sounds like a social jam".
Words the musician says mean a gig are strong signs of a gig; words they ignore are strong signs of not a gig.
Give every gig a short "group" name. Lines that are the same kind of gig for the same client or place get the SAME group name, even when titles differ a bit ("Corner Tap", "Lupine @ Corner Tap", "Happy hour - Corner Tap"). Different places or clients get different groups. Non-gigs get group "".
Then for each group, guess the client (a business or person who pays; prefer a name from the known clients list; "" if unknown), the venue (prefer the known venues list or the event location; "" if unknown), the usual pay as a number (from "$" amounts in the title or notes; 0 if none), and a short note (under 12 words) saying why these belong together.
Band names the musician plays in are not clients.`;
const SORT_SCHEMA = {
  type: "object", additionalProperties: false, required: ["items", "groups"],
  properties: {
    items: { type: "array", items: { type: "object", additionalProperties: false, required: ["id", "gig", "sure", "why", "group"], properties: { id: { type: "string" }, gig: { type: "string", enum: ["yes", "no", "maybe"] }, sure: { type: "boolean" }, why: { type: "string" }, group: { type: "string" } } } },
    groups: { type: "array", items: { type: "object", additionalProperties: false, required: ["name", "client", "venue", "pay", "note"], properties: { name: { type: "string" }, client: { type: "string" }, venue: { type: "string" }, pay: { type: "number" }, note: { type: "string" } } } },
  },
};
const clip = (s, n) => String(s || "").slice(0, n);
async function aiSort(env, b) {
  const client = new Anthropic({ apiKey: env.ANTHROPIC_API_KEY, ...(env.ANTHROPIC_BASE_URL ? { baseURL: env.ANTHROPIC_BASE_URL } : {}) });
  const list = a => (Array.isArray(a) ? a : []).slice(0, 200).map(x => clip(x, 80)).join("; ") || "none";
  const lines = (b.items || []).slice(0, 400).map(i => JSON.stringify({ id: clip(i.id, 8), title: clip(i.title, 120), times: +i.n || 1, when: clip(i.when, 80), time: clip(i.time, 30), place: clip(i.place, 120), notes: clip(i.notes, 200), pay: +i.pay || 0 }));
  const r = await client.beta.messages.create({
    model: env.AI_MODEL || "claude-opus-5-5",
    max_tokens: 16000,
    betas: ["server-side-fallback-2026-07-01"],
    fallbacks: "default",
    output_config: { effort: "low", format: { type: "json_schema", schema: SORT_SCHEMA } },
    system: SORT_PROMPT,
    messages: [{ role: "user", content: `Bands I play in: ${list(b.bands)}\nWords that mean a gig: ${list(b.gigWords)}\nWords I ignore: ${list(b.skipWords)}\nKnown clients: ${list(b.clients)}\nKnown venues: ${list(b.venues)}\n\nEvents:\n${lines.join("\n")}` }],
  });
  if (r.stop_reason === "refusal" || r.stop_reason === "max_tokens") throw new Error("ai-incomplete");
  return JSON.parse(r.content.filter(x => x.type === "text").map(x => x.text).join(""));
}
const aiCap = env => +env.AI_CALLS_PER_MONTH || 20;
async function aiUsed(env, uid) { const r = await env.DB.prepare("SELECT calls FROM ai_usage WHERE user_id = ? AND month = ?").bind(uid, new Date().toISOString().slice(0, 7)).first(); return r ? r.calls : 0; }

export default {
  async fetch(req, env) {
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
      if (path === "/api/signup" && req.method === "POST") {
        const b = await req.json(), email = cleanEmail(b.email), pw = String(b.password || "");
        if (env.SIGNUP_CODE && b.code !== env.SIGNUP_CODE) return E("That invite code isn't right.", 403);
        if (!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(email)) return E("That email doesn't look right.");
        if (pw.length < 8) return E("Use at least 8 characters for the password.");
        if (await env.DB.prepare("SELECT 1 FROM users WHERE email = ?").bind(email).first()) return E("There's already an account with that email. Sign in instead.", 409);
        const salt = crypto.getRandomValues(new Uint8Array(16)), id = rand(12);
        await env.DB.prepare("INSERT INTO users (id, email, salt, hash, created, feed_token) VALUES (?, ?, ?, ?, ?, ?)").bind(id, email, b64(salt), b64(await pbkdf2(pw, salt)), Date.now(), rand(20)).run();
        return R({ token: await newSession(env, id), email });
      }
      if (path === "/api/login" && req.method === "POST") {
        const b = await req.json(), email = cleanEmail(b.email);
        if (await tooMany(env, "login:" + email)) return E("Too many tries. Wait 15 minutes.", 429);
        const u = await env.DB.prepare("SELECT * FROM users WHERE email = ?").bind(email).first();
        if (!u || !same(b64(await pbkdf2(String(b.password || ""), unb64(u.salt))), u.hash)) return E("Wrong email or password.", 401);
        await env.DB.prepare("DELETE FROM attempts WHERE key = ?").bind("login:" + email).run();
        return R({ token: await newSession(env, u.id), email });
      }
      const u = await userFrom(req, env);
      if (!u) return E("Please sign in.", 401);
      if (path === "/api/logout" && req.method === "POST") {
        await env.DB.prepare("DELETE FROM sessions WHERE token_hash = ?").bind(await sha(req.headers.get("authorization").slice(7))).run();
        return R({ ok: true });
      }
      if (path === "/api/me" && req.method === "GET")
        return R({ email: u.email, version: u.version, updated: u.updated, calendars: JSON.parse(u.cal_urls).length, feed: url.origin + "/feed/" + u.feed_token + ".ics",
          ai: !!env.ANTHROPIC_API_KEY, aiLeft: env.ANTHROPIC_API_KEY ? Math.max(0, aiCap(env) - await aiUsed(env, u.id)) : 0 });
      if (path === "/api/ai/sort" && req.method === "POST") {
        if (!env.ANTHROPIC_API_KEY) return E("The AI sorter isn't switched on yet.", 503);
        const month = new Date().toISOString().slice(0, 7), used = await aiUsed(env, u.id);
        if (used >= aiCap(env)) return E(`You've used this month's ${aiCap(env)} AI sorts. They reset on the 1st.`, 429);
        const b = await req.json();
        if (!Array.isArray(b.items) || !b.items.length) return E("Nothing to sort.");
        // One sort at a time per person, so a double tap can't pay twice.
        const lock = "ai:" + u.id, busy = await env.DB.prepare("SELECT since FROM attempts WHERE key = ?").bind(lock).first();
        if (busy && Date.now() - busy.since < 180e3) return E("Already sorting. Give it a minute.", 409);
        await env.DB.prepare("INSERT OR REPLACE INTO attempts (key, n, since) VALUES (?, 1, ?)").bind(lock, Date.now()).run();
        const unlock = () => env.DB.prepare("DELETE FROM attempts WHERE key = ?").bind(lock).run();
        // Count the try before calling, so retries can't run up the bill; give it back if the call fails.
        const bump = d => env.DB.prepare("INSERT INTO ai_usage (user_id, month, calls) VALUES (?, ?, ?) ON CONFLICT (user_id, month) DO UPDATE SET calls = calls + ?").bind(u.id, month, Math.max(d, 0), d).run();
        await bump(1);
        try { const out = await aiSort(env, b); await unlock(); return R({ ...out, left: aiCap(env) - used - 1 }); }
        catch (e) { await bump(-1); await unlock(); return E(e instanceof Anthropic.RateLimitError ? "The AI is busy. Try again in a minute." : "The AI sorter had a problem. Try again, or sort these yourself.", 502); }
      }
      if (path === "/api/data" && req.method === "GET") return R({ data: u.data ? JSON.parse(u.data) : null, version: u.version, updated: u.updated });
      if (path === "/api/data" && req.method === "PUT") {
        const b = await req.json();
        if (!b.data || !Array.isArray(b.data.gigs)) return E("That doesn't look like app data.");
        const text = JSON.stringify(b.data);
        if (text.length > 5e6) return E("Too much data in one save.", 413);
        // Only save on top of the version this phone last saw, so two phones can't silently overwrite each other.
        if (!b.force && +b.base !== u.version) return R({ conflict: true, version: u.version, updated: u.updated }, 409);
        const now = Date.now(), r = await env.DB.prepare("UPDATE users SET data = ?, version = version + 1, updated = ? WHERE id = ? AND version = ?").bind(text, now, u.id, b.force ? u.version : +b.base).run();
        if (!r.meta.changes) return R({ conflict: true }, 409);
        return R({ version: u.version + 1, updated: now });
      }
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
            out.push(r.ok && text.includes("BEGIN:VCALENDAR") ? { ok: true, text: text.slice(0, 8e6) } : { ok: false, error: "Couldn't read this calendar (" + r.status + ")" });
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
