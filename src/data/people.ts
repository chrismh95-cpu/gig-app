// The four made-up people of the effortless run: "Try it as" on the Dev page, and what the blind testers play.
// Never real gigs, money or contacts. Dates are worked out from the day it's opened, so "tonight" is always tonight.
// The jobs (tools/judge/jobs.mjs) lean on what's in here, and tests/people.test.ts holds it to that on several days of the year.
import type { Data } from "../logic/types";
import { addD, today } from "../logic/dates";
import { D, getData, setData } from "../logic/state";
import { guessPay, splitLocation } from "../logic/calendar";
import { guessGig, matchIn } from "../logic/match";
import { normTitle } from "../logic/links";
import { blank } from "./sample";
import { migrate, newVenue } from "./migrate";
import { MC_SRC, mcLink, mcParsed } from "./madecal";

export type Persona = { id: string; name: string; blurb: string; make: () => Data };

const ago = (n: number) => addD(today(), n);
// An empty app that is past setup, with a name on it. madeUp marks the copy (and any backup of it) as one of these people.
function person(id: string, name: string, inst: string[], settings: any, cal = "paper") {
  const d: any = blank();
  d.setup = { done: ago(-1), cal }; d.madeUp = id;
  Object.assign(d.settings, { name, ...settings }); Object.assign(d.musicians[0], { name, inst });
  return d;
}
const who = (name: string, role: string, phone: string, email = "", tags = ["Primary", "Invoicing"]) => ({ id: "k_" + plainId(name), name, role, phone, email, tags });
const plainId = (s: string) => s.toLowerCase().replace(/[^a-z0-9]+/g, "").slice(0, 12);
const gigBase = (x: any) => ({ clientId: "", venueId: "", roomId: "", loadIn: "", act: "solo", lineupId: "", status: "booked", notes: "", payments: [], payouts: [], invoice: null, ...x });
const addClient = (d: any, id: string, name: string, kind: string, contacts: any[], x: any = {}) => { d.clients.push({ id, name, kind, city: "", notes: "", contacts, ...x }); };
const addVenue = (d: any, id: string, name: string, address: string, x: any = {}) => { d.venues.push({ ...newVenue({ name, address: address && address + ", Pine Harbor" }), id, ...x }); };

// ---- A: brand new ----
function afterSetup() { return person("A", "Wren", ["Vocals", "Guitar"], { plays: "solo", level: "simple" }); }
function fewGigs() {
  const d = afterSetup();
  addClient(d, "c_ladle", "The Copper Ladle", "Restaurant", [who("Ines Marsh", "Owner", "530-555-0301")]);
  addClient(d, "c_fig", "Fig & Feather", "Bar", [who("Cal Dorsey", "Manager", "530-555-0302")]);
  addVenue(d, "v_ladle", "The Copper Ladle", "31 Front St"); addVenue(d, "v_fig", "Fig & Feather", "9 Cooper Aly");
  // Three gigs added by hand. The first one is tonight.
  d.gigs = [gigBase({ id: "g_a1", title: "Supper Set", date: ago(0), start: "18:30", end: "21:00", pay: 175, clientId: "c_ladle", venueId: "v_ladle" }),
    gigBase({ id: "g_a2", title: "Fig & Feather", date: ago(6), start: "20:00", end: "23:00", pay: 200, clientId: "c_fig", venueId: "v_fig" }),
    gigBase({ id: "g_a3", title: "Supper Set", date: ago(14), start: "18:30", end: "21:00", pay: 175, clientId: "c_ladle", venueId: "v_ladle" })];
  return migrate(d);
}

// ---- B: a hired-gun drummer. Whoever leads the band is the client. Cash or Venmo, no invoices, no splits. ----
function drummer() {
  const d = person("B", "Boone", ["Drums"], { plays: "hired", level: "simple" }, "other");
  // Three leaders and their bands (the band is in the gig's name).
  addClient(d, "c_gus", "Gus Tanner", "", [who("Gus Tanner", "Band leader", "530-555-0311")], { notes: "The Wet Socks" });
  addClient(d, "c_lorna", "Lorna Quill", "", [who("Lorna Quill", "Band leader", "530-555-0312")], { notes: "Quill & Company" });
  addClient(d, "c_ray", "Big Ray Dobbs", "", [who("Big Ray Dobbs", "Band leader", "530-555-0313")], { notes: "Swing Thing" });
  addVenue(d, "v_otter", "The Leaky Otter", "52 Wharf St"); addVenue(d, "v_elks", "Pine Harbor Ballroom", "200 Grand Ave"); addVenue(d, "v_tap", "Thirsty Heron Taproom", "18 Mill Rd"); addVenue(d, "v_barn", "Stone Meadow Barn", "77 Meadow Ln");
  const socks = { title: "The Wet Socks", clientId: "c_gus", venueId: "v_otter", start: "21:00", end: "00:00", call: "20:00", pay: 150 };
  const quill = { title: "Quill & Company", clientId: "c_lorna", venueId: "v_barn", start: "17:00", end: "21:00", call: "15:30", pay: 300 };
  const swing = { title: "Swing Thing", clientId: "c_ray", venueId: "v_elks", start: "19:30", end: "22:30", call: "18:00", pay: 180 };
  const tap = { ...socks, venueId: "v_tap", start: "18:00", end: "21:00", call: "17:15", pay: 125 };
  const G: [number, any, string?][] = [[-44, socks, "Cash"], [-31, quill, "Venmo"], [-17, swing, "Cash"], [-9, tap, "Cash"],   // paid
    [-1, swing],                                                                                                              // last night: played, not paid
    [0, socks],                                                                                                               // tonight
    [2, tap], [4, swing], [6, socks], [8, quill], [13, socks], [18, swing], [25, tap], [32, quill]];
  d.gigs = G.map(([n, x, how], i) => gigBase({ id: "g_b" + (i + 1), ...x, date: ago(n), ...(how ? { status: "paid", payments: [{ amount: x.pay, method: how, date: ago(n) }] } : {}) }));
  return migrate(d);
}

// ---- C: fresh from a calendar. The made-up calendar, right after "Step 2: import 40 gigs", with nothing filled in. ----
// addCalGig() and impDo() (screens/more/import.js) are screen code, so the same steps are repeated here with the same rules
// underneath. Two tests hold this to the real thing: people.test.ts (the app's own addCalGig over the same events) and
// touch/madecal.test.ts (the whole way in, by touch).
function imported() {
  const day = today(), d: any = mcLink(person("C", "Juniper", ["Vocals", "Guitar"], { plays: "solo", level: "advanced" }, "apple"), day), was = getData();
  try {
    setData(d); let n = 0; const twice = new Set<string>();
    mcParsed(day).forEach(e => {
      const alt = e.date + "|" + e.start + "|" + normTitle(e.title); if (twice.has(alt)) return; twice.add(alt);
      if (e.date < addD(day, -365) || (d.cal.skipAllDay && !e.start)) return;   // never offered
      const ai = d.cal.ai[normTitle(e.title) + "|" + e.location.split("\n")[0].toLowerCase()];
      if (ai.gig === "maybe") return;                                           // still waiting on "gig or not?"
      d.cal.seen[e.key] = ai.gig === "yes" ? "gig" : "no";
      // A repeating event the AI was sure isn't a gig stops asking for its later dates (seriesNo in the app does the same).
      if (ai.gig === "no" && ai.sure !== false && (e as any).rec) (d.cal.notGig = d.cal.notGig || {})[e.uid] = 1;
      if (ai.gig !== "yes") return;
      let venueId = "";
      if (e.location) { const L = splitLocation(e.location); let v: any = matchIn(L.name, D.venues); if (!v) { v = { ...newVenue({ name: L.name, address: L.address }), id: "v_c" + (D.venues.length + 1) }; D.venues.push(v); } venueId = v.id; }
      const g: any = { id: "g_c" + ++n, calKey: e.key, calSrc: MC_SRC, aiGroup: ai.group || undefined, title: e.title, clientId: "", date: e.date, start: e.start, end: e.end, loadIn: "", venueId, roomId: "", pay: guessPay(e), status: "booked", act: "solo", lineupId: "", notes: e.desc, payments: [], payouts: [], invoice: null };
      const m = guessGig({ title: e.title, location: e.location, venueId }); if (!venueId) g.venueId = m.venueId; if (m.act) g.act = m.act;
      g.needsInfo = true; D.gigs.push(g);
    });
  } finally { setData(was); }
  return migrate(d);
}

// ---- D: a band leader who tracks everything ----
// This month beats last month whichever way you count, on any day of the month (tests/people.test.ts checks four days).
// On Dec 22, 2026: came in $4,150 against $650 last month · take-home from gigs played $3,032.50 against $460 · gig pay
// $7,650 against $650 (tonight's gig counted). What makes it so: last month is always just two small gigs, a wedding's $1,900 check landed today, and
// tonight is a $4,800 company party.
// Owed: The Grumbling Badger $450 (late, the oldest), Dockside Supper Club $500 (late), Ellery family $900 (not invoiced),
// Rusty Kayak Brewing $600 (last night), Quiet Pines Lodge $350 (invoiced, not due yet) = $2,800.
// Follow-ups: The Old Cannery (152 days, phone and email), Dog-Eared Books (79), Turnip Truck Market (82, from its campaign).
function leader() {
  const d = person("D", "Marlowe", ["Vocals", "Guitar"], { plays: "leader", level: "advanced", business: "Marlowe Finch Music", email: "marlowe@example.com", phone: "530-555-0200", venmo: "@marlowe-example", home: "22 Larch Ct, Pine Harbor", travel: "drive", car: { year: 2014, make: "Pinecone", model: "Wagon", mpg: 24, gas: 3.9 }, leads: ["Harbor Bridal Fair"] }, "other");
  d.setup.done = ago(-300); const t = today();
  const M = (id: string, name: string, roles: string[], inst: string[], phone: string, note = "") => d.musicians.push({ id, name, roles, inst, note, phone, email: "" });
  M("m_tess", "Tess Winkler", ["player"], ["Vocals", "Violin"], "530-555-0211"); M("m_otis", "Otis Plum", ["player"], ["Bass"], "530-555-0212"); M("m_fern", "Fern Abbott", ["player"], ["Drums"], "530-555-0213");
  M("m_gil", "Gil Hartley", ["player"], ["Keys"], "530-555-0214"); M("m_nora", "Nora Pike", ["sound"], [], "530-555-0215", "Brings her own mixer"); M("m_dov", "Dov Larkin", ["player"], ["Drums"], "530-555-0216");
  d.bands = [
    { id: "b_pl", name: "The Paper Lanterns", short: "PL", invoiceAs: "The Paper Lanterns", lineups: [{ id: "l_duo", name: "Duo", members: ["me", "m_tess"] }, { id: "l_full", name: "Full Band", members: ["me", "m_tess", "m_otis", "m_fern"] }], backups: [{ part: "Drums", ids: ["m_dov"] }],
      rules: [{ id: "r_big", min: 1500, max: "", top: [{ who: "m_nora", amount: 250 }], rest: "even" }, { id: "r_any", min: "", max: 1500, top: [], rest: "even" }] },
    { id: "b_mm", name: "Midnight Mildew", short: "MM", invoiceAs: "Midnight Mildew", lineups: [{ id: "l_trio", name: "Trio", members: ["me", "m_otis", "m_gil"] }], backups: [], rules: [{ id: "r_mm", min: "", max: "", top: [], rest: { me: 50, m_otis: 25, m_gil: 25 } }] },
  ];
  const C = (id: string, name: string, kind: string, contact: any, x: any = {}) => addClient(d, id, name, kind, [contact], x);
  C("c_kettle", "Moose & Kettle", "Bar", who("Nina Falk", "Owner", "530-555-0221", "nina@example.com"), { lead: "Walked in" });
  C("c_vine", "Alder & Vine", "Restaurant", who("Priya Lund", "Manager", "530-555-0222", "priya@example.com"), { lead: "Referral", leadId: "c_kettle" });
  C("c_brew", "Rusty Kayak Brewing", "Brewery", who("Hank Sorrel", "Events", "530-555-0223", "hank@example.com"), { lead: "Social media" });
  C("c_lodge", "Quiet Pines Lodge", "Hotel", who("Amelia Stout", "Events", "530-555-0224", "amelia@example.com"), { terms: 60, lead: "Website" });
  C("c_dipper", "Big Dipper Events", "Agency", who("Theo Banks", "Booker", "530-555-0225", "theo@example.com"), { lead: "Referral", leadId: "c_lodge" });
  C("c_butter", "Buttercup Weddings", "Planner", who("Gwen Ashby", "Planner", "530-555-0226", "gwen@example.com"), { lead: "Harbor Bridal Fair" });
  C("c_cannery", "The Old Cannery", "Restaurant", who("Walt Embry", "Owner", "530-555-0227", "walt@example.com"), { lead: "Walked in" });
  C("c_books", "Dog-Eared Books", "Other", who("Lottie Crane", "Owner", "530-555-0228", "lottie@example.com"), { lead: "Social media" });
  C("c_turnip", "Turnip Truck Market", "Other", who("Abel Moss", "Manager", "530-555-0229", "abel@example.com"), { lead: "Website" });
  C("c_badger", "The Grumbling Badger", "Bar", who("Rufus Kemp", "Owner", "530-555-0230", "rufus@example.com"), { lead: "Walked in" });
  C("c_dock", "Dockside Supper Club", "Restaurant", who("Celia Rowe", "Bookkeeper", "530-555-0231", "celia@example.com"), { terms: 45 });
  C("c_harbor", "Harbor Days Committee", "Festival", who("Milo Trask", "Chair", "530-555-0232", "milo@example.com"));
  C("c_ellery", "Ellery Family", "Private", who("June Ellery", "Host", "530-555-0233", "june@example.com"), { lead: "Referral", leadId: "c_kettle" });
  const drive: Record<string, any> = d.drive = {};
  // Drive times are filled in, so nothing has to be looked up on a map.
  const V = (id: string, name: string, address: string, min: number, mi: number, x: any = {}) => { addVenue(d, id, name, address, x); drive[d.settings.home + "|" + address + ", Pine Harbor"] = { min, mi }; };
  V("v_kettle", "Moose & Kettle", "118 Main St", 12, 5.1, { pa: "yes", paNote: "Two speakers, small mixer", power: "Behind the stage", loadIn: "Side door on the alley" }); V("v_vine", "Alder & Vine", "7 Garden Row", 9, 3.4, { pa: "no" }); V("v_brew", "Rusty Kayak Brewing", "340 Canal St", 15, 6.8, { stage: "Fits a trio" });
  V("v_lodge", "Quiet Pines Lodge", "1 Lodge Loop", 26, 14.2, { rooms: [{ id: "r_fire", name: "Fireside Room", notes: "Keep it low" }, { id: "r_deck", name: "Deck", notes: "" }] }); V("v_hall", "Starling Hall", "5 Observatory Rd", 18, 8.3, { pa: "yes", paNote: "Full system", stage: "Real stage", loadIn: "Loading dock in back" }); V("v_barn", "Stone Meadow Barn", "77 Meadow Ln", 31, 17.6);
  V("v_cannery", "The Old Cannery", "60 Wharf St", 14, 6.1); V("v_books", "Dog-Eared Books", "22 Main St", 11, 4.7); V("v_turnip", "Turnip Truck Market", "400 Farm Rd", 20, 10.5); V("v_badger", "The Grumbling Badger", "81 Den St", 13, 5.6); V("v_dock", "Dockside Supper Club", "3 Pier Rd", 16, 7.2); V("v_green", "Harbor Green", "50 Front St", 10, 4.2); V("v_ellery", "Ellery House", "19 Bluff Rd", 22, 11.9);
  Object.entries({ c_kettle: "v_kettle", c_vine: "v_vine", c_brew: "v_brew", c_lodge: "v_lodge", c_cannery: "v_cannery" }).forEach(([c, v]) => d.clients.find((x: any) => x.id === c).venueIds = [v]);
  // The gigs that come back are linked.
  const L = (id: string, name: string, x: any, more: any = {}) => { d.links.push({ id, name, match: name, d: { clientId: "", venueId: "", roomId: "", act: "solo", lineupId: "", start: "", end: "", loadIn: "", call: "", pay: 0, ...x }, rules: [], tipRules: [], tipFloor: 0, notes: "", ...more }); return { title: name, linkId: id, ...x }; };
  const kettle = L("lk_kettle", "Kettle Night", { clientId: "c_kettle", venueId: "v_kettle", act: "b_pl", lineupId: "l_duo", start: "20:00", end: "23:00", loadIn: "18:45", pay: 400 }, { tipFloor: 15, notes: "Side door code is on the whiteboard" });
  const vine = L("lk_vine", "Wine Night", { clientId: "c_vine", venueId: "v_vine", start: "18:00", end: "20:30", pay: 250 });
  const brew = L("lk_brew", "Brewery Night", { clientId: "c_brew", venueId: "v_brew", act: "b_mm", lineupId: "l_trio", start: "19:00", end: "22:00", loadIn: "17:30", pay: 600 });
  const lodge = { title: "Fireside Set", clientId: "c_lodge", venueId: "v_lodge", roomId: "r_fire", start: "17:00", end: "20:00", pay: 350 };
  const cannery = { title: "Cannery Brunch", clientId: "c_cannery", venueId: "v_cannery", start: "11:00", end: "14:00", pay: 300 }, books = { title: "Story Hour", clientId: "c_books", venueId: "v_books", start: "15:00", end: "16:00", pay: 200 }, turnip = { title: "Market Morning", clientId: "c_turnip", venueId: "v_turnip", start: "09:00", end: "12:00", pay: 175 };
  const wedding = { title: "Wedding", clientId: "c_butter", venueId: "v_barn", act: "b_pl", lineupId: "l_full", start: "16:00", end: "22:00", loadIn: "14:00", pay: 2400 }, badger = { title: "Badger Night", clientId: "c_badger", venueId: "v_badger", act: "b_pl", lineupId: "l_duo", start: "20:00", end: "23:00", pay: 450 };
  const dock = { title: "Supper Club", clientId: "c_dock", venueId: "v_dock", start: "18:00", end: "21:00", pay: 500 }, party = { title: "Big Dipper Company Party", clientId: "c_dipper", venueId: "v_hall", act: "b_pl", lineupId: "l_full", start: "19:00", end: "22:30", loadIn: "16:30", pay: 4800 }, ellery = { title: "Ellery Birthday", clientId: "c_ellery", venueId: "v_ellery", act: "b_pl", lineupId: "l_duo", start: "17:00", end: "20:00", pay: 900 };
  let n = 0; const G = (date: string, x: any, y: any = {}) => { const g = gigBase({ id: "g_d" + ++n, ...x, date, ...y }); d.gigs.push(g); return g; };
  const paid = (date: string, x: any, how = "Check", y: any = {}) => G(date, x, { status: "paid", payments: [{ amount: y.pay || x.pay, method: how, date }], ...y });
  const sent = (off: number, sentOff: number, terms: number, x: any, y: any = {}) => G(ago(off), x, { status: "invoiced", invoice: { sentAt: ago(sentOff), terms, items: null }, ...y });
  // Two months back and older, all at least 63 days ago, so they can never land in this month or last month.
  for (let o = -70; o > -355; o -= 28) paid(ago(o), kettle, o % 3 ? "Cash" : "Venmo", { tips: 20 + (-o % 4) * 5, ...(o === -210 ? { pay: 500, locks: { pay: true } } : {}) });
  for (let o = -76; o > -355; o -= 42) paid(ago(o), vine, "Venmo");
  for (let o = -84; o > -355; o -= 42) paid(ago(o), brew, "Check", { pool: 90, poolN: 3 });
  [-100, -146, -200, -270].forEach(o => paid(ago(o), lodge)); [-152, -180, -208, -236, -264, -292].forEach(o => paid(ago(o), cannery, "Cash")); [-79, -110, -141, -172, -203].forEach(o => paid(ago(o), books, "Venmo")); [-82, -115].forEach(o => paid(ago(o), turnip, "Cash"));
  [-128, -186, -243].forEach(o => paid(ago(o), wedding, "Check", { invoice: { sentAt: ago(o - 20), terms: 14, items: null } })); [-160, -230].forEach(o => paid(ago(o), badger, "Check")); paid(ago(-131), dock);
  paid(ago(-98), { ...party, title: "Big Dipper Picnic", venueId: "v_green", start: "12:00", end: "15:00", loadIn: "10:00", pay: 3000 }); paid(ago(-140), { title: "Harbor Days Main Stage", clientId: "c_harbor", venueId: "v_green", act: "b_mm", lineupId: "l_trio", start: "15:00", end: "16:30", pay: 1200 });
  // Invoices in every state.
  sent(-95, -93, 14, badger);                                    // late, the oldest
  sent(-72, -70, 45, dock);                                      // late, a little
  sent(-64, -38, 60, lodge);                                     // sent, not due yet
  G(ago(-66), ellery);                                           // played, still to send
  G(ago(-80), wedding, { status: "paid", invoice: { sentAt: ago(-78), terms: 14, items: null }, payments: [{ amount: 500, method: "Venmo", date: ago(-120), note: "Deposit" }, { amount: 1900, method: "Check", date: t, note: "The rest" }] });   // the last of it came in today
  // Last month: two small gigs, whatever day it is now. This month: every few days up to now.
  const m1 = t.slice(0, 8) + "01", lm = addD(m1, -1).slice(0, 8);
  paid(lm + "06", vine, "Venmo"); paid(lm + "15", kettle, "Cash", { tips: 10 });
  ([[-3, vine], [-6, kettle], [-10, lodge], [-13, vine], [-17, kettle], [-20, brew], [-25, lodge], [-28, kettle]] as [number, any][]).forEach(([o, x]) => { if (ago(o) >= m1) paid(ago(o), x, x === brew ? "Check" : "Venmo", x === kettle && o < -6 ? { tips: 30 } : {}); });
  G(ago(-1), brew);                                              // last night: played, not paid, split three ways
  G(ago(0), party, { status: "booked", call: "18:00", notes: "Theo meets you at the loading dock." });   // tonight
  ([[2, vine], [4, kettle], [8, brew], [11, lodge], [15, badger, { status: "inquiry" }], [18, kettle], [22, vine], [25, party, { title: "Big Dipper Awards Night", pay: 3200 }], [29, brew], [32, kettle], [36, vine], [43, dock, { status: "inquiry" }], [50, wedding, { payments: [{ amount: 500, method: "Venmo", date: ago(-70), note: "Deposit" }] }], [64, wedding]] as [number, any, any?][])
    // Nothing on this coming Saturday: that's the day somebody texts about (job 2).
    .forEach(([o, x, y]) => G(ago(o < 7 && new Date(ago(o) + "T12:00").getDay() === 6 ? o + 1 : o), x, y || {}));
  // What it costs, and what's in the van.
  const E = (off: number, cat: string, sub: string, name: string, amount: number, x: any = {}) => ({ id: "e_" + -off, cat, sub, name, amount, date: ago(off), note: "", ...x });
  d.expenses = [E(-1, "travel", "", "Parking", 8, { gigId: d.gigs.find((g: any) => g.date === ago(-1)).id }), E(-68, "mkt", "print", "Posters", 46), E(-90, "mkt", "web", "Website, One Year", 144), E(-104, "other", "", "Strings and Sticks", 38), E(-133, "mkt", "ads", "Social Media Ad", 30), E(-190, "other", "", "Insurance for Gear", 210), E(-255, "travel", "", "Van Tires", 420)];
  d.gear = ([["Hollow Body Guitar", "inst", 1450, "", "Guitar Case"], ["Acoustic Guitar", "inst", 980, "", "Guitar Case"], ["Small PA, Pair", "sound", 840, ago(-220), ""], ["Mixer, 8 Channels", "sound", 310, ago(-150), "Black Crate"], ["Vocal Mics, 3", "sound", 285, ago(-150), "Black Crate"], ["Cables, 10", "sound", 95, ago(-88), "Black Crate"], ["String Lights", "misc", 40, ago(-88), "Merch Bin"]] as any[]).map(([name, kind, price, date, bag], i) => ({ id: "gear_" + (i + 1), name, kind, price, date, bag, note: "" }));
  d.campaigns = [{ id: "camp_market", name: "Markets", kind: "quiet", days: 45, month: 0, off: [], clientIds: ["c_turnip"], say: "", at: ago(-200) }, { id: "camp_fair", name: "Festival Season", kind: "year", days: 90, month: (+t.slice(5, 7) + 2) % 12, off: [], clientIds: ["c_harbor"], say: "", at: ago(-200) }];
  return migrate(d);
}

export const PERSONAS: Persona[] = [
  { id: "A", name: "Brand new", blurb: "Knows nothing. Wants to be done in two minutes.", make: () => migrate(blank()) },
  { id: "B", name: "Plays in other people's bands", blurb: "When, where and what it pays. Drummer Mode.", make: drummer },
  { id: "C", name: "Fresh from a calendar", blurb: "40 gigs brought in from a calendar, no pay or clients filled in.", make: imported },
  { id: "D", name: "Band leader", blurb: "Tracks everything: splits, invoices, expenses, follow-ups. Manager Mode.", make: leader },
];
// Person A a little later, for the jobs that need it. Not on "Try it as": A2 = through setup, no gigs yet; A3 = three gigs in, one tonight.
export const STAGES: Persona[] = [
  { id: "A2", name: "Brand new, set up", blurb: "Through setup, no gigs yet.", make: () => migrate(afterSetup()) },
  { id: "A3", name: "Brand new, three gigs in", blurb: "Three gigs added by hand, one tonight.", make: fewGigs },
];
