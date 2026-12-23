// Marketing rules: when to check in with a client (campaigns), who your best clients are, and who sent you whom.
// A campaign is only a reminder. The app never texts or emails anyone.
// D.campaigns = [{ id, name, clientIds, kind, days, month, off, say, at }]
//   kind "quiet" = nothing booked ahead and nothing for `days` days · "every" = every `days` days, booked or not ·
//        "year" = once a year, when `month` (0-11) comes around · "never" = leave them alone.
//   off = months (0-11) with no reminders: a patio in winter. Whatever comes due then waits until they're over.
//   say = what the Text button starts you off with. at = the day it was made (the clock for a client with no gigs yet).
// Who wins: a client follows their own campaign if they're in one (never more than one), otherwise the default.
// D.settings.camp = what you changed about the default. client.reached = the last day you said you got in touch.
import { D, VG, client } from "./state";
import { addD, diff, today } from "./dates";
import { counts, takeHome } from "./money";
import { stats } from "./tiers";

export const CAMP_USUAL = { days: 60, min: 5, off: [] as number[], on: true };
export const campDefault = (): any => ({ id: "", name: "Steady clients", kind: "quiet", ...CAMP_USUAL, ...(D.settings.camp || {}) });
export const campaign = (id: string) => (D.campaigns || []).find((x: any) => x.id === id);
export const ownCamp = (cid: string) => (D.campaigns || []).find((x: any) => (x.clientIds || []).includes(cid));
export const campOf = (cid: string) => ownCamp(cid) || campDefault();
const monthOf = (d: string) => +d.slice(5, 7) - 1;
const later = (a?: string, b?: string) => (a || "") > (b || "") ? a || "" : b || "";

// Is it time to check in? null = no. since = how long it's been (a date), key = what dismissing it remembers.
export function campDue(cid: string, s: any = stats(cid), t = today()): null | { camp: any; since: string; key: string } {
  const c = client(cid), x = campOf(cid), own = !!x.id; if (!c || x.kind === "never" || (!own && !x.on) || (x.off || []).includes(monthOf(t))) return null;
  if (x.kind === "year") {
    const m = `${t.slice(0, 4)}-${String((+x.month || 0) + 1).padStart(2, "0")}-01`;
    // It stays up for that month and the next one (a December one runs into January).
    const from = t >= m ? m : `${+t.slice(0, 4) - 1}${m.slice(4)}`;
    if (diff(t, from) > 60 || (c.reached || "") >= from) return null;
    return { camp: x, since: from, key: `check:${cid}:y${from.slice(0, 4)}` };
  }
  if (!own && (s.n < x.min || !s.last)) return null;
  if (x.kind === "quiet" && s.next) return null;
  const since = later(later(s.last, c.reached), s.last || c.reached ? "" : x.at); if (!since || diff(t, since) <= x.days) return null;
  // On a schedule, dismissing one skips only that turn.
  return { camp: x, since, key: `check:${cid}:${since}` + (x.kind === "every" ? "e" + Math.floor(diff(t, since) / x.days) : "") };
}
// Into one campaign, out of any other.
export function campPut(x: any, ids: string[]) {
  (D.campaigns || []).forEach((o: any) => { if (o !== x) o.clientIds = (o.clientIds || []).filter((i: string) => !ids.includes(i)); });
  x.clientIds = [...new Set(ids)];
}
// Your best clients of the last 12 months, best first: diamond and gold, by the same rule as the tiers (worked out even
// with tiers switched off). sum = your take-home from them over those months.
export function premium() {
  const g = D.settings.cut.gold;
  return D.clients.map(c => { const s = stats(c.id), tier = s.big || s.golds >= 3 || s.manual ? "diamond" : s.n && s.best >= g ? "gold" : ""; return { c, tier, sum: Math.round(s.perMonth * 12) }; })
    .filter(x => x.tier).sort((a, b) => b.sum - a.sum || a.c.name.localeCompare(b.c.name));
}
// ---- Where clients come from ----
// client.lead = the source by name; client.leadId = the client who sent them (then lead is "Referral").
export const leadName = (c: any) => { const by = c.leadId && client(c.leadId); return by ? `${by.name} sent them` : c.lead || ""; };
export const leadKey = (c: any) => c.leadId && client(c.leadId) ? "c:" + c.leadId : c.lead || "";
export const sentBy = (cid: string) => D.clients.filter(c => c.leadId === cid && c.id !== cid);
export function sentGigs(cid: string) { const ids = new Set(sentBy(cid).map(c => c.id)); return VG().filter(g => ids.has(g.clientId || "") && g.status !== "cancelled"); }
export const earnedSoFar = (gs: any[]) => { const t = today(); return Math.round(gs.filter(g => counts(g) && g.date <= t).reduce((a, g) => a + takeHome(g), 0)); };
export function leadSources() {
  const by: Record<string, { k: string; n: number; sum: number }> = {}; let blank = 0;
  (D.settings.leads || []).forEach((k: string) => by[k] = { k, n: 0, sum: 0 });
  D.clients.forEach(c => { const k = leadKey(c); if (!k) return void blank++; const x = by[k] = by[k] || { k, n: 0, sum: 0 }; x.n++; x.sum += stats(c.id).perMonth * 12; });
  return { blank, rows: Object.values(by).sort((a, b) => b.sum - a.sum || b.n - a.n || a.k.localeCompare(b.k)) };
}
// A deleted client: out of their campaign, and nobody was sent by them any more (they stay a referral).
export function forgetClient(cid: string) {
  (D.campaigns || []).forEach((x: any) => x.clientIds = (x.clientIds || []).filter((i: string) => i !== cid));
  D.clients.forEach(c => { if (c.leadId === cid) delete c.leadId; });
}
