// Matching a calendar event (or what the AI said about it) to the clients, venues and bands you already have.
// Only ever a suggestion on the importer's details sheet, so nothing is guessed when two could fit.
import { D } from "./state";
import { splitLocation } from "./calendar";

export const plain = (s: any) => String(s || "").normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase().replace(/&/g, " and ").replace(/['’]/g, "").replace(/\$\s?\d[\d,.]*/g, " ").replace(/[^a-z0-9]+/g, " ").trim().replace(/^the /, "");
// A name that is only one of these says nothing on its own ("Church" in "Church St Pub").
const VAGUE = new Set("bar pub cafe hotel lodge church wedding private party restaurant winery brewery casino house home band duo trio music live show event events festival club room resort school park".split(" "));
// At most one letter added, dropped or changed.
function oneOff(a: string, b: string) {
  if (Math.abs(a.length - b.length) > 1) return false;
  let i = 0; while (i < a.length && a[i] === b[i]) i++;
  return a.slice(i + 1) === b.slice(i + 1) || a.slice(i) === b.slice(i + 1) || a.slice(i + 1) === b.slice(i);
}
export function matchIn(text: any, list: any[]) {
  const t = plain(text); if (!t) return null;
  const all = list.map(x => ({ x, n: plain(x.name) })).filter(o => o.n), only = (l: any[]) => l.length === 1 ? l[0].x : null;
  const same = all.filter(o => o.n === t); if (same.length) return only(same);
  // The name is somewhere in the text ("LF at Corner Tap 8pm"). The longest one wins: "Corner Tap Patio" over "Corner Tap".
  const inside = all.filter(o => o.n.length >= 4 && !VAGUE.has(o.n) && ` ${t} `.includes(` ${o.n} `));
  if (inside.length) { const m = Math.max(...inside.map(o => o.n.length)); return only(inside.filter(o => o.n.length === m)); }
  // The same, without the business word at the end: "Harbor Lights party" is Harbor Lights Agency's.
  const core = all.map(o => ({ x: o.x, n: o.n.replace(/( (agency|company|co|llc|inc|events?|entertainment|productions?|group|residence|weddings?))+$/, "") })).filter(o => o.n.includes(" ") && ` ${t} `.includes(` ${o.n} `));
  if (core.length) return only(core);
  // The text is the short version of one name ("Harbor Lights" for "Harbor Lights Agency").
  if (t.length >= 5 && !VAGUE.has(t)) { const starts = all.filter(o => o.n.startsWith(t + " ")); if (starts.length) return only(starts); }
  // One letter off ("Conrer" is two; "Cornr Tap" is one).
  return t.length >= 6 ? only(all.filter(o => o.n.length >= 6 && oneOff(o.n, t))) : null;
}
// Who books you at a venue: said so on the client's page (or in setup), or the only one you've ever played there for.
export const bookersOf = (vid: string) => { const s = new Set<string>(D.clients.filter(c => (c.venueIds || []).includes(vid)).map(c => c.id)); if (!s.size) D.gigs.forEach(g => { if (g.venueId === vid && g.clientId && g.status !== "cancelled") s.add(g.clientId); }); return [...s]; };
// { clientId, venueId, act }: blank where there's no single clear match.
export function guessGig(e: { title?: string; location?: string; venueId?: string }) {
  const at = e.location ? splitLocation(e.location).name : "";
  let v = (e.venueId && D.venues.find(x => x.id === e.venueId)) || matchIn(at, D.venues) || (at ? null : matchIn(e.title, D.venues));
  let c = matchIn(e.title, D.clients) || matchIn(at || (v && v.name), D.clients);
  if (!c && v) { const b = bookersOf(v.id); if (b.length === 1) c = D.clients.find(x => x.id === b[0]); }
  if (!v && !at && c && (c.venueIds || []).length === 1) v = D.venues.find(x => x.id === c.venueIds[0]);
  const b = matchIn(e.title, D.bands) || (() => { const l = D.bands.filter(x => { const s = x.short || x.name.split(/\s+/).map(w => w[0]).join("").toUpperCase(); return s.length > 1 && new RegExp(`(^|[^A-Za-z])${s.replace(/[^A-Za-z0-9]/g, "")}([^A-Za-z]|$)`).test(e.title || ""); }); return l.length === 1 ? l[0] : null; })();
  return { clientId: c ? c.id : "", venueId: v ? v.id : "", act: b ? b.id : "" };
}
