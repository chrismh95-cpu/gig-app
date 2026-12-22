// Invoices and getting paid: gig numbers, payment terms (you → client → linked → gig), due dates.
import type { Data, Gig } from "./types";
import { D, band, client } from "./state";
import { addD, today } from "./dates";
import { linkOf } from "./links";

// Every gig gets a permanent number (it's also its invoice number). Old gigs are numbered oldest first; new ones get
// the next number when they're saved. A copied number (a repeat, a duplicate) is replaced so no two gigs share one.
export function numberGigs(d: Data) {
  const s = d.settings || (d.settings = {} as any), seen = new Set();
  d.gigs.forEach(g => { if (g.no && seen.has(g.no)) delete g.no; else if (g.no) seen.add(g.no); });
  let n = Math.max(+s.nextNo || 1, ...d.gigs.map(g => (+g.no || 0) + 1));
  d.gigs.filter(g => !g.no).sort((a, b) => (a.date + (a.start || "")).localeCompare(b.date + (b.start || ""))).forEach(g => g.no = n++);
  s.nextNo = n;
}
// Clients who pay without an invoice from you (they run their own system): after the gig it's "awaiting payment".
export function autoInvoice(d: Data) {
  const t = today();
  d.gigs.forEach(g => {
    const c = (d.clients || []).find(x => x.id === g.clientId);
    if (c && c.autoInvoice && g.status === "booked" && g.date < t && !(g.invoice && g.invoice.sentAt)) { g.invoice = { ...(g.invoice || {}), sentAt: g.date, terms: g.terms != null && g.terms !== "" ? +g.terms : c.terms != null && c.terms !== "" ? +c.terms : +d.settings.terms || 0, auto: true }; g.status = "invoiced"; }
  });
}
export const TERMS = [[0, "On receipt"], [7, "In 7 days"], [14, "In 14 days"], [30, "In 30 days"], [45, "In 45 days"], [60, "In 60 days"]];
// Payment terms: the gig's own if set, otherwise your usual (More).
export const lockedTerms = (g: Gig) => g.terms != null && g.terms !== "";
// What a gig would follow if it didn't lock its own: the client's terms, else your usual.
export const inhTerms = (g: Gig) => { const l = linkOf(g); if (l && l.d.terms != null && l.d.terms !== "") return { n: +l.d.terms, from: "its linked gigs" }; const c = client(g.clientId); return c && c.terms != null && c.terms !== "" ? { n: +c.terms, from: c.name } : { n: +D.settings.terms || 0, from: "your usual" }; };
export const termsOf = (g: Gig) => lockedTerms(g) ? +g.terms : inhTerms(g).n;
export const termsTxt = n => n ? "in " + n + " days" : "on receipt";
// A sent invoice keeps the terms printed on it; auto / outside-the-app ones follow the gig's current terms.
export const dueDate = (g: Gig) => g.invoice && g.invoice.sentAt ? addD(g.invoice.sentAt, g.invoice.auto || g.invoice.manual ? termsOf(g) : +g.invoice.terms || 0) : g.date;
export const isLate = (g: Gig) => g.status === "invoiced" && dueDate(g) < today();
// A gig with anything locked to it (its own value, not the client's) shows a small lock wherever it's listed.
export const isLocked = (g: Gig) => lockedTerms(g) || !!g.splitLock || !!(g.locks && Object.keys(g.locks).length);
// Names you invoice as: solo name from More, plus each band's "invoices go out as".
export const fromNames = () => [...new Set([D.settings.business, ...D.bands.map(b => b.invoiceAs || b.name), D.settings.name].filter(Boolean))];
export const defaultFrom = (g: Gig) => { const b = band(g.act); return b ? (b.invoiceAs || b.name) : (D.settings.business || D.settings.name); };
export const invTotal = v => v.items.reduce((a, x) => a + (+x.qty || 0) * (+x.rate || 0), 0);
