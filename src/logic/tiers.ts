// Tiers: bronze / silver / gold / diamond for gigs, clients and venues, from your take-home.
import type { Gig } from "./types";
import { D, VG, client } from "./state";
import { addD, today } from "./dates";
import { counts, owed, takeHome } from "./money";

export const TIERS = ["bronze", "silver", "gold", "diamond"];
export const TNAME = { bronze: "Bronze", silver: "Silver", gold: "Gold", diamond: "Diamond" };
// On your take-home: bronze up to $200, silver over $200 up to $350, gold over $350 (changeable in More).
export function gigTier(pay) { const c = D.settings.cut; pay = +pay || 0; return pay > c.gold ? "gold" : pay > c.silver ? "silver" : "bronze"; }
export function stats(cid) {
  const c = D.settings.cut, t = today(), from = addD(t, -365), cl: any = client(cid) || {};
  const all = VG().filter(g => g.clientId === cid && g.status !== "cancelled");
  const gs = all.filter(g => counts(g) && g.date >= from);
  const n = gs.length, total = gs.reduce((s, g) => s + takeHome(g), 0), avg = n ? total / n : 0;
  const past = gs.filter(g => g.date <= t).reduce((s, g) => s + takeHome(g), 0);
  const base = n ? gigTier(avg) : null, steady = false; // steady bump removed Dec 21 (v0.14)
  let tier = base;
  if (base && steady && base !== "gold") tier = TIERS[TIERS.indexOf(base) + 1];
  // Diamond: any one gig over $1,000 of your take-home (or picked by hand).
  const golds = gs.filter(g => takeHome(g) > c.gold).length, big = gs.some(g => takeHome(g) > c.diamondGig);
  if (big || cl.diamond) tier = "diamond";
  const pastAll = all.filter(g => g.date < t && g.status !== "inquiry").map(g => g.date).sort();
  const nextAll = all.filter(g => g.date >= t).map(g => g.date).sort();
  const yr = t.slice(0, 4), m30 = addD(t, -30);
  const d30 = all.filter(g => counts(g) && g.date > m30 && g.date <= t).reduce((a, g) => a + (+g.pay || 0), 0);
  const ytd = all.filter(g => counts(g) && g.date.slice(0, 4) === yr && g.date <= t).reduce((a, g) => a + (+g.pay || 0), 0);
  const owe = all.reduce((a, g) => a + owed(g), 0), earned = all.filter(g => counts(g) && g.date <= t).reduce((a, g) => a + takeHome(g), 0);
  const venues = new Set(all.map(g => g.venueId).filter(Boolean)).size;
  const played = gs.filter(g => g.date <= t).length, upcoming = all.filter(g => g.date > t && g.status !== "inquiry").length;
  return { n, played, upcoming, d30, ytd, owe, earned, venues, total, avg, perMonth: past / 12, base, tier, steady, golds, big, manual: !!cl.diamond, last: pastAll[pastAll.length - 1], next: nextAll[0], countAll: all.length };
}
export const tierOf = cid => cid ? stats(cid).tier : null;
export function venueTier(vid) {
  const c = D.settings.cut, from = addD(today(), -365), gs = VG().filter(g => g.venueId === vid && counts(g) && g.date >= from);
  if (!gs.length) return null;
  if (gs.some(g => takeHome(g) > c.diamondGig)) return "diamond";
  return gigTier(gs.reduce((a, g) => a + takeHome(g), 0) / gs.length);
}
