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
let mem: string | null = null;
export function store(v?: string) { try { if (v === undefined) return localStorage.getItem(KEY); localStorage.setItem(KEY, v); } catch (e) { if (v === undefined) return mem; mem = v; } }
