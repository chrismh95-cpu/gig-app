// A gig's data is its own (Christopher, Dec 25). With real taps, in the app exactly as it ships:
//  - a change to a lineup, a split rule, a client's terms asks first, with the count, and Cancel changes nothing;
//  - played gigs keep the split they had, whatever happens to the lineup, the band or the people in it;
//  - "all of them" after a pay change leaves played and paid gigs alone, and Picky says so in the pop-up;
//  - a new gig saved as Paid has its payment.
// Every test also checks: no page errors, nothing wider than the screen, no box that scrolls on its own.
import { afterAll, afterEach, beforeAll, expect, test } from "vitest";
import { Phone, startAll, stopAll } from "./phone";
Phone.picks = null;   // nothing picked: exactly what a phone gets

beforeAll(startAll, 60000); afterAll(stopAll);
let ph: Phone; afterEach(async () => { await ph?.close(); });
const js = <T = any>(code: string): Promise<T> => ph.page.evaluate(code) as Promise<T>;
async function tap(sel: string, text = "") {
  const b = await ph.run(([sel, text]: string[]) => {
    const e = [...document.querySelectorAll(sel)].filter(x => x.getClientRects().length && !(x as HTMLElement).closest("[inert]") && (!text || x.textContent!.includes(text)))[0] as HTMLElement;
    if (!e) return null; e.scrollIntoView({ block: "center" }); const r = e.getBoundingClientRect(), x = r.x + r.width / 2, y = r.y + r.height / 2, hit = document.elementFromPoint(x, y);
    return [x, y, hit && (e === hit || e.contains(hit) || hit.contains(e)) ? 1 : 0];
  }, [sel, text]);
  if (!b) throw new Error(`nothing to tap: ${sel} ${text}`);
  expect(b[2], `${sel} ${text} isn't covered by something else`).toBe(1);
  await ph.wait(40); await ph.down([b[0], b[1]]); await ph.wait(30); await ph.up(); await ph.wait(360);
}
const text = (sel = "#app") => ph.run((s: string) => (document.querySelector(s) as HTMLElement)?.innerText.replace(/\s+/g, " ").trim() || "", sel);
const has = (sel: string) => ph.run((s: string) => [...document.querySelectorAll(s)].some(e => e.getClientRects().length), sel);
// Type into a box the way a person does, then put the keyboard away so the Save bar is back.
async function type(sel: string, v: string) { await tap(sel); await js(`document.querySelector(${JSON.stringify(sel)}).select()`); await ph.page.keyboard.type(v); await ph.done("#sheet .ov:last-child .sbtn"); await ph.wait(120); }
// One of the app's own pick lists: tap the box, then the choice.
async function pick(sel: string, choice: string) { await tap(sel); if (await has("#pk_q")) { await ph.page.fill("#pk_q", choice); await ph.wait(120); } await tap("#sheet .pkov .pk-o", choice); }
async function sound(where: string) {
  expect(ph.errors, where).toEqual([]);
  expect(await ph.sideways(), where + ": sideways").toEqual({ canPan: 0, scrolledX: 0, wider: 0 });
  expect(await ph.run(() => [...document.querySelectorAll("#app *")].filter(e => /auto|scroll/.test(getComputedStyle(e).overflowY) && e.scrollHeight > e.clientHeight + 1).length), where + ": a box that scrolls").toBe(0);
}
// One of the made-up people as the phone's own data: a bandleader with two bands, linked gigs and years of played ones.
async function as(who = "D") {
  ph = await Phone.open();
  await js(`localStorage.setItem("gig-app-data", JSON.stringify(PERSONAS.find(p => p.id === "${who}").make()))`);
  await ph.page.reload(); await ph.page.waitForFunction(() => !!document.querySelector("#app")?.innerHTML); await ph.wait(250);
}
// What every gig pays out and brings home, to see what moved.
const money = () => js<Record<string, string>>(`Object.fromEntries(D.gigs.map(g => [g.id, [g.pay, takeHome(g), g.status, g.lineupId, g.act, JSON.stringify(g.payouts), paidTotal(g)].join("|")]))`);
const moved = (a: Record<string, string>, b: Record<string, string>) => Object.keys(a).filter(k => a[k] !== b[k]);
const BAND = "b_pl", DUO = "l_duo";   // The Paper Lanterns: Duo (you + Tess) and Full Band
const duo = (when: "<" | ">=") => js<string[]>(`D.gigs.filter(g => g.act === "${BAND}" && g.lineupId === "${DUO}" && g.date ${when} today() && g.status !== "cancelled" && +g.pay && follows(g)).map(g => g.id)`);

test("adding a player to a lineup asks first, with the count; Cancel changes nothing; Change them leaves every played gig as it was", async () => {
  await as(); const played = await duo("<"), coming = await duo(">="), was = await money(); expect(played.length).toBeGreaterThan(3); expect(coming.length).toBeGreaterThan(1);
  await js(`openPeople("band","${BAND}")`); await ph.wait(300); await tap(`#app [onclick^="lineupForm('${BAND}','${DUO}')"]`); expect(await text("#sheet h2")).toBe("Edit lineup");
  await tap("#pick label.check", "Otis"); await tap("#sheet .sbtn");
  expect(await text("#ask_t")).toBe(`This changes ${coming.length} upcoming gigs`);
  expect(await text("#ask")).toContain("Their split follows The Paper Lanterns's new lineup. Gigs you've already played keep the split they had. Gigs with their own split (locked) don't change.");
  expect(await text("#ask_yes")).toBe("Change them"); await tap("#ask_no");
  // Cancel: the pop-up is still there with the tick in it, and nothing was written.
  expect(await text("#sheet h2")).toBe("Edit lineup"); expect(moved(was, await money())).toEqual([]); expect(await js(`band("${BAND}").lineups[0].members.length`)).toBe(2);
  await tap("#sheet .sbtn"); await tap("#ask_yes"); expect(await has("#sheet .ov")).toBe(false); expect(await js(`band("${BAND}").lineups[0].members.length`)).toBe(3);
  const now = await money(); expect(moved(was, now).sort()).toEqual([...coming].sort());   // every gig still to come, and nothing else
  played.forEach(id => expect(now[id]).toBe(was[id])); expect(+now[coming[0]].split("|")[1]).toBeLessThan(+was[coming[0]].split("|")[1]);
  // Closing and opening the app again (every split is looked at on the way in) moves nothing either.
  await ph.page.reload(); await ph.page.waitForFunction(() => !!document.querySelector("#app")?.innerHTML); await ph.wait(250); expect(moved(now, await money())).toEqual([]);
  // A name change alone moves no money, so there's nothing to ask.
  await js(`openPeople("band","${BAND}")`); await ph.wait(300); await tap(`#app [onclick^="lineupForm('${BAND}','${DUO}')"]`); await type("#l_name", "Trio"); await tap("#sheet .sbtn");
  expect(await has("#ask")).toBe(false); expect(await js(`band("${BAND}").lineups[0].name`)).toBe("Trio"); await sound("lineup");
});

test("a split rule asks the same way, saved or deleted; editing a note on a played gig never moves its money", async () => {
  await as(); const was = await money(), up = await js<string[]>(`D.gigs.filter(g => g.act === "${BAND}" && g.date >= today() && g.status !== "cancelled" && +g.pay && +g.pay < 1500 && follows(g)).map(g => g.id)`);
  // The rule for gigs under $1,500: $50 to the house sound first.
  await js(`openPeople("band","${BAND}")`); await ph.wait(300); await tap(`#app [onclick^="ruleForm('${BAND}','r_any')"]`); await tap("#sheet .lnk", "Add someone"); await pick("#rf_oth_w0", "Other (just a name)");
  await type("#rf_oth_n0", "House Sound"); await type("#rf_oth_a0", "50"); await tap("#sheet .sbtn");
  expect(await text("#ask_t")).toBe(`This changes ${up.length} upcoming gigs`); expect(await text("#ask")).toContain("Their split follows The Paper Lanterns's new split rules. Gigs you've already played keep the split they had.");
  await tap("#ask_no"); expect(moved(was, await money())).toEqual([]); expect(await text("#sheet h2")).toBe("Edit split rule");
  await tap("#sheet .sbtn"); await tap("#ask_yes"); const now = await money(); expect(moved(was, now).sort()).toEqual([...up].sort());
  // A note on a played gig: saved, and the split it had stays.
  const old = (await duo("<"))[0]; await js(`openGig("${old}")`); await ph.wait(300); await tap('.drow[data-r="notes"] .dl'); await type("#g_notes", "Encore twice"); await tap("#sheet .sbtn"); await ph.wait(200);
  if (await has("#sheet .ov")) await tap("#sheet .shtop .back");   // linked: only this gig
  expect(await js(`gig("${old}").notes`)).toBe("Encore twice"); expect((await money())[old]).toBe(was[old]);
  // Taking the rule out again asks too.
  await js(`openPeople("band","${BAND}")`); await ph.wait(300); await tap(`#app [onclick^="ruleForm('${BAND}','r_any')"]`); await tap("#sheet .btn2.danger", "Delete rule");
  expect(await text("#ask_t")).toBe(`This changes ${up.length} upcoming gigs`); await tap("#ask_yes"); const end = await money(); up.forEach(id => expect(end[id]).not.toBe(now[id])); expect(end[old]).toBe(was[old]); await sound("rule");
});

test("a flat rate that's someone's whole pay, in a band with more than one lineup: the rest stays on Split evenly, among whoever played", async () => {
  await as(); await js(`D.gigs.push({ id: "fb1", title: "Barn Dance", date: "2027-01-20", start: "19:00", end: "22:00", loadIn: "", clientId: "", venueId: "", roomId: "", act: "${BAND}", lineupId: "l_full", pay: 900, status: "booked", notes: "", payouts: [], invoice: null, payments: [] }); save()`);
  await js(`openPeople("band","${BAND}")`); await ph.wait(300); await tap(`#app [onclick^="ruleForm('${BAND}','r_any')"]`); await tap("#rf_addsp");
  await type("#rf_sp_a0", "150");   // you: $150 a night, whatever the gig pays
  expect(await js(`RF.rest`)).toBe("even"); expect(await has(".rf_p")).toBe(false); expect(await text("#rf_sp .rf-n")).toBe("$150 and that's it. The others split the rest."); expect(await text("#rf_sum")).toMatch(/^\$150 to .* first, then the rest split evenly among the others\.$/);
  await type("#rf_sp_a0", "60"); expect(await text("#rf_sp .rf-n")).toBe("$60, plus a share of the rest."); await type("#rf_sp_a0", "150");
  await tap("#sheet .sbtn"); await tap("#ask_yes"); expect(await js(`JSON.stringify(band("${BAND}").rules.find(r => r.id === "r_any").top)`)).toBe('[{"who":"me","amount":150,"whole":true}]');
  expect(await text("#b_split+.card")).toContain("$150 to Dana Reyes (you) first, then the rest split evenly among the others".replace("Dana Reyes", await js(`mus("me").name`)));
  // A full-band night and a duo night still to come: you get your $150 either way, and nobody who played gets nothing.
  const full = await js<any>(`(g => [g.pay, takeHome(g), g.payouts.map(p => p.amount)])(gig("fb1"))`);
  expect(full[1]).toBe(150); expect(full[2].length).toBe(3); expect(Math.max(...full[2]) - Math.min(...full[2])).toBeLessThan(0.02);
  const two = await js<any>(`(g => [g.pay, takeHome(g), g.payouts.map(p => p.amount)])(D.gigs.find(g => g.act === "${BAND}" && g.lineupId === "${DUO}" && g.date >= today() && +g.pay && follows(g) && g.tips == null))`); expect(two[1]).toBe(150); expect(two[2]).toEqual([two[0] - 150]);
  // By percent, picked by hand: the list says what happens on a night someone else plays.
  await tap(`#app [onclick^="ruleForm('${BAND}','r_any')"]`); await tap("#rf_seg button", "By percent"); expect(await text("#rf_wide")).toBe("On a night someone else plays too (another lineup, a sub), they get an even share and these percents split what's left. Whoever didn't play isn't counted."); await sound("rule form");
});

test("deleting a lineup: asks where the gigs still to come go, moves them, and played gigs keep what everyone was paid", async () => {
  await as(); await js(`band("${BAND}").lineups.push({ id: "l_three", name: "Three Piece", members: ["me", "m_tess", "m_otis"] }); save()`);
  const played = await duo("<"), coming = await duo(">="), was = await money();
  await js(`openPeople("band","${BAND}")`); await ph.wait(300); await tap(`#app [onclick^="lineupForm('${BAND}','${DUO}')"]`); await tap("#sheet .btn2.danger", "Delete lineup");
  // Two lineups left: which one do the gigs still to come move to?
  expect(await text("#sheet .ov:last-child h2")).toBe("Delete this lineup"); expect(await text("#sheet .ov:last-child .hint")).toBe(`${coming.length} upcoming gigs use Duo. Which lineup should they move to?`);
  await tap("#dl_to .row", "Three Piece");
  expect(await text("#ask_t")).toBe("Delete this lineup?"); expect(await text("#ask")).toContain(`${coming.length} upcoming gigs use it. They move to Three Piece, and their split follows that lineup.`); expect(await text("#ask")).toContain(`${played.length} played gigs keep what everyone was paid.`);
  await tap("#ask_no"); expect(moved(was, await money())).toEqual([]); expect(await js(`band("${BAND}").lineups.length`)).toBe(3);
  await tap("#sheet .btn2.danger", "Delete lineup"); await tap("#dl_to .row", "Three Piece"); await tap("#ask_yes"); expect(await js(`band("${BAND}").lineups.map(l => l.id).join()`)).toBe("l_full,l_three");
  const now = await money(), part = (s: string, i: number) => s.split("|")[i];
  played.forEach(id => { expect(part(now[id], 1)).toBe(part(was[id], 1)); expect(part(now[id], 5).replace(/,"rule":true/g, "")).toBe(part(was[id], 5).replace(/,"rule":true/g, "")); });   // same take-home, same names and amounts
  coming.forEach(id => { expect(part(now[id], 3)).toBe("l_three"); expect(JSON.parse(part(now[id], 5)).length).toBe(2); });
  // Later, the pay of one of those played gigs is corrected: what the others got doesn't budge.
  await js(`openGig("${played[0]}")`); await ph.wait(300); const pay = +part(was[played[0]], 0); await tap('.drow[data-r="pay"] .dl'); await type("#g_pay", String(pay + 20)); await tap("#sheet .sbtn"); await ph.wait(200);
  if (await has("#sheet .ov")) await tap("#sheet .shtop .back");
  const end = await money(); expect(part(end[played[0]], 0)).toBe(String(pay + 20)); expect(part(end[played[0]], 5)).toBe(part(now[played[0]], 5)); await sound("delete lineup");
});

test("deleting a musician or a band says what happens to gigs first, and played gigs keep every name and amount", async () => {
  await as(); const was = await money(), mine = await js<string[]>(`D.gigs.filter(g => g.act === "${BAND}" && g.date < today() && (g.payouts || []).some(p => p.name.startsWith("Otis"))).map(g => g.id)`); expect(mine.length).toBeGreaterThan(1);
  const up = await js<number>(`splitMoves(D.bands.map(b => ({ ...b, lineups: b.lineups.map(l => ({ ...l, members: l.members.filter(x => x !== "m_otis") })) })), "m_otis").length`); expect(up).toBeGreaterThan(0);
  await js(`openPeople("musician","m_otis")`); await ph.wait(300); await tap("#app .btn2.danger", "Delete musician");
  expect(await text("#ask")).toContain("They come out of every lineup and backup list."); expect(await text("#ask")).toContain(`This changes ${up} upcoming gig${up === 1 ? "" : "s"}: ${up === 1 ? "its" : "their"} split follows the lineup without Otis`); expect(await text("#ask")).toMatch(/\d+ played gigs keep what everyone was paid\./);
  await tap("#ask_no"); expect(moved(was, await money())).toEqual([]); expect(await js(`!!mus("m_otis")`)).toBe(true);
  await tap("#app .btn2.danger", "Delete musician"); await tap("#ask_yes"); expect(await js(`!!mus("m_otis")`)).toBe(false);
  const now = await money(), part = (s: string, i: number) => s.split("|")[i];
  mine.forEach(id => { expect(part(now[id], 1)).toBe(part(was[id], 1)); expect(part(now[id], 5)).toContain("Otis"); });
  // The band goes too: its gigs are Solo now, and still pay out what they paid out.
  const all = await js<string[]>(`D.gigs.filter(g => g.act === "${BAND}" && g.status !== "cancelled").map(g => g.id)`), pl = await js<number>(`D.gigs.filter(g => g.act === "${BAND}" && g.status !== "cancelled" && g.date < today()).length`);
  await js(`openPeople("band","${BAND}")`); await ph.wait(300); await tap("#app .btn2.danger", "Delete band");
  expect(await text("#ask")).toContain("Its gigs stay, marked Solo."); expect(await text("#ask")).toContain(`${pl} played gigs keep what everyone was paid.`); expect(await text("#ask")).toContain(`${all.length - pl} upcoming gigs keep the split they have now.`);
  await tap("#ask_yes"); const end = await money(); all.forEach(id => { expect(part(end[id], 4)).toBe("solo"); expect(part(end[id], 1)).toBe(part(now[id], 1)); });
  // And a note on one of them, edited later, doesn't wipe what the others got (it used to).
  await js(`openGig("${mine[0]}")`); await ph.wait(300); await tap('.drow[data-r="notes"] .dl'); await type("#g_notes", "Still paid out"); await tap("#sheet .sbtn"); await ph.wait(200); if (await has("#sheet .ov")) await tap("#sheet .shtop .back");
  expect(part((await money())[mine[0]], 1)).toBe(part(was[mine[0]], 1)); await sound("deletes");
});

// Six gigs with the same name, not linked: two played and paid, one played and owed, one paid ahead, two still to come.
const PORCH = `{ const mk = (id, date, status) => D.gigs.push({ id, title: "Porch Session", date, start: "19:00", end: "22:00", loadIn: "", clientId: D.clients[0].id, venueId: "", roomId: "", act: "solo", lineupId: "", pay: 300, status, notes: "", payouts: [], invoice: null, payments: status === "paid" ? [{ amount: 300, method: "Cash", date: date < today() ? date : today(), note: "" }] : [] });
  mk("p1", "2026-10-03", "paid"); mk("p2", "2026-11-07", "paid"); mk("p3", "2026-12-05", "booked"); mk("u1", "2027-01-09", "booked"); mk("u2", "2027-02-06", "booked"); mk("u3", "2027-03-06", "paid"); save(); }`;
const porch = () => js<string>(`["p1", "p2", "p3", "u1", "u2", "u3"].map(id => [gig(id).pay, gig(id).status, paidTotal(gig(id))].join("/")).join(" ")`);
async function newPay(id: string, v: string) { await js(`openGig("${id}")`); await ph.wait(300); await tap('.drow[data-r="pay"] .dl'); await type("#g_pay", v); await tap("#sheet .sbtn"); await ph.wait(200); }

test("Change the others too? after a pay change: Picky says what changes and what's left alone, and paid gigs stay paid", async () => {
  await as(); await js(PORCH); await newPay("u1", "350");
  expect(await text("#sheet h2")).toBe("Change the others too?"); expect(await has("#prop_say .pks .pk")).toBe(true);
  expect(await text("#prop_say")).toBe("The button below changes the pay for 1 of the 5 other gigs called “Porch Session”. 4 already played or paid keep their pay. Locked fields won't be changed. To change one of those too, tap Pick which…");
  expect(await text("#prop_all")).toBe("Change 1 of the 5"); await tap("#prop_all");
  expect(await porch()).toBe("300/paid/300 300/paid/300 300/booked/0 350/booked/0 350/booked/0 300/paid/300");
  // Pick which: the ones "all" would change are ticked; ticking a paid one changes it on purpose, and he says what that means.
  await newPay("u1", "400"); await tap("#sheet .btn2", "Pick which");
  expect(await text("#sheet .pkb")).toBe("You're changing the pay on every gig you tick. One that's already played or paid changes too if you tick it: a paid gig can end up owing the difference.");
  expect(await js(`[...document.querySelectorAll(".ppick:checked")].map(i => i.value).join()`)).toBe("u2");
  await tap('#sheet label.check:has(.ppick[value="p1"])');
  expect(await js(`[...document.querySelectorAll(".ppick:checked")].length`)).toBe(2); await tap("#sheet .sbtn");
  expect(await porch()).toBe("400/booked/300 300/paid/300 300/booked/0 400/booked/0 400/booked/0 300/paid/300");
  // With Picky switched off the same words are there, as a plain line.
  await js(`D.settings.pickyOff = true; save()`); await newPay("u1", "425"); expect(await has("#prop_say .pk")).toBe(false); expect(await text("#prop_say p.hint")).toMatch(/^The button below changes the pay for 1 of the 5 other gigs called “Porch Session”\. 4 already played or paid keep their pay\. Locked fields won't be changed\./);
  await tap("#sheet .btn", "Only this gig"); expect(await porch()).toBe("400/booked/300 300/paid/300 300/booked/0 425/booked/0 400/booked/0 300/paid/300"); await sound("change the others");
});

test("All linked gigs after a pay change: the question says how many keep their pay, and no paid gig goes back to owing", async () => {
  await as(); const L = "lk_kettle", id = await js<string>(`linked("${L}").filter(g => g.date > today() && !paidUp(g)).sort((a, b) => a.date.localeCompare(b.date))[0].id`);
  const others = `linked("${L}").filter(g => g.id !== "${id}")`, n = await js<number>(`${others}.length`), kept = await js<number>(`${others}.filter(g => keepsOwn(g, "pay")).length`), was = await money(); expect(kept).toBeGreaterThan(3); expect(n - kept).toBeGreaterThan(0);
  const paid = await js<string[]>(`linked("${L}").filter(g => g.status === "paid").map(g => g.id)`), open = await js<string[]>(`${others}.filter(g => !keepsOwn(g, "pay")).map(g => g.id)`);
  await newPay(id, "475"); expect(await text("#sheet h2")).toBe("This gig is linked"); await tap("#sheet .btn2", "linked gigs…");
  expect(await text("#ask_t")).toBe(`Change the pay on all ${n + 1} gigs?`); expect(await has("#ask .pks .pk")).toBe(true);
  expect(await text("#ask .pkb")).toBe(`You're changing the pay for ${n - kept} of the ${n} other gigs linked as “Kettle Night”. ${kept} already played or paid keep their pay. Locked fields won't be changed.`);
  await tap("#ask_no"); expect(moved(was, await money())).toEqual([id]); expect(await text("#sheet h2")).toBe("This gig is linked");   // only the gig you edited, so far
  await tap("#sheet .btn2", "linked gigs…"); await tap("#ask_yes"); const now = await money(), part = (s: string, i: number) => s.split("|")[i];
  paid.forEach(g => { expect(part(now[g], 2)).toBe("paid"); expect(part(now[g], 0)).toBe(part(was[g], 0)); expect(now[g]).toBe(was[g]); });
  open.forEach(g => expect(part(now[g], 0)).toBe("475")); expect(moved(was, now).sort()).toEqual([id, ...open].sort());
  expect(await js(`link("${L}").d.pay`)).toBe(475); await sound("linked");
});

test("the Select bar says what it's about to write on the gigs you ticked", async () => {
  await as(); await js(PORCH); await js(`seeGigs("client", D.clients[0].id, "all"); selStart("gigs")`); await ph.wait(300);
  await js(`["p1", "p3", "u1", "u2"].forEach(id => { const i = document.querySelector('input.gsel[value="' + id + '"]'); i.checked = true; selTog(id, true); })`);
  await tap(".selbar .btn2", "Status…"); expect(await text("#sheet .pkb")).toBe("You're changing the status of all 4 selected gigs. Inquiry and Cancelled change every one, paid ones too. Booked leaves invoiced and paid gigs as they are."); await tap("#sheet .shtop .back");
  await tap(".selbar .btn2", "Invoiced"); expect(await text("#ask_t")).toBe("Mark 3 gigs invoiced?");
  expect(await text("#ask .pkb")).toBe("You're marking 3 of the 4 selected gigs as invoiced, dated the day of the gig (today for one still to come). 1 already invoiced, paid or not booked won't change.");
  await tap("#ask_no"); expect(await porch()).toBe("300/paid/300 300/paid/300 300/booked/0 300/booked/0 300/booked/0 300/paid/300");
  await tap("#selP"); expect(await text("#ask_t")).toBe("Mark 3 gigs paid?"); expect(await text("#ask .pkb")).toBe("You're marking 3 of the 4 selected gigs paid: $900 in all, recorded with today's date. 1 already paid or cancelled won't change.");
  await tap("#ask_yes"); expect(await porch()).toBe("300/paid/300 300/paid/300 300/paid/300 300/paid/300 300/paid/300 300/paid/300"); await sound("select");
});

test("a client's payment terms and auto invoice ask before they change gigs, with the count", async () => {
  // A client of their own: two gigs played and not invoiced yet, two still to come, one paid.
  await as(); const c = "c_porch"; await js(`{ D.clients.push({ id: "${c}", name: "Porch People", kind: "", city: "", contacts: [], notes: "" });
    [["q1", "2026-11-20", "booked"], ["q2", "2026-12-04", "booked"], ["q3", "2027-01-15", "booked"], ["q4", "2027-02-12", "booked"], ["q5", "2026-10-09", "paid"]].forEach(([id, date, status]) => D.gigs.push({ id, title: "Porch Party", date, start: "19:00", end: "22:00", loadIn: "", clientId: "${c}", venueId: "", roomId: "", act: "solo", lineupId: "", pay: 300, status, notes: "", payouts: [], invoice: null, payments: status === "paid" ? [{ amount: 300, method: "Cash", date, note: "" }] : [] })); save(); }`);
  const due = 4, owed = 2;
  const name = await js<string>(`client("${c}").name`), was = await js<string>(`JSON.stringify(D)`);
  await js(`openPeople("client","${c}")`); await ph.wait(300); await tap("#c_due"); await pick("#c_terms", "In 60 days"); await tap("#sheet .sbtn");
  expect(await text("#ask_t")).toBe(`This changes when ${due} gigs are due`); expect(await text("#ask")).toContain(`Unpaid gigs with ${name} go from due`); expect(await text("#ask")).toContain("to due in 60 days. Invoices already sent keep the terms printed on them. Gigs with their own terms (locked) don't change.");
  await tap("#ask_no"); expect(await js(`JSON.stringify(D)`)).toBe(was); await tap("#sheet .sbtn"); await tap("#ask_yes"); expect(await js(`client("${c}").terms`)).toBe(60);
  // Auto invoice: every played, unpaid gig of theirs would be marked as awaiting payment.
  const before = await js<string>(`JSON.stringify(D)`); await tap('#app [onchange^="setAutoInv"] + i, #app .switch:has([onchange^="setAutoInv"])');
  expect(await text("#ask_t")).toBe(`This changes ${owed} played gigs`); expect(await text("#ask")).toContain("They're marked as awaiting payment, as if invoiced the day of the gig. Gigs that are paid or already invoiced don't change.");
  await tap("#ask_no"); expect(await js(`JSON.stringify(D)`)).toBe(before); expect(await js(`document.querySelector('#app [onchange^="setAutoInv"]').checked`)).toBe(false);
  await tap('#app [onchange^="setAutoInv"] + i, #app .switch:has([onchange^="setAutoInv"])'); await tap("#ask_yes"); expect(await js(`D.gigs.filter(g => g.clientId === "${c}" && g.invoice && g.invoice.auto && g.status === "invoiced").length`)).toBe(owed); await sound("client");
});

test("a new gig saved as Paid has its payment, so the money shows as come in", async () => {
  await as(); const got = () => js<number>(`D.gigs.reduce((a, g) => a + (g.payments || []).filter(p => p.date.slice(0, 7) === "2026-12").reduce((s, p) => s + +p.amount, 0), 0)`), was = await got();
  await js(`tab("gigs")`); await ph.wait(200); await tap('#app [onclick^="gigForm()"]'); await tap("#sheet .ra-all");
  await type("#g_title", "Paid Up Front"); await js(`{ const d = document.querySelector("#g_date"); d.value = "2026-12-12"; d.dispatchEvent(new Event("input", { bubbles: true })); d.dispatchEvent(new Event("change", { bubbles: true })); }`);
  await type("#g_pay", "275"); await pick("#g_client", "No client"); await pick("#g_act", "Solo"); await pick("#g_status", "Paid"); await tap("#sheet .sbtn");
  const g = await js<any>(`(g => ({ st: g.status, pay: g.pay, pays: g.payments }))(D.gigs.find(g => g.title === "Paid Up Front"))`);
  expect(g).toEqual({ st: "paid", pay: 275, pays: [{ amount: 275, method: "Other", date: "2026-12-12", note: "Marked paid" }] }); expect(await got()).toBe(was + 275); await sound("new paid gig");
});
