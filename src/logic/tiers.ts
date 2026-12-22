// Tiers: bronze / silver / gold / diamond for gigs, clients and venues, from your take-home.
import type { Gig } from "./types";
import { D, VG, client } from "./state";
import { addD, today } from "./dates";
import { counts, owed, takeHome } from "./money";

export const TIERS = ["bronze", "silver", "gold", "diamond"];
export const TNAME = { bronze: "Bronze", silver: "Silver", gold: "Gold", diamond: "Diamond" };
// On your take-home: silver from $250, gold from $500 (the cutoff itself is in the higher tier; changeable in More).
// Tiers can be switched off (Settings › Tiers): then nothing has a tier ("none" for a gig, null for a client or venue).
export const tiersOn = () => !D.settings.tiersOff;
export function gigTier(pay) { if (!tiersOn()) return "none"; const c = D.settings.cut; pay = +pay || 0; return pay >= c.gold ? "gold" : pay >= c.silver ? "silver" : "bronze"; }
export function stats(cid) {
  const c = D.settings.cut, t = today(), from = addD(t, -365), cl: any = client(cid) || {};
  const all = VG().filter(g => g.clientId === cid && g.status !== "cancelled");
  const gs = all.filter(g => counts(g) && g.date >= from);
  const n = gs.length, total = gs.reduce((s, g) => s + takeHome(g), 0), avg = n ? total / n : 0;
  const past = gs.filter(g => g.date <= t).reduce((s, g) => s + takeHome(g), 0);
  // A client is as good as their best gig in the last 12 months: one gig at a tier's amount puts them there (v0.31;
  // it was the 12-month average before). Diamond: one gig at the diamond amount, or 3 gold gigs, or picked by hand.
  const best = gs.reduce((m, g) => Math.max(m, takeHome(g)), 0), base = n ? gigTier(best) : null, steady = false;
  let tier = base;
  const golds = gs.filter(g => takeHome(g) >= c.gold).length, big = gs.some(g => takeHome(g) >= c.diamondGig);
  if (big || golds >= 3 || cl.diamond) tier = "diamond";
  if (!tiersOn()) tier = null;
  const pastAll = all.filter(g => g.date < t && g.status !== "inquiry").map(g => g.date).sort();
  const nextAll = all.filter(g => g.date >= t).map(g => g.date).sort();
  const yr = t.slice(0, 4), m30 = addD(t, -30);
  const d30 = all.filter(g => counts(g) && g.date > m30 && g.date <= t).reduce((a, g) => a + (+g.pay || 0), 0);
  const ytd = all.filter(g => counts(g) && g.date.slice(0, 4) === yr && g.date <= t).reduce((a, g) => a + (+g.pay || 0), 0);
  const owe = all.reduce((a, g) => a + owed(g), 0), earned = all.filter(g => counts(g) && g.date <= t).reduce((a, g) => a + takeHome(g), 0);
  const venues = new Set(all.map(g => g.venueId).filter(Boolean)).size;
  const played = gs.filter(g => g.date <= t).length, upcoming = all.filter(g => g.date > t && g.status !== "inquiry").length;
  return { n, played, upcoming, d30, ytd, owe, earned, venues, total, avg, best, perMonth: past / 12, base, tier, steady, golds, big, manual: !!cl.diamond, last: pastAll[pastAll.length - 1], next: nextAll[0], countAll: all.length };
}
export const tierOf = cid => cid ? stats(cid).tier : null;
export function venueTier(vid) {
  const c = D.settings.cut, from = addD(today(), -365), gs = VG().filter(g => g.venueId === vid && counts(g) && g.date >= from);
  if (!gs.length || !tiersOn()) return null;
  // Same rule as clients: the best gig there in 12 months; diamond = one gig at the diamond amount or 3 gold gigs.
  if (gs.some(g => takeHome(g) >= c.diamondGig) || gs.filter(g => takeHome(g) >= c.gold).length >= 3) return "diamond";
  return gigTier(gs.reduce((m, g) => Math.max(m, takeHome(g)), 0));
}
