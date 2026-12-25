// Accounts: sign up, sign in, staying signed in, changing or resetting a password, deleting an account.
// No Anthropic code here, so the tests can run it against a plain SQLite database.

// Two tables on top of the first ones. Only ever CREATE ... IF NOT EXISTS: nothing that's already there is changed, and
// going back to the version before this one still works.
export const ACCOUNT_SCHEMA = [
  // When a signed-in phone was last heard from (kept to the day). No row = not since this was added.
  `CREATE TABLE IF NOT EXISTS session_seen (token_hash TEXT PRIMARY KEY, seen INTEGER NOT NULL)`,
  // A password reset code waiting to be used. One per person, only its fingerprint is kept.
  `CREATE TABLE IF NOT EXISTS reset_codes (user_id TEXT PRIMARY KEY, code_hash TEXT NOT NULL, expires INTEGER NOT NULL)`,
];
const DAY = 864e5, WINDOW = 15 * 60e3, TRIES = 10;
export const SESSION_DAYS = 90, RESET_MINUTES = 60;
// Phones that signed in before this existed count as used on this day, so nobody is signed out when it ships.
export const SEEN_SINCE = Date.UTC(2026, 11, 22);

const enc = new TextEncoder();
const b64 = u8 => btoa(String.fromCharCode(...u8));
const unb64 = s => Uint8Array.from(atob(s), c => c.charCodeAt(0));
const hex = u8 => [...u8].map(b => b.toString(16).padStart(2, "0")).join("");
export const rand = n => hex(crypto.getRandomValues(new Uint8Array(n)));
export const sha = async s => hex(new Uint8Array(await crypto.subtle.digest("SHA-256", enc.encode(s))));
async function pbkdf2(pw, salt) {
  const key = await crypto.subtle.importKey("raw", enc.encode(pw), "PBKDF2", false, ["deriveBits"]);
  return new Uint8Array(await crypto.subtle.deriveBits({ name: "PBKDF2", hash: "SHA-256", salt, iterations: 100000 }, key, 256));
}
const same = (a, b) => { if (a.length !== b.length) return false; let x = 0; for (let i = 0; i < a.length; i++) x |= a.charCodeAt(i) ^ b.charCodeAt(i); return x === 0; };
const newHash = async pw => { const salt = crypto.getRandomValues(new Uint8Array(16)); return { salt: b64(salt), hash: b64(await pbkdf2(pw, salt)) }; };
const rightPw = async (u, pw) => same(b64(await pbkdf2(String(pw || ""), unb64(u.salt))), u.hash);
export const cleanEmail = e => String(e || "").trim().toLowerCase();
const bearer = req => ((req.headers.get("authorization") || "").match(/^Bearer ([a-f0-9]{64})$/) || [])[1];

// ---------- Limits ----------
// Counts a try and says whether that's too many (10 per 15 minutes per key, unless told otherwise). One statement, so tries sent together all count.
async function tooMany(env, key, tries = TRIES) {
  const now = Date.now(), r = await env.DB.prepare(`INSERT INTO attempts (key, n, since) VALUES (?1, 1, ?2)
    ON CONFLICT (key) DO UPDATE SET n = CASE WHEN ?2 - since > ?3 THEN 1 ELSE n + 1 END, since = CASE WHEN ?2 - since > ?3 THEN ?2 ELSE since END RETURNING n`).bind(key, now, WINDOW).first();
  return r.n > tries;
}
// Takes one of `max` spots per time window, and says whether there was one left. Being turned down doesn't use one up.
const takeSpot = (env, key, max, windowMs) => env.DB.prepare(`INSERT INTO attempts (key, n, since) VALUES (?1, 1, ?2)
    ON CONFLICT (key) DO UPDATE SET n = CASE WHEN ?2 - since >= ?3 THEN 1 ELSE n + 1 END, since = CASE WHEN ?2 - since >= ?3 THEN ?2 ELSE since END
    WHERE ?2 - since >= ?3 OR n < ?4 RETURNING n`).bind(key, Date.now(), windowMs, max).first();
const freeSpot = (env, key) => env.DB.prepare("UPDATE attempts SET n = MAX(0, n - 1) WHERE key = ?").bind(key).run();
const clearTries = (env, ...keys) => env.DB.batch(keys.map(k => env.DB.prepare("DELETE FROM attempts WHERE key = ?").bind(k)));
// Where a request comes from, as a fingerprint (the address itself isn't kept). One home or phone line on the newer kind of
// address has billions of them, so only the part that names the line counts.
export async function fromWhere(req) {
  let ip = (req.headers.get("cf-connecting-ip") || "unknown").toLowerCase();
  if (ip.includes(":")) { const [a, b = ""] = ip.split("::"), l = a.split(":").filter(Boolean), r = b.split(":").filter(Boolean); ip = [...l, ...(ip.includes("::") ? Array(Math.max(0, 8 - l.length - r.length)).fill("0") : []), ...r].slice(0, 4).map(x => x.replace(/^0+(?=.)/, "")).join(":"); }
  return (await sha("from:" + ip)).slice(0, 32);
}
const TOO_MANY = "Too many tries. Wait 15 minutes.", FULL_TODAY = "Too many new accounts today. Try again tomorrow.";
// Signing in is counted three ways per 15 minutes: this email from this place (10), this place for any email (30), and this
// email from anywhere (100). In that order, and a try stopped by one isn't counted by the next.
const loginKeys = async (req, email) => { const place = await fromWhere(req); return { here: "loginat:" + email + ":" + place, from: "loginfrom:" + place, wide: "login:" + email }; };
// New accounts a day: 5 from one place, and this many altogether (Cloudflare variable SIGNUPS_PER_DAY; 0 = none).
const PLACE_SIGNUPS = 5, signupsPerDay = env => { const v = String(env.SIGNUPS_PER_DAY ?? "").trim(); return v && +v >= 0 ? +v : 25; };

// ---------- Staying signed in ----------
async function newSession(env, userId) {
  const token = rand(32), th = await sha(token), now = Date.now();
  await env.DB.batch([env.DB.prepare("INSERT INTO sessions (token_hash, user_id, created) VALUES (?, ?, ?)").bind(th, userId, now), env.DB.prepare("INSERT OR REPLACE INTO session_seen (token_hash, seen) VALUES (?, ?)").bind(th, now)]);
  return token;
}
const dropSession = (env, th) => env.DB.batch(["session_seen", "sessions"].map(t => env.DB.prepare(`DELETE FROM ${t} WHERE token_hash = ?`).bind(th)));
// Every phone this person is signed in on (or all but one). As statements, so they can be part of a bigger all-or-nothing step.
const dropAll = (env, uid, keep = "") => [
  env.DB.prepare("DELETE FROM session_seen WHERE token_hash IN (SELECT token_hash FROM sessions WHERE user_id = ?1 AND token_hash <> ?2)").bind(uid, keep),
  env.DB.prepare("DELETE FROM sessions WHERE user_id = ?1 AND token_hash <> ?2").bind(uid, keep)];
export async function userFrom(req, env) {
  const t = bearer(req); if (!t) return null;
  const th = await sha(t), s = await env.DB.prepare("SELECT s.user_id, s.created, v.seen FROM sessions s LEFT JOIN session_seen v ON v.token_hash = s.token_hash WHERE s.token_hash = ?").bind(th).first();
  if (!s) return null;
  const now = Date.now(), last = s.seen || Math.max(s.created, SEEN_SINCE);
  if (now - last > SESSION_DAYS * DAY) { await dropSession(env, th); return null; }
  if (!s.seen || now - s.seen > DAY) await env.DB.prepare("INSERT OR REPLACE INTO session_seen (token_hash, seen) VALUES (?, ?)").bind(th, now).run();
  return env.DB.prepare("SELECT * FROM users WHERE id = ?").bind(s.user_id).first();
}

// ---------- Reset codes ----------
// 10 characters nobody mixes up (no 0/O, 1/I/L), shown as XXXXX-XXXXX.
const ABC = "ABCDEFGHJKMNPQRSTUVWXYZ23456789";
function newCode() { let s = ""; while (s.length < 10) for (const b of crypto.getRandomValues(new Uint8Array(16))) if (b < 248 && s.length < 10) s += ABC[b % 31]; return s; }
const codeHash = (uid, code) => sha("reset:" + uid + ":" + String(code || "").toUpperCase().replace(/[^A-Z0-9]/g, ""));
// The person running the app: whoever's email is in the Cloudflare setting OWNER_EMAIL. Not set = nobody, and no codes.
export const isOwner = (env, u) => !!cleanEmail(env.OWNER_EMAIL) && !!u && u.email === cleanEmail(env.OWNER_EMAIL);

const GOOD_EMAIL = /^[^@\s]+@[^@\s]+\.[^@\s]+$/, SHORT = "Use at least 8 characters for the password.";
// ---------- Requests that work signed out. Returns undefined when it isn't one of these. ----------
export async function openAccounts(path, req, env, R, E) {
  if (req.method !== "POST") return;
  if (path === "/api/signup") {
    const b = await req.json(), email = cleanEmail(b.email), pw = String(b.password || "");
    if (env.SIGNUP_CODE) {
      // Wrong guesses are counted per place they come from, never for everyone together.
      const key = "invite:" + await fromWhere(req);
      if (await tooMany(env, key)) return E(TOO_MANY, 429);
      if (!same(await sha(String(b.code || "")), await sha(String(env.SIGNUP_CODE)))) { await env.DB.prepare("DELETE FROM attempts WHERE since < ?").bind(Date.now() - DAY).run(); return E("That invite code isn't right.", 403); }
      await clearTries(env, key);
    }
    if (!GOOD_EMAIL.test(email)) return E("That email doesn't look right.");
    if (pw.length < 8) return E(SHORT);
    if (await env.DB.prepare("SELECT 1 FROM users WHERE email = ?").bind(email).first()) return E("There's already an account with that email. Sign in instead.", 409);
    // The owner's email comes with extra powers, so it can't be claimed by signing up.
    if (isOwner(env, { email })) return E("That email can't be used to sign up.", 403);
    const spot = "signup:" + await fromWhere(req);
    if (!await takeSpot(env, spot, PLACE_SIGNUPS, DAY)) return E(FULL_TODAY, 429);
    // Counts today's new accounts and adds this one in one step. Only an account that was really made uses up a spot.
    const id = rand(12), now = Date.now(); let made = false;
    try {
      const h = await newHash(pw);
      made = !!(await env.DB.prepare(`INSERT INTO users (id, email, salt, hash, created, feed_token) SELECT ?1, ?2, ?3, ?4, ?5, ?6
        WHERE (SELECT COUNT(*) FROM users WHERE created > ?7) < ?8`).bind(id, email, h.salt, h.hash, now, rand(20), now - DAY, signupsPerDay(env)).run()).meta.changes;
    } finally { if (!made) await freeSpot(env, spot); }
    if (!made) return E(FULL_TODAY, 429);
    return R({ token: await newSession(env, id), email });
  }
  if (path === "/api/login") {
    const b = await req.json(), email = cleanEmail(b.email), k = await loginKeys(req, email);
    if (await tooMany(env, k.here) || await tooMany(env, k.from, 30) || await tooMany(env, k.wide, 100)) return E(TOO_MANY, 429);
    const u = await env.DB.prepare("SELECT * FROM users WHERE email = ?").bind(email).first();
    if (!u || !await rightPw(u, b.password)) return E("Wrong email or password.", 401);
    await clearTries(env, k.here);
    return R({ token: await newSession(env, u.id), email });
  }
  // Forgot your password: the code you were given, and a new password. Right code = signed in here, signed out everywhere else.
  if (path === "/api/reset") {
    const b = await req.json(), email = cleanEmail(b.email), pw = String(b.password || ""), key = "reset:" + await fromWhere(req), NO = "That email and code don't match, or the code has run out.";
    if (await tooMany(env, key)) return E(TOO_MANY, 429);
    if (pw.length < 8) return E(SHORT);
    const u = await env.DB.prepare("SELECT id FROM users WHERE email = ?").bind(email).first(), h = await newHash(pw);
    // Taking the code away is what makes it count, so two tries at once can't both use it.
    const used = await env.DB.prepare("DELETE FROM reset_codes WHERE user_id = ? AND code_hash = ? AND expires > ?").bind(u ? u.id : "", await codeHash(u ? u.id : "", b.code), Date.now()).run();
    if (!u || !used.meta.changes) return E(NO, 403);
    await env.DB.batch([env.DB.prepare("UPDATE users SET salt = ?, hash = ? WHERE id = ?").bind(h.salt, h.hash, u.id), ...dropAll(env, u.id)]);
    const k = await loginKeys(req, email); await clearTries(env, key, k.here, k.wide);
    return R({ token: await newSession(env, u.id), email });
  }
}

// ---------- Requests about your own account (u = whoever is signed in) ----------
export async function myAccount(path, req, env, u, R, E) {
  if (req.method !== "POST") return;
  if (path === "/api/logout") { await dropSession(env, await sha(bearer(req))); return R({ ok: true }); }
  if (path === "/api/logout-all") { await env.DB.batch(dropAll(env, u.id)); return R({ ok: true }); }
  // Everything below asks for your password again. (403, not 401: a wrong password here doesn't sign you out.)
  if (!["/api/password", "/api/account/delete", "/api/reset-code"].includes(path)) return;
  const b = await req.json(), key = "pw:" + u.id, pw = String(b.password || "");
  if (path === "/api/reset-code" && !isOwner(env, u)) return E("Not found", 404);
  if (await tooMany(env, key)) return E(TOO_MANY, 429);
  if (!await rightPw(u, b.current)) return E("That's not your current password.", 403);
  if (path === "/api/password") {
    if (pw.length < 8) return E(SHORT);
    const h = await newHash(pw);
    await env.DB.batch([env.DB.prepare("UPDATE users SET salt = ?, hash = ? WHERE id = ?").bind(h.salt, h.hash, u.id), env.DB.prepare("DELETE FROM reset_codes WHERE user_id = ?").bind(u.id), ...dropAll(env, u.id, await sha(bearer(req)))]);
    const k = await loginKeys(req, u.email); await clearTries(env, key, k.here, k.wide);
    return R({ ok: true });
  }
  if (path === "/api/account/delete") {
    const del = (sql, x) => env.DB.prepare(sql).bind(x);
    await env.DB.batch([...dropAll(env, u.id), del("DELETE FROM reset_codes WHERE user_id = ?", u.id), del("DELETE FROM ai_usage WHERE user_id = ?", u.id), del("DELETE FROM ai_reads WHERE user_id = ?", u.id), del("DELETE FROM data_history WHERE user_id = ?", u.id), del("DELETE FROM ai_answers WHERE user_id = ?", u.id),
      // The sign-in counts have the email in their name, so they go too, wherever they came from.
      del("DELETE FROM attempts WHERE substr(key, 1, length(?1)) = ?1", "loginat:" + u.email + ":"),
      ...[key, "login:" + u.email, "ai:" + u.id].map(k => del("DELETE FROM attempts WHERE key = ?", k)), del("DELETE FROM users WHERE id = ?", u.id)]);
    return R({ ok: true });
  }
  // The owner makes a code for a friend. A new one replaces the last one.
  await clearTries(env, key);
  const f = await env.DB.prepare("SELECT id, email FROM users WHERE email = ?").bind(cleanEmail(b.email)).first();
  if (!f) return E("There's no account with that email.", 404);
  const code = newCode();
  await env.DB.prepare("INSERT OR REPLACE INTO reset_codes (user_id, code_hash, expires) VALUES (?, ?, ?)").bind(f.id, await codeHash(f.id, code), Date.now() + RESET_MINUTES * 60e3).run();
  return R({ code: code.slice(0, 5) + "-" + code.slice(5), email: f.email, minutes: RESET_MINUTES });
}
