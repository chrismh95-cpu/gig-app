// How much of the app you want to see. Two modes, picked in the startup wizard and changeable in Settings.
// Still a plan (Dec 22): the app shows everything in both modes while it's being built. The one thing that already listens
// is the startup wizard, which asks fewer questions in Drummer Mode. When the modes get trimmed for real, screens ask
// inMode("venues") and this table is the only place that decides.
import { D } from "./state";

export const LEVELS = [["simple", "Drummer Mode"], ["advanced", "Manager Mode"]];
export const PLAYS = [["solo", "Solo"], ["band", "With a band or duo"], ["hired", "Whoever calls me"], ["mix", "More than one of these"]];
// feature: is it part of Drummer Mode? (Manager Mode has everything.)
export const FEATURES: Record<string, boolean> = { gigs: true, clients: true, pay: true, calendar: true, coach: true, venues: false, splits: false, invoices: false, tiers: false, marketing: false };
export const inMode = (k: string) => D.settings.level !== "simple" || !!FEATURES[k];
export const playsInBand = () => D.settings.plays !== "solo";
