// Where the data is kept on the phone: one JSON blob in localStorage. Keep the shape stable so backups stay readable.
export const KEY = "gig-app-data";
export const OLD_KEY = "gig" + "ger-data"; // data saved under the old working name; moved over once, then deleted
let mem: string | null = null;
export function store(v?: string) { try { if (v === undefined) return localStorage.getItem(KEY); localStorage.setItem(KEY, v); } catch (e) { if (v === undefined) return mem; mem = v; } }
