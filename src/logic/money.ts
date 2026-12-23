// Money rules: payouts, band splits, tips and estimates, take-home, what's owed.
import type { Gig, Payout } from "./types";
import { D, band, lineup, mus } from "./state";
import { today } from "./dates";
import { linkOf } from "./links";

export const payoutAmt = (g: Gig, p: Payout) => p.pct ? Math.round((+g.pay || 0) * p.pct) / 100 : (+p.amount || 0);
export const payoutTotal = (g: Gig) => (g.payouts || []).reduce((a, p) => a + payoutAmt(g, p), 0);
// Your take-home = gig pay minus what you pay others, plus your share of the tips.
// Band tip jar: the whole pool, split evenly between everyone who played (you included).
export const jarN = (g: Gig) => +g.poolN || (lineup(g) ? lineup(g).members.length : (g.payouts || []).length + 1) || 1;
export const jarShare = (g: Gig) => g.pool ? Math.round((+g.pool / jarN(g)) * 100) / 100 : 0;
// Tips you wrote down count as verified. A played gig with none written down gets an estimate, if you set one:
// its linked gigs' busy-season tips or slow-night floor, else the slow-night number in More.
export function tipEst(g: Gig) {
  if (g.tips != null || g.date >= today() || !counts(g)) return 0;
  const l = linkOf(g), m = +g.date.slice(5, 7);
  if (l) { const r = (l.tipRules || []).find(x => x.months.includes(m)); if (r) return +r.amount || 0; if (+l.tipFloor) return +l.tipFloor; }
  return +D.settings.tipFloor || 0;
}
export const tipsOf = (g: Gig) => g.tips != null ? +g.tips || 0 : tipEst(g);
export const takeHome = (g: Gig) => Math.max(0, (+g.pay || 0) - payoutTotal(g)) + tipsOf(g) + jarShare(g);
export const paidTotal = (g: Gig) => (g.payments || []).reduce((s, p) => s + (+p.amount || 0), 0);
export function owed(g: Gig) {
  if (!["booked", "invoiced"].includes(g.status)) return 0;
  if (g.status === "booked" && g.date >= today()) return 0;
  return Math.max(0, (+g.pay || 0) - paidTotal(g));
}
export const counts = (g: Gig) => ["booked", "invoiced", "paid"].includes(g.status);
// band.rules: [{ id, min, max, top: [{ who, amount | pct }], rest: "even" | { musicianId: pct } }]
// The first rule whose pay range fits the gig wins; a rule with no range is the catch-all. No rules = split evenly.
export const inRange = (r, pay) => (r.min === "" || r.min == null || pay >= +r.min) && (r.max === "" || r.max == null || pay < +r.max);
export const hasRange = r => !(r.min === "" || r.min == null) || !(r.max === "" || r.max == null);
export const ruleFor = (b, pay) => (b.rules || []).find(r => inRange(r, pay));
// Someone paid first who isn't in your people list is just a name (who: "", name: "House Sound"): their key starts with "~".
export const topKey = t => t.who || "~" + (t.name || "Someone");
export const topName = (k: string) => k[0] === "~" ? k.slice(1) : (mus(k) || {} as any).name || "Someone";
// A bandmate's flat rate: below this it's a fee on top of their share, from here up it's their pay (Options › The fine print).
export const FEE_MAX = 100;
export const feeMax = () => +D.settings.feeMax || FEE_MAX;
export const isPay = t => !t.pct && +t.amount >= feeMax();
// Shares of the rest, in percent, that always add up: the ones set by hand stay put, `out` get nothing, everyone else splits what's left evenly.
export function evenOut(ids: string[], pct: Record<string, number>, hand: Set<string>, out: Set<string> = new Set()) {
  const o: Record<string, number> = {}, free = ids.filter(i => !hand.has(i) && !out.has(i));
  ids.forEach(i => o[i] = hand.has(i) ? +pct[i] || 0 : 0);
  let left = Math.max(0, 100 - ids.reduce((a, i) => a + o[i], 0)); const each = Math.floor(left / (free.length || 1));
  free.forEach((i, n) => { o[i] = n === free.length - 1 ? Math.round((left - each * (free.length - 1)) * 100) / 100 : each; });
  // 33, 33, 34 reads better with the odd one first.
  if (free.length > 1) { const a = free[0], z = free[free.length - 1]; [o[a], o[z]] = [o[z], o[a]]; }
  return o;
}
export function splitBy(b, pay, members) {
  const r = ruleFor(b, pay) || { top: [], rest: "even" }, out: Record<string, number> = {};
  let left = pay;
  (r.top || []).forEach(t => { const a = t.pct ? pay * t.pct / 100 : +t.amount || 0, k = topKey(t); out[k] = (out[k] || 0) + a; left -= a; });
  left = Math.max(0, left);
  if (!r.rest || r.rest === "even") members.forEach(m => out[m] = (out[m] || 0) + left / members.length);
  else Object.entries(r.rest).forEach(([m, p]) => out[m] = (out[m] || 0) + left * (+p || 0) / 100);
  Object.keys(out).forEach(k => out[k] = Math.round(out[k] * 100) / 100);
  return out;
}
// Every gig with a band follows the band's split rules (pay, lineup or rules change → payouts follow), unless you saved
// a different split on that gig (locked), it's "It's complicated", or it's waiting in the later pile for its split.
export function syncSplits() { D.gigs.forEach(g => { if (band(g.act) && !g.splitLock && !g.cx && g.later !== "split") g.payouts = rulePayouts(g) || []; }); }
// What you pay others on a group gig, from the group's rules. Your share is what's left (take-home).
export function rulePayouts(g: Gig) {
  const b = band(g.act); if (!b || !(+g.pay)) return null;
  const lu = lineup(g) || b.lineups[0], members = lu && lu.members.length ? lu.members : ["me"];
  return Object.entries(splitBy(b, +g.pay, members)).filter(([m, a]) => !(mus(m) || {}).me && a > 0).map(([m, a]) => ({ name: topName(m), amount: a, rule: true }));
}

// ---- What a gig pays per hour, door to door ----
// Time on the clock = playing + getting set up before + packing out after + the drive there and back.
// Set-up: the gig's own load-in or call time if it has one (the earlier of the two), otherwise your usual (More).
export const USUAL_LOADIN = 60, USUAL_PACKOUT = 30;
const mins = (t: string) => { const [h, m] = String(t).split(":").map(Number); return h * 60 + m; };
const gap = (from: string, to: string) => { let d = mins(to) - mins(from); if (d < 0) d += 1440; return d; };
const usual = (v, d) => v === "" || v == null || isNaN(+v) ? d : Math.max(0, +v);
export function gigMinutes(g: Gig, driveMin?: number | null) {
  if (!g.start || !g.end) return null;                       // no times: can't say
  const s: any = D.settings, play = gap(g.start, g.end) || 0;
  const own = [g.loadIn, g.call].filter(Boolean).map(t => gap(t as string, g.start)).filter(d => d <= 720);
  const before = own.length ? Math.max(...own) : usual(s.loadInMin, USUAL_LOADIN), after = usual(s.packOutMin, USUAL_PACKOUT);
  const drive = driveMin != null && driveMin >= 0 ? Math.round(driveMin) * 2 : 0;
  return { play, before, after, drive, ownBefore: own.length > 0, total: play + before + after + drive };
}
export function hourly(g: Gig, driveMin?: number | null) { const m = gigMinutes(g, driveMin); return m && m.total ? takeHome(g) / (m.total / 60) : null; }
// Several gigs together: all the take-home over all the hours (gigs without times are left out). drive(g) = one-way minutes, if known.
export function hourlyOf(gs: Gig[], drive?: (g: Gig) => number | null | undefined) {
  let money = 0, min = 0, n = 0;
  gs.forEach(g => { const m = gigMinutes(g, drive ? drive(g) : null); if (!m || !m.total) return; money += takeHome(g); min += m.total; n++; });
  return n ? { rate: money / (min / 60), hours: min / 60, n } : null;
}
