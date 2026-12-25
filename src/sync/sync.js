// The online copy: your account and keeping the phone and the server in step.
// The app still works from the phone's own copy; when signed in, every save also goes to the server.
import { D, setData } from "../logic/state";
import { syncSplits } from "../logic/money";
import { tidyLocks } from "../logic/invoices";
import { linkInit } from "../logic/links";
import { migrate } from "../data/migrate";
import { keepBefore, ownKey, PREVIEW, store } from "../data/storage";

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
// SYNC: { email, version, dirty, mine, sent, at, err, feed, calUrls, ai, aiLeft }.
// dirty = something here isn't online yet. mine = you made at least one of those changes yourself (false = only the app tidying
// up: calendar matching, drive times). sent = fingerprints of saves we never got an answer to.
// The main script reads and replaces it through these.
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
// The phone refused a save last time the app was open (SYNC.stale), so what it has on disk may be older than what it sent online:
// the first look at the online copy takes it, whatever the version numbers say.
let staleBoot = !!SYNC.stale;
let edits = 0;        // counts changes, so one made while a save is on its way still gets sent
// auto = the app did it, not you. Those are never worth a question: they get redone on top of whichever copy wins.
export function schedulePush(auto) {
  if (!signedIn()) return;
  if (!auto) SYNC.mine = true; else if (!SYNC.dirty) SYNC.mine = false;
  edits++; SYNC.dirty = true; syncSave(); clearTimeout(pushTimer); pushTimer = setTimeout(push, 1200);
}
// A short fingerprint of a copy, to recognize our own save when it comes back.
const print = data => { const s = JSON.stringify(data); let a = 0xdeadbeef, b = 0x41c6ce57; for (let i = 0; i < s.length; i++) { const c = s.charCodeAt(i); a = Math.imul(a ^ c, 2654435761); b = Math.imul(b ^ c, 1597334677); } return s.length + "." + (a >>> 0).toString(36) + (b >>> 0).toString(36); };
export async function push(force) {
  if (!signedIn() || pushing || (!SYNC.dirty && !force)) return;
  pushing = true; const at = edits;
  // Noted before it leaves: if the phone closes the app before the answer comes, the save may still have landed.
  SYNC.sent = [...(SYNC.sent || []), print(D)].slice(-6); syncSave();
  try {
    const r = await api("/api/data", { method: "PUT", body: { data: D, base: SYNC.version || 0, force: !!force } });
    pushing = false;
    if (r.status === 409) return pull();
    const more = edits !== at; Object.assign(SYNC, { version: r.version, dirty: more, mine: more && SYNC.mine, sent: [], at: Date.now(), err: "" }); syncSave();
    if (more) { clearTimeout(pushTimer); pushTimer = setTimeout(push, 1200); }
  } catch (e) { pushing = false; SYNC.err = e.message; syncSave(); }
  hooks.afterPush();
}
export async function pull() {
  if (!signedIn() || asking) return;
  try {
    const r = await api("/api/data"); if (asking) return;
    if (!r.data) { SYNC.version = r.version; SYNC.dirty = true; syncSave(); return push(); }
    const stale = staleBoot; staleBoot = false;
    if (r.version === SYNC.version && !stale) { if (SYNC.dirty) push(); return; }
    // The online copy is one we sent ourselves (or the same as what's here): there's no second copy to choose from.
    const online = print(r.data), same = online === print(D);
    if (same || (!stale && (SYNC.sent || []).includes(online))) { Object.assign(SYNC, { version: r.version, sent: [] }); if (same) Object.assign(SYNC, { dirty: false, mine: false, at: Date.now(), err: "" }); syncSave(); if (SYNC.dirty) push(); return; }
    // Only changes you made are worth asking about. (mine is missing on a copy from before v0.44: ask, to be safe.)
    let asked = false;
    if (!stale && SYNC.dirty && SYNC.mine !== false) {
      asking = true; let keep; try { keep = await hooks.conflict(); } finally { asking = false; }
      if (!keep) { SYNC.version = r.version; syncSave(); return push(true); }
      asked = true;
    }
    // One step back is kept (Settings › Your data) when you chose the online copy over this phone's, or it has a lot fewer gigs.
    if (asked || (D.gigs.length >= 5 && (r.data.gigs || []).length < D.gigs.length * .8)) keepBefore(D, "online");
    setData(migrate(r.data)); linkInit(); syncSplits(); tidyLocks(); store(JSON.stringify(D)); Object.assign(SYNC, { version: r.version, dirty: false, mine: false, sent: [], at: Date.now(), err: "" }); syncSave(); hooks.render();
  } catch (e) { SYNC.err = e.message; syncSave(); }
}
export function signOutLocal() { ls(TOKEN_KEY, null); SYNC = {}; syncSave(); hooks.signedOut(); }
