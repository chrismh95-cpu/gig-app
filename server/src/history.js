// A history of copies: older versions of each person's data, put aside so one can be brought back.
// Nothing is restored here. The app fetches a copy and saves it like any other change.
import { rand } from "./accounts.js";

export const HISTORY_SCHEMA = `CREATE TABLE IF NOT EXISTS data_history (id TEXT PRIMARY KEY, user_id TEXT NOT NULL, at INTEGER NOT NULL, version INTEGER NOT NULL, gigs INTEGER NOT NULL, data TEXT NOT NULL)`;
const EVERY = 20 * 36e5, KEEP = 20; // about one a day, 20 per person
const countGigs = text => { try { return JSON.parse(text).gigs.length || 0; } catch (e) { return 0; } };

// The database steps that put the copy being replaced aside, to run together with the save itself (none if it isn't time).
// It's time when the last one was kept over 20 hours ago (for a first one: when the account is that old), or when the new
// copy has a lot fewer gigs. They only do something while the version is still the one we read, same as the save.
export async function keepCopy(env, u, gigsNow, now) {
  if (!u.data) return [];
  const had = countGigs(u.data), last = await env.DB.prepare("SELECT MAX(at) AS at FROM data_history WHERE user_id = ?").bind(u.id).first();
  if (now - ((last && last.at) || u.created) <= EVERY && !(had >= 5 && gigsNow < had * 0.8)) return [];
  return [
    env.DB.prepare("INSERT INTO data_history (id, user_id, at, version, gigs, data) SELECT ?1, id, ?2, version, ?3, data FROM users WHERE id = ?4 AND version = ?5").bind(rand(12), now, had, u.id, u.version),
    env.DB.prepare("DELETE FROM data_history WHERE user_id = ?1 AND id NOT IN (SELECT id FROM data_history WHERE user_id = ?1 ORDER BY at DESC, version DESC LIMIT ?2)").bind(u.id, KEEP),
  ];
}
// The list (newest first, without the data), and one copy with its data. Only ever your own.
export async function historyRoutes(path, req, env, u, R, E) {
  if (req.method !== "GET") return;
  if (path === "/api/history") return R({ copies: (await env.DB.prepare("SELECT id, at, version, gigs FROM data_history WHERE user_id = ? ORDER BY at DESC, version DESC").bind(u.id).all()).results });
  const m = path.match(/^\/api\/history\/([a-f0-9]{24})$/); if (!m) return;
  const c = await env.DB.prepare("SELECT id, at, version, gigs, data FROM data_history WHERE id = ? AND user_id = ?").bind(m[1], u.id).first();
  return c ? R({ ...c, data: JSON.parse(c.data) }) : E("Not found", 404);
}
