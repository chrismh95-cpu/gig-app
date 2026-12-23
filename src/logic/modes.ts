// How much of the app you want to see. Two modes, picked in the startup wizard and changeable in Settings.
// Still a plan (Dec 22): the app shows everything in both modes while it's being built. The one thing that already listens
// is the startup wizard, which asks fewer questions in Drummer Mode. When the modes get trimmed for real, screens ask
// inMode("venues") and this table is the only place that decides.
import { D } from "./state";

export const LEVELS = [["simple", "Drummer Mode"], ["advanced", "Manager Mode"]];
// How you play, smallest job to biggest. Each one includes the ones before it. It never hides anything: it only decides
// which tips Picky gives you (src/data/guide.ts).
export const PLAYS = [["hired", "Hired gun, in somebody's band"], ["solo", "Solo act"], ["leader", "Band leader"], ["manager", "Manager or booking agent"]];
export const playTier = () => PLAYS.findIndex(p => p[0] === D.settings.plays);
// feature: is it part of Drummer Mode? (Manager Mode has everything.)
export const FEATURES: Record<string, boolean> = { gigs: true, clients: true, pay: true, calendar: true, coach: true, venues: false, splits: false, invoices: false, tiers: false, marketing: false };
export const inMode = (k: string) => D.settings.level !== "simple" || !!FEATURES[k];
