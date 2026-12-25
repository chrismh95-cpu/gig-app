// Where the data is kept on the phone: one JSON blob in localStorage. Keep the shape stable so backups stay readable.
// A locked preview copy lives at …/preview/v0.42/ and never changes (tools/freeze.mjs). It keeps its own data on the phone and
// never talks to the server, so it can't touch the live app, or be broken by it. "" = this is the live app.
export const previewOf = (path?: string) => (String(path || "").match(/\/preview\/(v[\d.]+)\//) || [])[1] || "";
export const PREVIEW = previewOf(globalThis.location && location.pathname);
export const ownKey = (k: string) => PREVIEW ? `preview-${PREVIEW}-${k}` : k;
// "Try it as" (previews only): each made-up person lives in a copy of their own on the phone. "" = your own data.
export const SLOT = (() => { try { const v = PREVIEW ? localStorage.getItem(ownKey("gig-app-slot")) || "" : ""; return /^[A-Za-z0-9]{1,8}$/.test(v) ? v : ""; } catch (e) { return ""; } })();
export const KEY = ownKey(SLOT ? `as-${SLOT}-gig-app-data` : "gig-app-data");
export const OLD_KEY = "gig" + "ger-data"; // data saved under the old working name; moved over once, then deleted
let mem: string | null = null, bad = false;
// What the screens do when the phone won't keep a save, and when it takes one again. The main script fills these in (storeHooks).
const hooks = { fail() {}, ok() {} };
export function storeHooks(h: { fail?: () => void; ok?: () => void }) { Object.assign(hooks, h); }
// store() reads the saved copy; store(text) saves it and says whether the phone kept it. A phone that refuses (full, or private
// browsing) gets one more try without the "one step back" copy; after that the copy lives in memory until the app closes, and
// the app says so instead of carrying on as if it were saved.
export function store(): string | null;
export function store(v: string): boolean;
export function store(v?: string): any {
  if (v === undefined) { if (mem !== null) return mem; try { return localStorage.getItem(KEY); } catch (e) { return mem; } }
  const put = () => { localStorage.setItem(KEY, v); mem = null; if (bad) { bad = false; hooks.ok(); } return true; };
  try { return put(); } catch (e) {}
  try { localStorage.removeItem(BEFORE_KEY); return put(); } catch (e) { mem = v; bad = true; hooks.fail(); return false; }
}
// One step back: the copy from just before the whole app was replaced (a backup restored, the online copy taken, start fresh).
export const BEFORE_KEY = KEY + "-before";
const worth = (d: any) => !!d && !(d.settings && d.settings.sample) && ["gigs", "clients", "venues", "bands"].some(k => (d[k] || []).length);
export function keepBefore(d: any, why: string) { try { if (worth(d)) localStorage.setItem(BEFORE_KEY, JSON.stringify({ at: Date.now(), why, gigs: d.gigs.length, data: d })); } catch (e) {} }
export function beforeCopy(): { at: number; why: string; gigs: number; data: any } | null { try { const b = JSON.parse(localStorage.getItem(BEFORE_KEY)); return b && b.data && Array.isArray(b.data.gigs) ? b : null; } catch (e) { return null; } }
export function dropBefore() { try { localStorage.removeItem(BEFORE_KEY); } catch (e) {} }
