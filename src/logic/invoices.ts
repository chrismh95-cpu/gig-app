// Invoices and getting paid: gig numbers, payment terms (you → client → linked → gig), due dates.
import type { Data, Gig } from "./types";
import { D, band, client } from "./state";
import { addD, today } from "./dates";
import { LFIELDS, linkOf, linkVal } from "./links";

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
// Payment terms: the gig's own if set, otherwise what it follows (linked gigs, then the client, then your usual in More).
export const lockedTerms = (g: Gig) => g.terms != null && g.terms !== "";
// What a gig would follow if it didn't lock its own: the client's terms, else your usual.
export const inhTerms = (g: Gig) => { const l = linkOf(g); if (l && l.d.terms != null && l.d.terms !== "") return { n: +l.d.terms, from: "its linked gigs", level: "link" }; const c = client(g.clientId); return c && c.terms != null && c.terms !== "" ? { n: +c.terms, from: c.name, level: "client" } : { n: +D.settings.terms || 0, from: "your usual", level: "you" }; };
export const termsOf = (g: Gig) => lockedTerms(g) ? +g.terms : inhTerms(g).n;
export const termsTxt = n => n ? "in " + n + " days" : "on receipt";
// A sent invoice keeps the terms printed on it; auto / outside-the-app ones follow the gig's current terms.
// g.extra = more days you gave them on this gig alone (+30 at a time). Not a payment term: no lock, nothing passes it on.
export const extraDays = (g: Gig) => +g.extra || 0;
export const payDays = (g: Gig) => (g.invoice && g.invoice.sentAt && !g.invoice.auto && !g.invoice.manual ? +g.invoice.terms || 0 : termsOf(g)) + extraDays(g);
export const dueDate = (g: Gig) => g.invoice && g.invoice.sentAt ? addD(g.invoice.sentAt, payDays(g)) : g.date;
export const isLate = (g: Gig) => g.status === "invoiced" && dueDate(g) < today();
// Locks. A lock only shows where a gig goes against a rule from above it: its linked gigs (any linked detail; never
// this gig's own notes) or its client (payment terms). Going against your app-wide usual needs no lock, and a value
// that matches what the gig would follow anyway is never locked.
const sameVal = (a, b) => String(a ?? "") === String(b ?? "");
export const fieldLock = (g: Gig, k: string) => { const l = linkOf(g); return !!(l && g.locks && g.locks[k] && !sameVal(g[k], linkVal(l, g, k))); };
export const termsLock = (g: Gig) => { if (!lockedTerms(g)) return false; const ih = inhTerms(g); return ih.level !== "you" && +g.terms !== ih.n; };
export const isLocked = (g: Gig) => termsLock(g) || !!g.splitLock || LFIELDS.some(k => fieldLock(g, k));
// Drops what isn't really a lock: payment terms equal to what the gig would follow, and linked details that match the
// link again (or belong to a gig that's no longer linked). Runs on load, on every save and after a pull.
export function tidyLocks() {
  D.gigs.forEach(g => {
    if (lockedTerms(g) && +g.terms === inhTerms(g).n) delete g.terms;
    if (!g.locks) return;
    const l = linkOf(g);
    Object.keys(g.locks).forEach(k => { if (!l || sameVal(g[k], linkVal(l, g, k))) delete g.locks[k]; });
    if (!Object.keys(g.locks).length) delete g.locks;
  });
}
// Names you invoice as: solo name from More, plus each band's "invoices go out as".
// What invoices say about you: your profile, unless you've set something different for invoices (D.settings.inv, Money › Invoices ›
// the cog). A blank set there counts: it means leave that line off.
export const invSet = (k: string): string => { const o = D.settings.inv || {}; return o[k] !== undefined ? o[k] : D.settings[k] || ""; };
export const fromNames = () => [...new Set([invSet("business"), ...D.bands.map(b => b.invoiceAs || b.name), D.settings.name].filter(Boolean))];
export const defaultFrom = (g: Gig) => { const b = band(g.act); return b ? (b.invoiceAs || b.name) : (invSet("business") || D.settings.name); };
export const invTotal = v => v.items.reduce((a, x) => a + (+x.qty || 0) * (+x.rate || 0), 0);
