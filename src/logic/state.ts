// The saved data (one object, D) and the lookups everything else uses to find things in it.
import type { Data, Gig } from "./types";
import { addD, today } from "./dates";

export let D: Data;
export const getData = () => D;
export function setData(d: Data) { D = d; RECU = null; }
export function resetRecU() { RECU = null; }

export const uid = () => Math.random().toString(36).slice(2, 9);
export const client = (id: string) => D.clients.find(c => c.id === id);
export const gig = (id: string) => D.gigs.find(g => g.id === id);
export const mus = (id: string) => D.musicians.find(m => m.id === id);
export const band = (id: string) => D.bands.find(b => b.id === id);
export const venue = (id: string) => D.venues.find(v => v.id === id);
export const room = (g: Gig) => { const v = venue(g.venueId); return v && v.rooms.find(r => r.id === g.roomId); };
export const venueLabel = (g: Gig) => { const v = venue(g.venueId), r = room(g); return v ? v.name + (r ? " · " + r.name : "") : (g.venue || ""); };
export const addressOf = (g: Gig) => (venue(g.venueId) || {}).address || g.address || "";
export const actName = (g: Gig) => g.act === "solo" ? "Solo" : (band(g.act) || {}).name || "";
export const lineup = (g: Gig) => { const b = band(g.act); return b && b.lineups.find(l => l.id === g.lineupId); };
// Repeating gigs (a weekly residency) more than 90 days out stay in the data but are hidden everywhere:
// you know about them. One-off gigs show as far ahead as they exist.
let RECU: Set<string> | null = null;
export function recUids() { if (RECU) return RECU; const n = {}; D.gigs.forEach(g => { if (g.calKey) { const u = g.calKey.slice(0, g.calKey.lastIndexOf("|")); n[u] = (n[u] || 0) + 1; } }); RECU = new Set(Object.keys(n).filter(u => n[u] > 1)); return RECU; }
export const repeating = (g: Gig) => !!g.seriesId || !!g.calKey && recUids().has(g.calKey.slice(0, g.calKey.lastIndexOf("|")));
export const vis = (g: Gig) => !(g.date > addD(today(), 90) && repeating(g));
export const VG = () => D.gigs.filter(vis);
