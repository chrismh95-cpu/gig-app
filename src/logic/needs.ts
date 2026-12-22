// What a gig still needs, most important first (Needs you on Home).
// Imported gigs waiting for their details: 1 client · 2 who played and the pay · 3 paid or not · 4 venue and time.
// Things on one level are joined with "and"; levels are separated by "then".
import { today, addD } from "./dates";
import type { Gig } from "./types";

export const NEED_LEVELS = [["client"], ["who", "pay"], ["paid"], ["venue", "time"]];
const NEED_WORDS: Record<string, string> = { client: "a client", who: "who played", pay: "the pay", paid: "paid or not", venue: "a venue", time: "a start time" };
const andList = (ks: string[]) => ks.map(k => NEED_WORDS[k]).join(" and ");

// What an imported gig is still missing. Who played can't be known until you've said, so it's always on the list;
// "paid or not" only makes sense once the gig has been played.
export function missingOf(g: Gig, t = today()): string[] {
  const x = g as any, m: string[] = [];
  if (!x.clientId) m.push("client");
  m.push("who");
  if (!+x.pay) m.push("pay");
  if (x.date < t) m.push("paid");
  if (!x.venueId) m.push("venue");
  if (!x.start) m.push("time");
  return m;
}
// The most important level a gig is missing something on (0 = client … 3 = venue and time).
export const needLevel = (g: Gig, t = today()) => { const m = missingOf(g, t); return NEED_LEVELS.findIndex(l => l.some(k => m.includes(k))); };
// Per level: how many gigs are missing something there, and what ("who played and the pay").
export function needsSummary(gs: Gig[], t = today()) {
  const ms = gs.map(g => missingOf(g, t));
  return NEED_LEVELS.map(l => { const ks = l.filter(k => ms.some(m => m.includes(k))); return { n: ms.filter(m => l.some(k => m.includes(k))).length, what: andList(ks) }; }).filter(l => l.n);
}
// The Needs you row: the top level is the headline, the rest follow with "then". A count is only repeated when it differs.
export function needsText(gs: Gig[], t = today()) {
  const L = needsSummary(gs, t); if (!L.length) return { t1: "", t2: "" };
  const say = (n: number, what: string) => `${n} gig${n === 1 ? " needs" : "s need"} ${what}`;
  const rest = L.slice(1).map(l => l.n === L[0].n ? l.what : `${l.n} need${l.n === 1 ? "s" : ""} ${l.what}`).join(", then ");
  return { t1: say(L[0].n, L[0].what), t2: rest ? "Then " + rest : "" };
}
// A booked gig coming up in the next 30 days with no start time or no venue: you have to show up, so it can't wait.
export function showUpNeeds(g: Gig, t = today()): string {
  const x = g as any; if (x.status !== "booked" || x.date < t || x.date > addD(t, 30)) return "";
  return andList([!x.start && "time", !x.venueId && "venue"].filter(Boolean) as string[]);
}
