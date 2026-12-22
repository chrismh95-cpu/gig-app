// What gigs still need from you (Home › Needs you › When you have time), most important first:
// a client · who played · the pay · paid or not · a venue. One row per need, in that order.
// "Stop asking" (g.skip[k]) is how you say a blank is on purpose: no client, a free gig, no venue.
import { today, addD } from "./dates";
import { D } from "./state";
import type { Gig } from "./types";

export const NEED_ORDER = ["client", "who", "pay", "paid", "venue"];
export const NEED_WORDS: Record<string, string> = { client: "a client", who: "who played", pay: "the pay", paid: "paid or not", venue: "a venue", time: "a start time" };
export const NEED_SKIPS = ["client", "pay", "venue"];   // the ones you can stop being asked about

// What one gig still needs. Fresh from the calendar (needsInfo): who played is unknown until you say, and paid or
// not once it's been played. Any gig: a client. A played gig: the pay and a venue.
export function needsOf(g: Gig, t = today()): string[] {
  const x = g as any; if (x.status === "cancelled" || x.later) return [];
  const skip = x.skip || {}, fresh = !!x.needsInfo, past = x.date < t, m: string[] = [];
  if (!x.clientId && !skip.client) m.push("client");
  if (fresh) m.push("who");
  if (!+x.pay && !skip.pay && (fresh || (past && x.status === "booked"))) m.push("pay");
  if (fresh && past) m.push("paid");
  if (!x.venueId && !skip.venue && (fresh || past)) m.push("venue");
  return m;
}
// The most important thing a gig needs, as its place in NEED_ORDER (9 = nothing).
export const needLevel = (g: Gig, t = today()) => { const m = needsOf(g, t), i = NEED_ORDER.findIndex(k => m.includes(k)); return i < 0 ? 9 : i; };
// One row per need, in order: how many gigs, which, and how many of those are still fresh from the calendar.
export function needRows(gs: Gig[], t = today()) {
  const ms = gs.map(g => needsOf(g, t));
  return NEED_ORDER.map(k => { const l = gs.filter((_, i) => ms[i].includes(k)); return { k, what: NEED_WORDS[k], n: l.length, fresh: l.filter(g => (g as any).needsInfo).length, ids: l.map(g => g.id) }; }).filter(r => r.n);
}
export const needTitle = (n: number, what: string) => `${n} gig${n === 1 ? " needs" : "s need"} ${what}`;
// Stop asking about one thing on these gigs. Filling the thing in later clears it again (tidySkips).
export function skipNeed(gs: Gig[], k: string) { gs.forEach(g => { const x = g as any; x.skip = { ...(x.skip || {}), [k]: true }; }); }
// A blank left on purpose when you edit a gig by hand ("No client", "No venue") counts as "stop asking".
export function markBlank(g: Gig, ks = ["client", "venue"]) { const x = g as any; ks.forEach(k => { if (!x[k + "Id"]) x.skip = { ...(x.skip || {}), [k]: true }; }); }
export function tidySkips() {
  D.gigs.forEach(g => { const x = g as any, s = x.skip; if (!s) return;
    if (x.clientId) delete s.client; if (+x.pay) delete s.pay; if (x.venueId) delete s.venue;
    if (!Object.keys(s).length) delete x.skip; });
}
// A booked gig coming up in the next 30 days with no start time or no venue: you have to show up, so it can't wait.
export function showUpNeeds(g: Gig, t = today()): string {
  const x = g as any; if (x.status !== "booked" || x.date < t || x.date > addD(t, 30)) return "";
  return [!x.start && "time", !x.venueId && "venue"].filter(Boolean).map(k => NEED_WORDS[k as string]).join(" and ");
}
