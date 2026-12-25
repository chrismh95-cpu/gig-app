// Money rules: payouts, band splits, tips and estimates, take-home, what's owed.
import type { Gig, Payout } from "./types";
import { D, band, lineup, mus } from "./state";
import { today } from "./dates";
import { linkOf } from "./links";
import { termsOf } from "./invoices";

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
// A new gig saved as Paid or Invoiced gets what tapping that status on its page does: a payment for the gig pay (dated the
// gig day, or today for a gig still to come), or the invoiced mark. Without it the money never showed under "Came in".
export function settleNew(g: Gig) {
  const t = today(), day = g.date < t ? g.date : t;
  if (g.status === "paid" && +g.pay > 0 && !paidTotal(g)) g.payments = [{ amount: +g.pay, method: "Other", date: day, note: "Marked paid" }];
  if (g.status === "invoiced" && !(g.invoice && g.invoice.sentAt)) g.invoice = { ...(g.invoice || {}), sentAt: day, terms: termsOf(g), manual: true };
}
export const counts = (g: Gig) => ["booked", "invoiced", "paid"].includes(g.status);
// band.rules: [{ id, min, max, top: [{ who, amount | pct, whole? }], rest: "even" | { musicianId: pct } }]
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
// "The rest" by percent, for whoever played this gig. Returns each sharer's part of the rest (0 to 1).
//  - The people the percents name are exactly the ones who played: the percents are used as typed.
//  - Anyone else (another lineup, a sub, someone out): nobody who didn't play gets any of the rest. Whoever played and isn't
//    named gets an even share. The named ones split what's left after that in proportion to their percents.
//  - A typed 0 is no share. Neither is having a rate of your own off the top (`own`) and no percent here. Every percent
//    belongs to someone who didn't play: split evenly.
function restParts(rest: Record<string, any>, members: string[], own: Set<string>) {
  const pct = (m: string) => +rest[m] || 0, o: Record<string, number> = {}, paid = Object.keys(rest).filter(m => pct(m) > 0);
  if (paid.every(m => members.includes(m)) && members.every(m => m in rest || own.has(m))) { paid.forEach(m => o[m] = pct(m) / 100); return o; }
  const sh = members.filter(m => pct(m) > 0 || !(m in rest) && !own.has(m)), un = sh.filter(m => !(m in rest)), sum = sh.reduce((a, m) => a + pct(m), 0);
  sh.forEach(m => o[m] = m in rest ? (1 - un.length / sh.length) * pct(m) / sum : 1 / sh.length);   // in the lineup's order, like every other split
  return o;
}
// Who gets what out of one gig's pay: `members` = who played it. First the people paid off the top (`r.top`: sound, special
// rates), then the rest: evenly among whoever played, or by percent (restParts). A top entry marked `whole` is a bandmate
// whose flat rate is their whole pay: they don't share in the rest. `asWas` = by percent the way it was before v0.62 (the
// percents as typed, whoever played): only for the one last look at played gigs the first time this version opens them.
export function splitBy(b, pay, members, asWas = false) {
  const r = ruleFor(b, pay) || { top: [], rest: "even" }, out: Record<string, number> = {}, add = (k: string, a: number) => { out[k] = (out[k] || 0) + a; };
  let left = pay;
  (r.top || []).forEach(t => { const a = t.pct ? pay * t.pct / 100 : +t.amount || 0; add(topKey(t), a); left -= a; });
  left = Math.max(0, left);
  const whole = new Set<string>((r.top || []).filter(t => t.whole && t.who).map(t => t.who));
  if (!r.rest || r.rest === "even") { const sh = members.filter(m => !whole.has(m)); sh.forEach(m => add(m, left / sh.length)); }
  else if (asWas) Object.entries(r.rest).forEach(([m, p]) => add(m, left * (+p || 0) / 100));
  else Object.entries(restParts(r.rest, members, new Set<string>((r.top || []).map(t => t.who).filter(Boolean)))).forEach(([m, f]) => add(m, left * f));
  Object.keys(out).forEach(k => out[k] = Math.round(out[k] * 100) / 100);
  return out;
}
// ---- A gig's split is its own once it's played (Christopher, Dec 25: gig data is local, not global) ----
// A gig still to come follows its band: change a lineup or a split rule and its payouts follow (the screens ask first).
// A gig that's been played (dated before today) keeps the split it has. It's only worked out again when that gig itself
// changes: its pay, who played, its lineup. `g.splitOf` remembers which of those the split it has was worked out from.
// Never followed: a split saved by hand on that gig (locked), "It's complicated", or one waiting in the later pile.
export const follows = (g: Gig) => !!band(g.act) && !g.splitLock && !g.cx && g.later !== "split";
const splitKey = (g: Gig) => [+g.pay || 0, g.act, g.lineupId || ""].join("|");
// Runs on load, on every save and after a pull. The first time this version sees your data (no `settings.splitKeep` yet),
// played gigs are worked out one last time exactly the way the version before did, so nothing moves; from then on they're kept.
export function syncSplits() {
  const s: any = D.settings || ((D as any).settings = {}), t = today(), first = !s.splitKeep;
  D.gigs.forEach(g => {
    // Not following (any more): a gig still to come that went Solo drops the rows its band's rules made. A played one is left alone.
    if (!follows(g)) { if (g.splitOf != null && g.date >= t && !band(g.act) && !g.cx) g.payouts = (g.payouts || []).filter(p => !p.rule); delete g.splitOf; return; }
    const k = splitKey(g);
    if (g.date >= t || g.splitOf !== k) g.payouts = rulePayouts(g, undefined, first && g.date < t && g.splitOf == null) || [];
    g.splitOf = k;
  });
  s.splitKeep = 1;
}
// One gig, right after you changed its pay, who's playing or its lineup by hand (played or not): its split follows its band
// as it is now. A gig switched to Solo drops the rows the band's rules had made; rows you typed stay.
export function resplit(g: Gig) {
  if (follows(g)) { g.payouts = rulePayouts(g) || []; g.splitOf = splitKey(g); }
  else { if (!band(g.act) && !g.cx) g.payouts = (g.payouts || []).filter(p => !p.rule); delete g.splitOf; }
}
// A played gig is about to lose what its split was worked out from (its lineup, its band, someone in it). From here on the
// split it has is its own: the rows stay as they are, by name, and no rule touches them again (on a band gig it shows as locked).
export function ownSplit(g: Gig) { g.payouts = (g.payouts || []).map(({ rule, ...p }) => p); delete g.splitOf; if (band(g.act) && !g.cx) g.splitLock = true; }
// What you pay others on a band gig, from the band's rules. Your share is what's left (take-home).
// `b` = the band as it would be (a what-if); `gone` = a musician about to be deleted (their name reads "Someone" after).
export function rulePayouts(g: Gig, b = band(g.act), asWas = false, gone = "") {
  if (!b || !(+g.pay)) return null;
  const lu = b.lineups.find(l => l.id === g.lineupId) || b.lineups[0], members = lu && lu.members.length ? lu.members : ["me"];
  return Object.entries(splitBy(b, +g.pay, members, asWas)).filter(([m, a]) => !(mus(m) || {}).me && a > 0).map(([m, a]) => ({ name: m === gone ? "Someone" : topName(m), amount: a, rule: true }));
}
// Before a lineup or a split rule is saved, or a musician deleted: the gigs still to come whose split would come out
// different if these bands were the way `as` has them. The screens ask before they save when this isn't empty.
const paySig = (g: Gig, ps) => JSON.stringify((ps || []).map(p => [p.name, Math.round(payoutAmt(g, p) * 100)]).sort());
export function splitMoves(as: any[], gone = "") {
  const t = today();
  return D.gigs.filter(g => { const nb = as.find(b => b.id === g.act); return !!nb && follows(g) && g.date >= t && g.status !== "cancelled" && paySig(g, rulePayouts(g)) !== paySig(g, rulePayouts(g, nb, false, gone)); });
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
