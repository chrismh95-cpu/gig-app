// Coach's rules: what's ticked, where you are on the path, what to work on next. The words are in src/data/coach.ts.
// D.coach = { quiz: {gigs, how, kinds, sound, have, goal}, lvl, done: {itemId: date}, skip: {moduleId: date}, at, pack, packX, songs }.
import { D } from "./state";
import { today } from "./dates";
import { CMODS, CSTEPS, CTRACKS, CTOPICS } from "../data/coach";

export const cmod = (id: string) => CMODS.find(m => m.id === id);
export const coach = () => D.coach || (D.coach = { done: {} });
const real = () => D.settings.sample ? [] : D.gigs.filter(g => g.status !== "cancelled" && g.status !== "inquiry");
// Items that tick themselves from what's in the app. Made-up sample gigs don't count.
export const AUTO: Record<string, () => boolean> = {
  clients3: () => !D.settings.sample && D.clients.length >= 3,
  booked: () => real().length > 0,
  played: () => real().some(g => g.date < today() && (g.tips != null || (g.payments || []).length > 0)),
};
export const itemDone = (it: any) => !!((D.coach && D.coach.done || {})[it.id] || (it.auto && AUTO[it.auto]()));
export const modLeft = (m: any) => m.items.filter(i => !itemDone(i)).length;
export const modDone = (m: any) => modLeft(m) === 0;
// "Skip for now": still there, just suggested after everything else.
export const skipped = (m: any) => !!(D.coach && D.coach.skip || {})[m.id] && !modDone(m);
export const quizOf = () => (D.coach && D.coach.quiz) || {};
// Gigs you've really played, for the quiz's first question and for the path.
export const playedN = () => real().filter(g => g.date < today()).length;
export const gigsGuess = () => { const n = playedN(); return n > 100 ? "vet" : n > 12 ? "lots" : n > 0 ? "few" : ""; };
export const levelFrom = (gigs: string) => gigs === "vet" ? "vet" : gigs === "lots" ? "pro" : "new";
// Someone who has played gigs doesn't need "play your first gig": the three steps are crossed off by experience.
export const seasoned = () => ["few", "lots", "vet"].includes(quizOf().gigs) || playedN() > 0;
export const stepDone = (s: any) => CSTEPS.includes(s) && seasoned() || s.mods.every(id => modDone(cmod(id)));
export const placeOf = (id: string): any => [...CSTEPS, ...CTRACKS].find(s => s.mods.includes(id));
const GOAL = { more: ["t1", "t2"], better: ["t4"], craft: ["t3"], first: [] };
const RANK = { new: 0, pro: 1, vet: 2 };
// What to work on, best first: [{ m, why }]. Beginners: the path, in order. Everyone else: what you said you want, what you
// have no system for, what fits your level.
export function nextUp(n = 3) {
  const q = quizOf(), lvl = (D.coach && D.coach.lvl) || levelFrom(q.gigs), have = q.have || [], old = seasoned(), order = [...CSTEPS, ...CTRACKS].flatMap(s => s.mods);
  return CMODS.filter(m => !modDone(m)).map(m => {
    const s = placeOf(m.id), step = CSTEPS.indexOf(s), why: [number, string][] = [];
    if (step >= 0 && !old) why.push([100 - step * 20, `Step ${step + 1}: ${s.t.toLowerCase()}`]);
    if (m.items.some(i => (D.coach && D.coach.done || {})[i.id])) why.push([25, "You already started this one"]);
    if ((GOAL[q.goal] || []).includes(s.id)) why.push([30, { more: "You want more gigs", better: "You want better-paying gigs", craft: "You want to be better on stage" }[q.goal]]);
    if (m.sub === "Live sound" && ["no", "some"].includes(q.sound)) why.push([q.sound === "no" ? 26 : 16, "So you can run your own sound"]);
    if (m.kinds && q.kinds && old && !m.kinds.some(k => q.kinds.includes(k)) && lvl !== "new") why.push([14, `You haven't played a ${m.kinds[0].toLowerCase()} yet`]);
    if (m.sys && q.have && !have.includes(m.sys) && old) why.push([15, "You don't have a system for this yet"]);
    if (m.cat === "lead" && (q.how || []).includes("With my own band")) why.push([12, "You run a band"]);
    let score = why.reduce((a, w) => a + w[0], 0) - Math.abs(RANK[m.lvl] - RANK[lvl]) * 12;
    if (m.sys && have.includes(m.sys)) score -= 40;
    if (step >= 0 && old) score -= 10;
    if (m.cat === "lead" && !(q.how || []).includes("With my own band")) score -= 20;
    if (skipped(m)) score -= 1000;
    why.sort((a, b) => b[0] - a[0]);
    return { m, score, why: why.length ? why[0][1] : "A good fit for your level" };
  }).sort((a, b) => b.score - a.score || order.indexOf(a.m.id) - order.indexOf(b.m.id))
    // On the path: the next ones in order. After that, one from each direction, so it isn't three of the same thing.
    .filter((x, i, l) => !old || l.findIndex(y => placeOf(y.m.id) === placeOf(x.m.id)) === i).slice(0, n).map(({ m, why }) => ({ m, why }));
}
export const topicMods = (id: string) => CMODS.filter(m => m.cat === id).sort((a, b) => RANK[a.lvl] - RANK[b.lvl]);
export const topicOf = (id: string) => CTOPICS.find(t => t.id === id);
// ---- The little calculators ----
// Songs for a gig: playing time ÷ song length, a little less for talking, plus three spares.
export const songsNeeded = (minutes: number, avg: number) => minutes > 0 && avg > 0 ? Math.ceil(minutes * 0.9 / avg) + 3 : 0;
// The least to take: every hour the gig costs you times what an hour is worth, rounded up to the next $5.
export const rateFloor = (playH: number, driveMin: number, perHour: number, loadIn: number, packOut: number, costs = 0) => { const h = playH + (driveMin * 2 + loadIn + packOut) / 60; return { hours: h, floor: Math.ceil((h * perHour + costs) / 5) * 5 }; };
