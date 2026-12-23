// What gigging costs: getting there, gear, marketing, everything else. No screens in here.
// D.expenses = [{ id, cat: "travel"|"mkt"|"other", sub, name, amount, date, gigId?, note }]
// D.gear     = [{ id, name, kind: "inst"|"sound"|"misc", price, date (blank = a while ago), bag, note }]
// D.settings.travel = how you normally get to gigs; D.settings.car = { year, make, model, mpg, gas ($ a gallon) }
// g.trip = { drove?, miles? (there and back), fare? }: only what's different on that gig. Everything else is worked out.
import type { Gig } from "./types";
import { D, addressOf, gig } from "./state";
import { today } from "./dates";
import { counts } from "./money";

export const TRAVEL = [["drive", "I drive"], ["carpool", "I ride with someone"], ["ride", "Uber, taxi or bus"], ["mix", "It depends"]];
export const GEAR = [["inst", "Instruments"], ["sound", "Sound equipment"], ["misc", "Miscellaneous"]];
export const MKT = [["ads", "Advertising"], ["web", "Website and online"], ["print", "Cards, banners and flyers"], ["mkt", "Something else"]];
export const ECATS = [["gear", "Gear"], ["travel", "Vehicle and travel"], ["mkt", "Marketing"], ["other", "Everything else"]];
// The IRS business mileage rate, by the day you drove. New year (or a change mid-year, like July 2026) = a new line.
export const MILE_RATES: [string, number][] = [["2025-01-01", 0.70], ["2026-01-01", 0.725], ["2026-07-01", 0.76]];
export const mileRate = (date: string) => { let r = MILE_RATES[0][1]; MILE_RATES.forEach(([from, v]) => { if (date >= from) r = v; }); return r; };
export const USUAL_GAS = 3.5;
const n = (v: any) => +v || 0;

// Miles there and back from the map, if they've been looked up. null = not known (no address, or not looked up yet).
export const mapMiles = (g: Gig): number | null => { const to = addressOf(g), home = D.settings.home, d = to && home && ((D as any).drive || {})[home + "|" + to]; return d && d.mi != null ? Math.round(d.mi * 2) : null; };
export function tripOf(g: Gig) {
  const t = (g as any).trip || {}, how = D.settings.travel, car = D.settings.car || {};
  const drove: boolean | null = t.drove != null ? t.drove : how === "drive" ? true : how && how !== "mix" ? false : null;
  const own = t.miles != null && t.miles !== "", miles = own ? n(t.miles) : mapMiles(g);
  const mpg = n(car.mpg), gas = drove && miles && mpg ? Math.round(miles / mpg * (n(car.gas) || USUAL_GAS) * 100) / 100 : 0;
  return { drove, miles: drove ? miles : null, own, gas, fare: drove === false ? n(t.fare) : 0, tax: drove && miles ? Math.round(miles * mileRate(g.date) * 100) / 100 : 0 };
}
// The gigs that have happened: only those cost you a drive.
const played = (g: Gig) => counts(g) && g.date <= today();
export const gigExpenses = (g: Gig): any[] => ((D as any).expenses || []).filter((x: any) => x.gigId === g.id);
export const gigCost = (g: Gig) => { const t = tripOf(g); return Math.round((t.gas + t.fare + gigExpenses(g).reduce((a, x) => a + n(x.amount), 0)) * 100) / 100; };

// Every cost between two days, newest first: { cat, sub, name, amount, date, gigId?, id?, est? }. est = worked out, not typed in.
export function costRows(from: string, to: string) {
  const d: any = D, inn = (x: string) => !!x && x >= from && x <= to, out: any[] = [];
  (d.expenses || []).filter(x => inn(x.date) && n(x.amount)).forEach(x => out.push({ ...x, amount: n(x.amount), kind: "item" }));
  (d.gear || []).filter(x => inn(x.date) && n(x.price)).forEach(x => out.push({ cat: "gear", sub: x.kind, name: x.name, amount: n(x.price), date: x.date, id: x.id, kind: "gear" }));
  d.gigs.filter(g => inn(g.date) && played(g)).forEach(g => {
    const t = tripOf(g);
    if (t.gas) out.push({ cat: "travel", sub: "gas", name: "Gas", amount: t.gas, date: g.date, gigId: g.id, est: true, kind: "trip" });
    if (t.fare) out.push({ cat: "travel", sub: "fare", name: "Ride", amount: t.fare, date: g.date, gigId: g.id, kind: "trip" });
  });
  return out.sort((a, b) => b.date.localeCompare(a.date));
}
export const costSum = (rows: any[]) => Math.round(rows.reduce((a, x) => a + x.amount, 0) * 100) / 100;
// A year's driving: miles, what they're worth at the IRS rate, and the gigs we couldn't work out (no address, or not looked up).
export function mileage(year: string) {
  const gs = D.gigs.filter(g => g.date.slice(0, 4) === year && played(g)), rows = gs.map(g => ({ g, t: tripOf(g) })).filter(x => x.t.drove);
  const known = rows.filter(x => x.t.miles);
  return { rows: known.sort((a, b) => b.g.date.localeCompare(a.g.date)), miles: known.reduce((a, x) => a + (x.t.miles || 0), 0), tax: Math.round(known.reduce((a, x) => a + x.t.tax, 0) * 100) / 100,
    noAddress: rows.filter(x => !x.t.miles && !x.t.own && !addressOf(x.g)).map(x => x.g), waiting: rows.filter(x => !x.t.miles && !x.t.own && addressOf(x.g)).map(x => x.g) };
}
export const bagsOf = (): string[] => [...new Set<string>(((D as any).gear || []).map(x => x.bag).filter(Boolean))].sort((a, b) => a.localeCompare(b));
export const expGig = (x: any) => x.gigId ? gig(x.gigId) : undefined;
