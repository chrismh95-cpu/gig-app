// Upgrading old saved data (and old backups) to today's shape.
import type { Data } from "../logic/types";
import { uid } from "../logic/state";
import { cleanData } from "./clean";
import { autoInvoice, numberGigs } from "../logic/invoices";

// Brings older saved data up to date. Safe to run every time.
export function migrate(d) {
  cleanData(d);
  if (!d.venues) {
    d.venues = []; const by = {};
    d.gigs.forEach(g => {
      if (!g.venue || g.venueId) return;
      let v = by[g.venue.toLowerCase()];
      if (!v) { v = newVenue({ name: g.venue, address: g.address || "" }); by[g.venue.toLowerCase()] = v; d.venues.push(v); }
      g.venueId = v.id; if (!v.address && g.address) v.address = g.address;
    });
  }
  // v0.37: a gig always has one of five statuses. "On hold" is gone (it becomes an inquiry: still to lock in); anything
  // missing or unknown becomes Booked.
  d.gigs.forEach(g => { if (g.status === "hold") g.status = "inquiry"; else if (!["inquiry", "booked", "invoiced", "paid", "cancelled"].includes(g.status)) g.status = "booked"; });
  d.gigs.forEach(g => { if (g.venueId === undefined) g.venueId = ""; if (g.roomId === undefined) g.roomId = ""; if (!g.payouts) g.payouts = []; });
  if (d.settings && d.settings.home === undefined) d.settings.home = "";
  if (!d.cal) d.cal = { seen: {}, skipWords: ["meeting", "zoom", "dentist", "doctor"], skipAllDay: true, lastAct: "solo" };
  if (d.cal.feedAll === undefined) d.cal.feedAll = false;
  if (!d.templates) d.templates = [];
  if (!d.cal.aiGroups) d.cal.aiGroups = {};
  if (!d.cal.gigWords) d.cal.gigWords = ["wedding", "ceremony", "reception", "retirement", "birthday", "banquet", "gala", "party"];
  (d.bands || []).forEach(b => { if (!b.invoiceAs) b.invoiceAs = b.name; if (!b.rules) b.rules = []; });
  if (!d.dismissed) d.dismissed = {};
  if (!d.links) d.links = [];
  if (!d.expenses) d.expenses = [];
  if (!d.campaigns) d.campaigns = [];
  if (!d.gear) d.gear = [];
  // v0.49: "Accounts payable" read like a bill to pay. The tag is "Invoicing" now.
  const tagFix = (l: any) => Array.isArray(l) ? [...new Set(l.map(t => t === "Accounts payable" ? "Invoicing" : t))] : l;
  if (d.settings) d.settings.tags = tagFix(d.settings.tags);
  [...(d.clients || []), ...(d.venues || [])].forEach(o => (o.contacts || []).forEach(k => { if (k.tags) k.tags = tagFix(k.tags); }));
  if (d.settings && !d.settings.dismissReasons) d.settings.dismissReasons = ["Seasonal client", "Handled it outside the app", "Not worth chasing", "Not now"];
  (d.clients || []).forEach(c => { if (c.autoInvoice === undefined) c.autoInvoice = false; });
  // v0.11: new tier cutoffs on your take-home (bronze to $200, silver to $350, gold above, diamond = one gig over $1,000).
  // v0.14: Christopher's cutoffs: silver over $225, gold over $500, diamond = a gig with a take-home over $750.
  if (d.settings && d.settings.cut && (d.settings.cut.v || 0) < 3) Object.assign(d.settings.cut, { silver: 225, gold: 500, diamondGig: 750, v: 3 });
  // v0.31: silver from $250, gold from $500, diamond = a gig from $1,000 (or 3 gold gigs, or by hand). "From" = that amount counts.
  if (d.settings && d.settings.cut && (d.settings.cut.v || 0) < 4) Object.assign(d.settings.cut, { silver: 250, gold: 500, diamondGig: 1000, v: 4 });
  // v0.11: contacts can have several phones and emails; emails marked for invoices get every quick invoice.
  [...(d.clients || []), ...(d.venues || [])].forEach(o => (o.contacts || []).forEach(k => {
    if (!k.phones) k.phones = k.phone ? [k.phone] : [];
    if (!k.emails) k.emails = k.email ? [k.email] : [];
    if (!k.invEmails) k.invEmails = [];
  }));
  // v0.18: payment terms pass down from the client. A gig's own terms that just repeat your usual aren't a lock.
  if (d.settings && !d.settings.lockV) { d.gigs.forEach(g => { if (g.terms != null && (g.terms === "" || +g.terms === +d.settings.terms)) delete g.terms; }); d.settings.lockV = 1; }
  // v0.34: Needs you asks about a blank client or venue. Blanks on gigs you'd already filled in were a choice ("No client"), so they start as "stop asking".
  if (d.settings && !d.settings.skipV) { d.gigs.forEach((g: any) => { if (g.needsInfo) return; ["client", "venue"].forEach(k => { if (!g[k + "Id"]) g.skip = { ...(g.skip || {}), [k]: true }; }); }); d.settings.skipV = 1; }
  // v0.58: Drummer Mode leaves things out for real. A pick made before that was made under "for now both show everything",
  // so it starts as Manager Mode: what that phone has been showing all along. Drummer Mode is one tap away in More, What I track.
  if (d.settings && !d.settings.modeV) { if (d.settings.level === "simple") d.settings.level = "advanced"; d.settings.modeV = 1; }
  // v0.42: "with a band" and "more than one" became the levels they were closest to.
  if (d.settings && ["band", "mix"].includes(d.settings.plays)) d.settings.plays = "leader";
  numberGigs(d);
  autoInvoice(d);
  return d;
}
export const newVenue = x => ({ id: "v_" + uid(), name: "", address: "", city: "", rooms: [], contacts: [], pa: "", paNote: "", power: "", stage: "", loadIn: "", notes: "", ...x });
export const newTpl = x => ({ id: "t_" + uid(), name: "", title: "", match: "", clientId: "", venueId: "", roomId: "", act: "solo", lineupId: "", loadIn: "", start: "19:00", end: "22:00", pay: 0, payouts: [], notes: "", ...x });
