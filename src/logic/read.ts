// "Bob Jones, 555 5555, Basecamp Pizza, bob@email.com" → who pays, who to call, where you play. Free rules, no AI:
// phones, emails and street addresses give themselves away, and most businesses do too. What's left unclear is marked
// `unsure`, and that is all the AI is ever offered.
import { D, uid } from "./state";
import { plain } from "./match";

// A piece of what was typed. k: client | both (they pay and it's where you play) | person | venue | phone | email | address | note | skip.
export type Piece = { t: string; k: string; own?: boolean; role?: string };
export const PIECES: [string, string][] = [["client", "Client (who pays)"], ["both", "Client and venue"], ["venue", "Venue"], ["person", "Contact"], ["phone", "Phone"], ["email", "Email"], ["address", "Address"], ["note", "Note"], ["skip", "Leave it out"]];
const EMAIL = /[^\s<>()]+@[^\s<>()]+\.[a-z]{2,}/i, PHONE = /(?:\+?1[\s.-]?)?(?:\(?\d{3}\)?[\s.-]?)?\d{3}[\s.-]?\d{4}(?!\d)/;
const STREET = /^\d+\s.*\b(st|street|ave|avenue|rd|road|blvd|boulevard|dr|drive|ln|lane|way|hwy|highway|ct|court|pl|place|pkwy|parkway|cir|circle|loop|trail)\b\.?/i, STATE = /^[a-z]{2}\.?(\s+\d{5}(-\d{4})?)?$/i;
const PLACE = /\b(bar|pub|tavern|saloon|cafe|café|coffee|pizza|pizzeria|restaurant|grill|grille|kitchen|diner|bistro|hotel|inn|lodge|resort|casino|brewery|brewing|taproom|tap|taphouse|winery|vineyards?|cellars|distillery|club|hall|theater|theatre|ballroom|barn|ranch|farms?|park|church|center|centre|house|lounge|beach|marina|gallery|museum|market|library|cantina|taqueria|steakhouse|bbq)\b/i;
const FIRM = /\b(agency|events?|entertainment|productions?|weddings?|planning|planners?|management|presents|booking|llc|inc|company|group|catering|chamber|city of|county|foundation|association)\b/i;
const isPlace = (t: string) => PLACE.test(t) || /^the /i.test(t), isFirm = (t: string) => FIRM.test(t);
// First and last name, nothing business-like about it. "Jimmy's" and one-word names could be either.
export const isPerson = (t: string) => /^[^\s\d]+(\s+[^\s\d]+){1,2}$/.test(t.trim()) && !isPlace(t) && !isFirm(t) && !/['’]s\b/i.test(t);

export function readClient(text: string, keep: Piece[] = []): { p: Piece[]; unsure: boolean } {
  const raw = String(text || "").split(/[,;\n\t]+/).map(x => x.trim()).filter(Boolean), p: Piece[] = [], names: Piece[] = [];
  const told = new Map(keep.map(x => [plain(x.t) || x.t, x])), add = (t: string, k: string) => { const o = told.get(plain(t) || t), x = o ? { ...o, t } : { t, k }; p.push(x); return x; };
  for (let i = 0; i < raw.length; i++) {
    let s = raw[i];
    const whole = told.get(plain(s)); if (whole) { p.push({ ...whole, t: s }); if (!["phone", "email", "address", "note", "skip"].includes(whole.k)) names.push(p[p.length - 1]); continue; }
    const mail = s.match(EMAIL); if (mail) { s = s.replace(mail[0], " ").trim(); add(mail[0], "email"); }
    if (STREET.test(s)) { // "12 Main St, Truckee, CA 96161" is one address
      const j = [1, 2].find(n => raw[i + n] && STATE.test(raw[i + n])); if (j) { s = [s, ...raw.slice(i + 1, i + 1 + j)].join(", "); i += j; }
      add(s, "address"); continue;
    }
    const tel = s.match(PHONE); if (tel) { s = s.replace(tel[0], " ").trim(); add(tel[0].trim(), "phone"); }
    s = s.replace(/^[\s:()<>-]+|[\s:()<>-]+$/g, ""); if (tel || mail) s = s.replace(/^(phone|cell|tel|email|e-mail|mobile)$/i, "");
    if (!s) continue;
    if (s.split(/\s+/).length > 5 || /[$\d]/.test(s) && !isPlace(s) && !isFirm(s)) { add(s, "note"); continue; }
    names.push(add(s, ""));
  }
  const free = names.filter(x => !x.k), told1 = names.some(x => x.k === "client" || x.k === "both");
  free.forEach(x => { x.k = isPlace(x.t) || /['’]s$/i.test(x.t) ? "venue" : "person"; });
  if (!told1 && free.length) {
    // Who pays: an agency or planner, else the place itself, else the first name typed.
    const firm = free.find(x => isFirm(x.t)), spot = free.find(x => x.k === "venue"), who = firm || spot || free[0]; who.k = who === spot && !firm && free.length > 1 ? "both" : "client";
  }
  const open = names.filter(x => !x.own), sure = (x: Piece) => isPlace(x.t) || isFirm(x.t) || isPerson(x.t);
  return { p, unsure: open.length > 1 && !(open.every(sure) && open.some(x => isPlace(x.t) || isFirm(x.t))) };
}
// Puts the pieces into a client: name, contacts (phones and emails go to the person named before them), venues, notes.
// Run again after a change, it swaps out only what it added itself. mkVenue(name) finds or makes the venue.
// keep = a client you already had: their name is never touched.
export function fileClient(c: any, p: Piece[], tidy: (s: string) => string, mkVenue: (n: string) => any, keep = false) {
  const main = p.find(x => x.k === "client" || x.k === "both") || p.find(x => ["person", "venue"].includes(x.k)); if (!main) return null;
  if (!c.name || c.raw && !keep) c.name = tidy(main.t);
  const mine = (c.contacts || []).filter((k: any) => !k.raw), made: any[] = [], venues: string[] = [], notes: string[] = [];
  const find = (n: string) => [...mine, ...made].find(k => plain(k.name) === plain(n)), person = (n: string, role = "") => { let k = find(n); if (!k) { k = { id: uid(), name: n, role, note: "", phones: [], emails: [], invEmails: [], phone: "", email: "", tags: [], raw: 1 }; made.push(k); } return k; };
  const people = p.filter(x => x.k === "person" && x !== main).map(x => { person(tidy(x.t), x.role); return x; }); let at: any = null, spot: any = null;
  p.forEach(x => {
    if (x.k === "person" && x !== main) at = person(tidy(x.t));
    else if (x.k === "venue" && x !== main || x.k === "both") { spot = mkVenue(tidy(x.t)); if (spot && !venues.includes(spot.id)) venues.push(spot.id); }
    else if (x.k === "phone" || x.k === "email") { const k = at || (people.length ? person(tidy(people[0].t)) : person(c.name)), f = x.k === "phone" ? "phones" : "emails"; k[f] = [...new Set([...(k[f] || (k[x.k] ? [k[x.k]] : [])), x.t])]; if (!k[x.k]) k[x.k] = x.t; }
    else if (x.k === "address") { if (spot && !spot.address) spot.address = x.t; else if (!spot || spot.address !== x.t) notes.push(x.t); }
    else if (x.k === "note") notes.push(x.t);
  });
  c.contacts = [...mine, ...made]; c.venueIds = [...new Set([...(c.venueIds || []).filter((i: string) => !(c.rawV || []).includes(i)), ...venues])]; c.rawV = venues;
  const old = c.rawN || "", now = notes.join("\n"); c.notes = [old && String(c.notes || "").startsWith(old) ? c.notes.slice(old.length).trim() : c.notes, ""].filter(Boolean).join(""); if (now) c.notes = [now, c.notes].filter(Boolean).join("\n"); c.rawN = now;
  return c;
}
// The calendar as a second opinion. You typed "Jimmy's" with a client and it was filed as a contact; now three or more of
// the gigs you just ticked are called Jimmy's, so it's a place. Only names that came from a typed line and could be a
// place are ever moved, never a first-and-last name (unless the events say it's where they happen).
export function placeFix(evs: { title?: string; location?: string }[], mkVenue: (n: string) => any) {
  const moved: { name: string; client: string }[] = [];
  D.clients.forEach((c: any) => (c.contacts || []).slice().forEach((k: any) => {
    if (!k.raw || !c.raw) return; const n = plain(k.name); if (!n) return;
    const at = evs.filter(e => plain(String(e.location || "").split(/[,\n]/)[0]) === n).length, named = evs.filter(e => plain(e.title) === n || plain(String(e.location || "").split(/[,\n]/)[0]) === n).length;
    if (named < 3 || (isPerson(k.name) && !at)) return;
    const v = mkVenue(k.name); c.venueIds = [...new Set([...(c.venueIds || []), v.id])];
    c.contacts = c.contacts.filter((x: any) => x !== k);
    // Their number still has to live somewhere: the client's other contact, or one named after the client.
    if ((k.phones || []).length || (k.emails || []).length) { let o = c.contacts[0]; if (!o) { o = { ...k, id: uid(), name: c.name, phones: [], emails: [], phone: "", email: "" }; c.contacts.push(o); } ["phone", "email"].forEach(f => { o[f + "s"] = [...new Set([...(o[f + "s"] || (o[f] ? [o[f]] : [])), ...(k[f + "s"] || [])])]; o[f] = o[f] || o[f + "s"][0] || ""; }); }
    if (Array.isArray(c.read)) c.read.forEach((x: any) => { if (plain(x.t) === n) { x.k = "venue"; x.own = true; } });
    moved.push({ name: v.name, client: c.name });
  }));
  return moved;
}
