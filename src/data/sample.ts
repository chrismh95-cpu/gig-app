// Made-up data the app starts with, and an empty app. Never real gigs, money or contacts.
import type { Data } from "../logic/types";
import { addD, today } from "../logic/dates";
import { uid } from "../logic/state";
import { migrate, newVenue } from "./migrate";

export function sample() {
  const A = n => addD(today(), n);
  const M = (id, name, roles, inst, note, phone?) => ({ id, name, roles, inst, note, phone: phone || "", email: "" });
  const musicians = [
    { ...M("me", "Sunny", ["solo", "player", "sound"], ["Vocals", "Guitar"], "plays solo too"), me: true },
    M("m_robin", "Robin", ["player"], ["Vocals"], "The Placeholders", "530-555-0101"),
    M("m_ruth", "Ruth Haley", ["solo"], ["Vocals", "Keys"], "covers for Robin", "530-555-0102"),
    M("m_marco", "Marco Bellini", ["player"], ["Guitar"], "$150 / 3 hr", "530-555-0103"),
    M("m_sam", "Sam Oduya", ["player"], ["Guitar"], "reads charts", "530-555-0104"),
    M("m_vic", "Victor Alvarez", ["player"], ["Bass"], "has a van", "530-555-0105"),
    M("m_jess", "Jess Okafor", ["player"], ["Bass"], "weddings", "530-555-0106"),
    M("m_dana", "Dana Reyes", ["player"], ["Drums"], "cajón too", "530-555-0107"),
    M("m_pete", "Pete Tran", ["player"], ["Drums"], "", "530-555-0108"),
    M("m_leo", "Leo Park", ["player"], ["Keys"], "", "530-555-0109"),
    M("m_kai", "Kai Mendes", ["sound"], [], "owns a PA, 2 tops + sub", "530-555-0110"),
    M("m_rosa", "Rosa Lin", ["other"], [], "photographer", "530-555-0111"),
  ];
  const bands = [
    { id: "b_ph", name: "The Placeholders", lineups: [{ id: "l_duo", name: "Duo", members: ["me", "m_robin"] }, { id: "l_full", name: "Full band", members: ["me", "m_robin", "m_vic", "m_dana"] }],
      backups: [{ part: "Bass", ids: ["m_jess"] }, { part: "Drums", ids: ["m_pete", "m_dana"] }, { part: "Guitar", ids: ["m_marco", "m_sam"] }] },
    { id: "b_si", name: "The Stand-Ins", lineups: [{ id: "l_5", name: "5-piece", members: ["me", "m_sam", "m_vic", "m_pete", "m_leo"] }], backups: [{ part: "Drums", ids: ["m_dana"] }] },
  ];
  const C = (id, name, kind, contacts) => ({ id, name, kind, city: "Pine Harbor", contacts: contacts.map(c => ({ id: uid(), ...c })), notes: "" });
  const clients = [
    C("c_drift", "The Driftwood Bar", "Bar", [{ name: "Jess Moreno", role: "Owner", phone: "530-555-0120", email: "", note: "prefers text", tags: ["Primary"] }, { name: "Dana Kerr", role: "Bookkeeper", phone: "", email: "books@example.com", tags: ["Invoicing"] }, { name: "Tom Kale", role: "Bar manager", phone: "530-555-0122", email: "", tags: ["Day-of"] }]),
    C("c_harbor", "Harbor Lights Agency", "Agency", [{ name: "Marty Hendricks", role: "Booker", phone: "530-555-0130", email: "marty@example.com", tags: ["Primary", "Invoicing"] }]),
    C("c_alpine", "Alpine Events Co.", "Planner", [{ name: "Priya Shah", role: "Planner", phone: "530-555-0140", email: "priya@example.com", tags: ["Primary", "Invoicing"] }]),
    C("c_corner", "Corner Tap", "Bar", [{ name: "Rob Diaz", role: "Owner", phone: "530-555-0150", email: "", tags: ["Primary"] }]),
    C("c_lake", "Lakeview Lodge", "Hotel", [{ name: "Amy Cho", role: "Events", phone: "530-555-0160", email: "events@example.com", tags: ["Primary", "Invoicing"] }]),
    C("c_blue", "Bluebird Café", "Restaurant", [{ name: "Nina Ross", role: "Owner", phone: "530-555-0170", email: "nina@example.com", tags: ["Primary", "Invoicing"] }]),
    C("c_emer", "Harbor Point Weddings", "Planner", [{ name: "Gwen Ford", role: "Planner", phone: "530-555-0180", email: "gwen@example.com", tags: ["Primary", "Invoicing"] }]),
    C("c_reyes", "Reyes residence", "Private", [{ name: "Carla Reyes", role: "Host", phone: "530-555-0190", email: "", tags: ["Primary"] }]),
    C("c_ml", "Morgan & Lee wedding", "Private", [{ name: "Sara Morgan", role: "Bride", phone: "530-555-0195", email: "sara@example.com", tags: ["Primary", "Invoicing"] }]),
  ];
  const gigs = [];
  let inv = 1001;
  const G = (title, clientId, off, pay, status, act, lineupId, x: any = {}) => {
    const g: any = { id: uid(), title, clientId, date: A(off), start: x.start || "19:00", end: x.end || "22:00", loadIn: x.loadIn || "", venue: x.venue || "", address: x.address || "", pay, status, act, lineupId: lineupId || "", notes: x.notes || "", payments: [], invoice: null };
    const lu = lineupId && bands.flatMap(b => b.lineups).find(l => l.id === lineupId);
    g.payouts = lu ? lu.members.filter(m => m !== "me").map(m => ({ name: musicians.find(x => x.id === m).name, amount: Math.round(pay / lu.members.length) })) : [];
    if (status === "paid") g.payments.push({ amount: pay, method: x.method || "Venmo", date: A(off + (x.late || 0)) });
    if (status === "invoiced") g.invoice = { number: inv++, sentAt: A(off + 1), terms: 14, items: null };
    if (x.deposit) g.payments.push({ amount: x.deposit, method: "Venmo", date: A(-19), note: "Deposit" });
    gigs.push(g);
  };
  const drift = { venue: "The Driftwood Bar", address: "12 Harbor Rd, Pine Harbor", start: "20:00", end: "23:00", loadIn: "18:30" };
  [-26, -40, -54, -68, -82, -110, -138, -166, -194, -222, -250, -306].forEach((o, i) => G("Saturday night", "c_drift", o, 300, "paid", i % 2 ? "solo" : "b_ph", i % 2 ? "" : "l_duo", { ...drift, method: i % 3 ? "Cash" : "Venmo" }));
  G("Saturday night", "c_drift", -12, 300, "booked", "b_ph", "l_duo", drift);
  G("Holiday show", "c_drift", 5, 300, "booked", "b_ph", "l_full", { ...drift, notes: "Full band. Tom has the stage key." });
  [-20, -75, -130, -200, -280].forEach(o => G("Hotel lobby set", "c_harbor", o, 350, "paid", "solo", "", { venue: "Pinecone Inn", start: "17:00", end: "20:00", method: "Check" }));
  G("Summer gala", "c_harbor", -330, 1200, "paid", "b_ph", "l_full", { venue: "Hendricks residence" });
  G("Company holiday party", "c_harbor", 3, 1500, "booked", "b_ph", "l_full", { venue: "Hendricks residence", address: "40 Cedar Ln, Pine Harbor", loadIn: "17:30", deposit: 500, notes: "Day-of: Marty. Dress: festive." });
  G("New Year's gala", "c_alpine", 10, 2400, "booked", "b_si", "l_5", { venue: "Grand Pine ballroom", start: "21:00", end: "00:30", loadIn: "18:00" });
  G("Summer wedding ceremony", "c_alpine", -175, 1400, "paid", "solo", "", { venue: "The Boathouse" });
  G("Corporate retreat", "c_alpine", -300, 1800, "paid", "solo", "", { venue: "Summit lodge" });
  [-85, -120, -150, -180, -210, -240].forEach(o => G("Friday happy hour", "c_corner", o, 275, "paid", "solo", "", { venue: "Corner Tap", start: "17:00", end: "20:00", method: "Cash" }));
  G("Lodge dinner set", "c_lake", 19, 550, "inquiry", "b_ph", "l_duo", { venue: "Lakeview Lodge" });
  G("Lodge dinner set", "c_lake", -60, 550, "paid", "b_ph", "l_duo", { venue: "Lakeview Lodge", method: "Check" });
  G("Lodge dinner set", "c_lake", -95, 550, "paid", "b_ph", "l_duo", { venue: "Lakeview Lodge", method: "Check" });
  G("Sunday brunch", "c_blue", -40, 300, "invoiced", "solo", "", { venue: "Bluebird Café", start: "10:00", end: "13:00" });
  G("Sunday brunch", "c_blue", -150, 300, "paid", "solo", "", { venue: "Bluebird Café", start: "10:00", end: "13:00" });
  G("Sunday brunch", "c_blue", 33, 250, "cancelled", "solo", "", { venue: "Bluebird Café", start: "10:00", end: "13:00" });
  G("Ceremony + cocktail hour", "c_emer", -120, 1600, "paid", "b_ph", "l_duo", { venue: "Harbor Point" });
  G("Ceremony", "c_emer", -260, 1400, "paid", "b_ph", "l_duo", { venue: "Stone Chapel" });
  G("40th birthday", "c_reyes", 26, 900, "inquiry", "b_ph", "l_full", {});
  G("Wedding reception", "c_ml", -2, 2400, "invoiced", "b_ph", "l_full", { venue: "Camp Pinecone", start: "17:00", end: "22:00" });
  const d = migrate({ musicians, bands, clients, gigs });
  const V = n => d.venues.find(v => v.name === n);
  Object.assign(V("The Driftwood Bar"), { pa: "yes", paNote: "2 small mains, 4-ch mixer", power: "2 outlets behind the stage, one circuit", stage: "Corner riser. Fits a duo, tight for 4", loadIn: "Back door off the alley. Park in the lot after 6", contacts: [{ id: uid(), name: "Tom Kale", role: "Bar manager", phone: "530-555-0122", email: "", tags: ["Day-of"] }] });
  const inn = V("Pinecone Inn");
  Object.assign(inn, { address: "8 Shore Dr, Pine Harbor", pa: "no", power: "Plenty, both rooms", loadIn: "Valet will hold the van 20 minutes",
    rooms: [{ id: "r_" + uid(), name: "Lobby bar", notes: "Acoustic only, keep it low" }, { id: "r_" + uid(), name: "Sunset Grill", notes: "Patio in summer, bring the small PA" }] });
  d.gigs.filter(g => g.venueId === inn.id).forEach((g, i) => g.roomId = inn.rooms[i % 2].id);
  Object.assign(V("Grand Pine ballroom"), { pa: "yes", paNote: "Full house system + tech", stage: "Real stage, 24x16", power: "Stage power, 3 circuits" });
  // A year of costs: gear by bag, a website, cards, parking, and a car.
  const E = (off, cat, sub, name, amount, x: any = {}) => ({ id: uid(), cat, sub, name, amount, date: A(off), note: "", ...x }), lastG = d.gigs.filter(g => g.date < A(0) && g.clientId === "c_ml")[0];
  d.expenses = [E(-15, "mkt", "web", "Website, one year", 144), E(-70, "mkt", "print", "Business cards", 38), E(-48, "mkt", "ads", "Instagram ad", 25), E(-2, "travel", "", "Parking", 12, { gigId: lastG ? lastG.id : "" }), E(-33, "other", "", "Strings and picks", 27)];
  d.gear = [["Acoustic guitar", "inst", 1100, "", "Guitar case"], ["Tuner pedal", "inst", 99, A(-120), "Pedal bag"], ["Small PA, pair", "sound", 780, A(-210), ""], ["Vocal mic", "sound", 99, "", "Cable bucket"], ["XLR cables, 6", "sound", 72, A(-64), "Cable bucket"], ["Folding cart", "misc", 65, A(-90), ""], ["Gaffer tape", "misc", 18, A(-20), "Cable bucket"]].map(([name, kind, price, date, bag]) => ({ id: uid(), name, kind, price, date, bag, note: "" }));
  // A campaign of its own, and two clients another client sent.
  d.campaigns = [{ id: uid(), name: "Holiday parties", kind: "year", days: 90, month: 8, off: [], clientIds: ["c_alpine"], say: "", at: A(-90) }];
  const cl = id => d.clients.find(c => c.id === id); Object.assign(cl("c_ml"), { lead: "Referral", leadId: "c_emer" }); Object.assign(cl("c_reyes"), { lead: "Referral", leadId: "c_drift" });
  // Marked as made up, so leaving the sample can tell it from anything you added yourself.
  [d.gigs, d.clients, d.venues, d.bands, d.musicians, d.expenses, d.gear, d.campaigns].forEach(l => l.forEach((x: any) => { if (!x.me) x.demo = true; }));
  return {
    v: 1, ...d,
    settings: { dismissReasons: ["Seasonal client", "Handled it outside the app", "Not worth chasing", "Not now"], name: "Sunny", business: "Sunny Sample Music", email: "booking@example.com", phone: "530-555-0100", venmo: "@sunnysample-example", zelle: "", checkTo: "", nextInv: inv, terms: 14, mode: "lead", modeV: 1,
      cut: { silver: 250, gold: 500, diamondGig: 1000, v: 4 }, sample: true, tags: ["Primary", "Invoicing", "Day-of", "Booking"] },
  };
}
// An empty app. `setup` is where the startup wizard keeps its place (no `done` in it = it still needs to run).
export function blank() {
  const d: any = sample();
  d.expenses = []; d.gear = []; d.campaigns = []; d.gigs = []; d.clients = []; d.bands = []; d.venues = []; d.musicians = [{ ...d.musicians[0], name: "Me", roles: ["player"], inst: [], note: "" }];
  Object.assign(d.settings, { name: "", business: "", email: "", phone: "", venmo: "", nextInv: 1001, sample: false });
  d.setup = {};
  return d;
}
// Out of the sample: an empty app plus whatever you added or typed in yourself (your name, a gig, a client). A sample from
// before things were marked can't be told apart: `null`, and it's up to you.
export function leaveSample(d: any) {
  const L = ["gigs", "clients", "venues", "bands", "musicians", "links", "expenses", "gear", "campaigns"];
  if (!d.settings.sample) return d;
  if (!["gigs", "clients", "venues", "bands", "musicians"].some(k => (d[k] || []).some((x: any) => x.demo))) return null;
  const n: any = blank(), was: any = migrate(sample()).settings, S = d.settings, own = (k: string) => (d[k] || []).filter((x: any) => !x.demo && !x.me);
  for (const k of Object.keys(S)) if (/^(split|lock|skip)V$/.test(k) || (!["sample", "nextNo", "nextInv"].includes(k) && JSON.stringify(S[k]) !== JSON.stringify(was[k]))) n.settings[k] = S[k];
  n.musicians[0].name = n.settings.name || "Me";
  L.forEach(k => n[k] = k === "musicians" ? [n.musicians[0], ...own(k)] : own(k));
  // Anything of yours that pointed at a made-up client, venue or band now points at nothing.
  const has = (k: string, id: any) => n[k].some((x: any) => x.id === id), tidy = (g: any) => {
    if (g.clientId && !has("clients", g.clientId)) g.clientId = "";
    if (g.venueId && !has("venues", g.venueId)) { g.venueId = ""; g.roomId = ""; }
    if (g.act && g.act !== "solo" && !has("bands", g.act)) { g.act = "solo"; g.lineupId = ""; if (g.payouts) g.payouts = []; } };
  n.expenses.forEach((x: any) => { if (x.gigId && !has("gigs", x.gigId)) x.gigId = ""; });
  n.gigs.forEach(tidy); n.links.forEach((l: any) => tidy(l.d)); n.links = n.links.filter((l: any) => n.gigs.some((g: any) => g.linkId === l.id)); n.gigs.forEach((g: any) => { if (g.linkId && !has("links", g.linkId)) delete g.linkId; });
  // Flyers for your own gigs come along; a dates flyer keeps the dates that are yours.
  n.flyers = (d.flyers || []).map((f: any) => f.ids ? { ...f, ids: f.ids.filter((i: string) => has("gigs", i)) } : f).filter((f: any) => f.ids ? f.ids.length : has("gigs", f.gigId));
  n.campaigns.forEach((x: any) => x.clientIds = x.clientIds.filter((i: string) => has("clients", i)));
  n.clients.forEach((c: any) => { if (c.leadId && !has("clients", c.leadId)) delete c.leadId; if (c.venueIds) c.venueIds = c.venueIds.filter((i: string) => has("venues", i)); });
  const ms = (l: string[]) => l.filter(i => has("musicians", i));
  n.bands.forEach((b: any) => { b.lineups.forEach((l: any) => l.members = ms(l.members)); (b.backups || []).forEach((x: any) => x.ids = ms(x.ids)); (b.rules || []).forEach((r: any) => { r.top = (r.top || []).filter((t: any) => t.who ? has("musicians", t.who) : t.name); if (r.rest && typeof r.rest === "object" && Object.keys(r.rest).some(i => !has("musicians", i))) r.rest = "even"; }); });
  if (d.cal) n.cal = { ...d.cal, lastAct: has("bands", d.cal.lastAct) ? d.cal.lastAct : "solo" }; if (d.coach) n.coach = d.coach;
  return migrate(n);
}
