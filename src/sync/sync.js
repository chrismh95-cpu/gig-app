// The online copy: your account and keeping the phone and the server in step.
// The app still works from the phone's own copy; when signed in, every save also goes to the server.
import { D, setData } from "../logic/state";
import { syncSplits } from "../logic/money";
import { tidyLocks } from "../logic/invoices";
import { linkInit } from "../logic/links";
import { migrate } from "../data/migrate";
import { ownKey, PREVIEW, store } from "../data/storage";

// What the screens do when sync has news. The main script fills these in (syncHooks) when it starts.
// conflict(): this phone and the online copy both changed. Resolves true = keep the online copy, false = keep this phone's.
const hooks = { render() {}, afterPush() {}, signedOut() {}, conflict: async () => true };
export function syncHooks(h) { Object.assign(hooks, h); }
export const DEFAULT_API = "https://gig-app-api.chrismh95.workers.dev";
// The published app always talks to DEFAULT_API. A local copy (localhost or 127.0.0.1) can name a local server with ?api=.
export const apiFor = loc => (["localhost", "127.0.0.1"].includes(loc.hostname) && new URLSearchParams(loc.search).get("api") || DEFAULT_API).replace(/\/$/, "");
export const API = apiFor(location);
export const TOKEN_KEY = ownKey("gig-app-token");
export const SYNC_KEY = ownKey("gig-app-sync");
export const ls = (k, v) => { try { if (v === undefined) return localStorage.getItem(k); if (v === null) localStorage.removeItem(k); else localStorage.setItem(k, v); } catch (e) { return null; } };
export let SYNC = (() => { try { return JSON.parse(ls(SYNC_KEY)) || {}; } catch (e) { return {}; } })();
export const signedIn = () => !PREVIEW && !!ls(TOKEN_KEY);
// SYNC: { email, version, dirty, at, err, feed, calUrls, ai, aiLeft }. The main script reads and replaces it through these.
export const getSync = () => SYNC;
export const setSync = v => { SYNC = v; };
export const syncSave = () => ls(SYNC_KEY, JSON.stringify(SYNC));
export async function api(path, opts = {}) {
  if (PREVIEW) throw new Error("Accounts aren't part of the preview");
  let r;
  try { r = await fetch(API + path, { method: opts.method || "GET", headers: { "content-type": "application/json", ...(ls(TOKEN_KEY) ? { authorization: "Bearer " + ls(TOKEN_KEY) } : {}) }, body: opts.body ? JSON.stringify(opts.body) : undefined }); }
  catch (e) { throw new Error("No connection to the server"); }
  const j = await r.json().catch(() => ({}));
  if (r.status === 401 && !/login|signup/.test(path)) { signOutLocal(); hooks.render(); }
  if (!r.ok && r.status !== 409) throw new Error(j.error || "The server didn't answer");
  return { status: r.status, ...j };
}
let pushTimer = null;
let pushing = false;
let asking = false;   // the conflict question is on screen: don't ask it twice
export function schedulePush() { if (!signedIn()) return; SYNC.dirty = true; syncSave(); clearTimeout(pushTimer); pushTimer = setTimeout(push, 1200); }
export async function push(force) {
  if (!signedIn() || pushing || (!SYNC.dirty && !force)) return;
  pushing = true;
  try {
    const r = await api("/api/data", { method: "PUT", body: { data: D, base: SYNC.version || 0, force: !!force } });
    pushing = false;
    if (r.status === 409) return pull();
    Object.assign(SYNC, { version: r.version, dirty: false, at: Date.now(), err: "" }); syncSave();
  } catch (e) { pushing = false; SYNC.err = e.message; syncSave(); }
  hooks.afterPush();
}
export async function pull() {
  if (!signedIn() || asking) return;
  try {
    const r = await api("/api/data"); if (asking) return;
    if (!r.data) { SYNC.version = r.version; SYNC.dirty = true; syncSave(); return push(); }
    if (r.version === SYNC.version) { if (SYNC.dirty) push(); return; }
    if (SYNC.dirty) {
      asking = true; let online; try { online = await hooks.conflict(); } finally { asking = false; }
      if (!online) { SYNC.version = r.version; syncSave(); return push(true); }
    }
    setData(migrate(r.data)); linkInit(); syncSplits(); tidyLocks(); store(JSON.stringify(D)); Object.assign(SYNC, { version: r.version, dirty: false, at: Date.now(), err: "" }); syncSave(); hooks.render();
  } catch (e) { SYNC.err = e.message; syncSave(); }
}
export function signOutLocal() { ls(TOKEN_KEY, null); SYNC = {}; syncSave(); hooks.signedOut(); }
