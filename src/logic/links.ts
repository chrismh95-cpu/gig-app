// Linked gigs: the same gig over and over. What a link says, pushing changes down, locks, busy-season rules.
import type { Gig, Link } from "./types";
import { D, uid } from "./state";
import { today } from "./dates";
import { paidTotal } from "./money";

export const normTitle = s => String(s || "").toLowerCase().replace(/\$\s?\d[\d,.]*/g, " ").replace(/[^a-z]+/g, " ").replace(/\s+/g, " ").trim();
export const mode = a => { const c = {}; a.filter(x => x !== "" && x != null).forEach(x => c[x] = (c[x] || 0) + 1); return Object.keys(c).sort((x, y) => c[y] - c[x])[0] || ""; };
// Gigs that are the same gig over and over are linked. D.links: [{ id, name, match, d: {clientId, venueId, roomId, act,
// lineupId, start, end, loadIn, call, pay, terms?}, rules: [{id, name, months, set}], tipFloor, tipRules: [{id, name,
// months, amount}], notes }]. A gig has linkId, and locks {field: true} for what was changed on that gig alone.
// Who wins: your usual (More) → the client → linked → the gig. Nothing is pushed onto gigs when they get linked;
// a change to "all linked gigs" (or to the link itself) is pushed to every gig that hasn't locked that field
// (the pay and who played stay put on gigs that are done: keepsOwn).
export const LFIELDS = ["title", "clientId", "venueId", "roomId", "act", "lineupId", "start", "end", "loadIn", "call", "pay"];
export const LNAME = { title: "name", clientId: "client", venueId: "venue", roomId: "room", act: "who's playing", lineupId: "lineup", start: "start time", end: "end time", loadIn: "load-in", call: "call time", pay: "pay" };
export const link = (id: string) => (D.links || []).find(l => l.id === id);
export const linkOf = (g: Gig) => g && g.linkId ? link(g.linkId) : null;
export const linked = lid => D.gigs.filter(g => g.linkId === lid);
export const ruleOf = (l: Link, g: Gig) => l && (l.rules || []).find(r => r.months.includes(+g.date.slice(5, 7)));
export const subKey = (g: Gig) => { const r = ruleOf(linkOf(g), g); return r ? r.id : "default"; };
export const subName = (g: Gig) => { const l = linkOf(g); if (!l || !(l.rules || []).length) return ""; const r = ruleOf(l, g); return r ? r.name : "Default"; };
// What the link says a field should be for this gig: its busy-season rule if that sets it, else the default.
export function linkVal(l: Link, g: Gig, k: string) { if (k === "title") return l.name; const r = ruleOf(l, g); return r && r.set[k] != null && r.set[k] !== "" ? r.set[k] : l.d[k]; }
// Passing a change down to several gigs (linked gigs, "change the others too?") never rewrites the money on a gig that's
// done: what it pays stays once it's played or paid in full, and who played it stays once it's played. Changing one of
// those takes editing that gig, or ticking it by hand (Christopher, Dec 25).
export const paidUp = (g: Gig) => g.status === "paid" || (+g.pay > 0 && paidTotal(g) >= +g.pay);
export const keepsOwn = (g: Gig, k: string) => k === "pay" ? g.date < today() || paidUp(g) : (k === "act" || k === "lineupId") && g.date < today();
// Push fields from the link onto its gigs (all, or the ones `only` picks), skipping what a gig locked.
// linkPush = a gig taking on its link's details (a calendar event that just became a gig): everything is written.
// linkPass = a change passed down to gigs that already had their own (keep): played and paid gigs keep their money (keepsOwn).
export function linkPush(l: Link, fields: string[], only?: (g: Gig) => boolean, keep = false) {
  linked(l.id).forEach(g => {
    if (only && !only(g)) return; const lk = g.locks || {};
    fields.forEach(k => {
      if (lk[k] || keep && keepsOwn(g, k)) return; const v = linkVal(l, g, k); if (v == null) return;
      if (k === "pay") { g.pay = +v || 0; if (g.status === "paid" && paidTotal(g) < g.pay) g.status = g.invoice && g.invoice.sentAt ? "invoiced" : "booked"; }
      else if (k === "venueId") { if (g.venueId !== v) { g.venueId = v; if (!lk.roomId) g.roomId = v === l.d.venueId ? l.d.roomId || "" : ""; } }
      else if (k === "roomId") { if (g.venueId === l.d.venueId) g.roomId = v || ""; }
      else if (k === "act") { if (g.act !== v) { g.act = v; if (!lk.lineupId) g.lineupId = v === l.d.act ? l.d.lineupId || "" : ""; } }
      else if (k === "lineupId") { if (g.act === l.d.act) g.lineupId = v || ""; }
      else if (k === "call") { if (v) g.call = v; else delete g.call; }
      else g[k] = v;
    });
  });
}
export const linkPass = (l: Link, fields: string[], only?: (g: Gig) => boolean) => linkPush(l, fields, only, true);
// Link some gigs. Their details stay exactly as they are (no locks); the link remembers the most common ones.
export function makeLink(gs, name) {
  const d: Record<string, any> = {}; LFIELDS.filter(k => k !== "title").forEach(k => d[k] = k === "pay" ? +mode(gs.map(g => g.pay)) || 0 : mode(gs.map(g => g[k] || "")));
  const l = { id: "lk_" + uid(), name: name || gs[0].title, match: gs[0].title, d, rules: [], tipRules: [], tipFloor: 0, notes: "" };
  D.links.push(l); gs.forEach(g => { g.linkId = l.id; delete g.locks; delete g.tplId; }); return l;
}
// One gig joins a link and takes on its details. One that's played or paid keeps its own pay; a played one keeps who played.
export function joinLink(g, l) { g.linkId = l.id; delete g.locks; delete g.tplId; linkPass(l, LFIELDS, x => x === g); }
// Old templates become links (once); gigs made from them, or with the same name and place, get linked.
export function linkInit() {
  if (!D.links) D.links = [];
  (D.templates || []).forEach(t => {
    const k = normTitle(t.match || t.title); if (!k) return;
    let l = D.links.find(x => normTitle(x.match || x.name) === k && (x.d.venueId || "") === (t.venueId || ""));
    if (!l) {
      l = { id: "lk_" + uid(), name: t.title || t.name, match: t.match || t.title, d: { clientId: t.clientId || "", venueId: t.venueId || "", roomId: t.roomId || "", act: t.act || "solo", lineupId: t.lineupId || "", start: t.start || "", end: t.end || "", loadIn: t.loadIn || "", call: t.call || "", pay: +t.pay || 0 }, rules: [], tipRules: [], tipFloor: 0, notes: t.notes || "" };
      if (t.terms != null) l.d.terms = t.terms; D.links.push(l);
    }
    D.gigs.forEach(g => { if (!g.linkId && (g.tplId === t.id || (normTitle(g.title) === k && (!t.venueId || g.venueId === t.venueId) && (!t.clientId || g.clientId === t.clientId)))) g.linkId = l.id; });
  });
  if ((D.templates || []).length) { D.templatesOld = D.templates; D.templates = []; }
}
// The template for a gig: same name (and same place, if the gig has one); the closest start time wins, so summer and winter versions sort themselves out.
export function findTemplate(g: Gig) {
  const k = normTitle(g.title), l = (D.links || []).find(x => normTitle(x.match || x.name) === k && (!g.venueId || !x.d.venueId || x.d.venueId === g.venueId));
  return l ? { isLink: true, id: l.id, title: l.name, ...l.d, payouts: [] } : null;
}
