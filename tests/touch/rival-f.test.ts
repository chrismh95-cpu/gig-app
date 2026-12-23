// The Frankenstein: "Your call" underneath, "Tonight"'s fast paths on top, and the fixes for what every version got wrong.
// Real touches on the pretend phone. Every test also checks: no page errors, nothing wider than the screen, no box that scrolls on its own.
import { afterAll, afterEach, beforeAll, expect, test } from "vitest";
import { Phone, startAll, stopAll } from "./phone";
Phone.picks = { all: "f" };   // this file runs on the Frankenstein as a whole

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
const text = (sel = "#app") => ph.run((s: string) => (document.querySelector(s) as HTMLElement)?.innerText || "", sel);
async function sound(where: string) {
  expect(ph.errors, where).toEqual([]);
  expect(await ph.sideways(), where + ": sideways").toEqual({ canPan: 0, scrolledX: 0, wider: 0 });
  expect(await ph.run(() => [...document.querySelectorAll("#app *")].filter(e => /auto|scroll/.test(getComputedStyle(e).overflowY) && e.scrollHeight > e.clientHeight + 1).length), where + ": a box that scrolls").toBe(0);
}
// One of the four made-up people, on the plain address: the phone's own copy is swapped and the app opened again.
async function as(who: string, device = "iPhone 14") {
  ph = await Phone.open(device);
  await js(`localStorage.setItem(ownKey("gig-app-data"), JSON.stringify(PERSONAS.find(p => p.id === "${who}").make()))`);
  await ph.page.reload(); await ph.page.waitForFunction(() => !!document.querySelector("#app")?.innerHTML); await ph.wait(250);
}

test("a brand-new sideman gets through setup: return moves on, and who calls them becomes their first clients", async () => {
  ph = await Phone.open("iPhone 14", true);
  expect(await text("#wiz")).toContain("What do you do?");
  await tap("#wiz .opt", "other people's bands"); expect(await text("#wiz")).toContain("What should we call you?");
  await tap("#su_name"); await ph.page.keyboard.type("casey"); await ph.page.keyboard.press("Enter"); await ph.wait(150);
  expect(await js("document.activeElement.id")).toBe("su_who");
  await ph.page.keyboard.type("marty, the wet socks"); await ph.page.keyboard.press("Enter"); await ph.wait(400);
  expect(await text("#wiz")).toContain("Where are your gigs now?");
  await tap("#wiz .opt", "Nothing booked");
  expect(await js("!!document.querySelector('#wiz')")).toBe(false);
  expect(await text()).toContain("Hey Casey"); expect(await text()).toContain("No gigs yet");
  expect(await js("[D.settings.level, D.settings.plays, D.clients.map(c => c.name).join('|')].join()")).toBe("simple,hired,Marty|The Wet Socks");
  await sound("after setup");
}, 60000);

test("setup with the keyboard up: a Next button sits under the box, and a band leader lands on the box to say a gig", async () => {
  ph = await Phone.open("iPhone SE", true);
  await tap("#wiz .opt", "I run a band"); expect(await js("getComputedStyle(document.querySelector('.fk-next')).display")).toBe("none");
  await tap("#su_name"); await ph.page.keyboard.type("jo"); await tap("#su_band1"); await ph.page.keyboard.type("the test pilots"); await ph.wait(100);
  expect(await js("document.documentElement.classList.contains('typing')")).toBe(true);
  expect(await js("getComputedStyle(document.querySelector('.fk-next')).display")).not.toBe("none");
  await tap(".fk-next"); expect(await text("#wiz")).toContain("Where are your gigs now?");
  await tap("#wiz .opt", "In my texts"); expect(await text("#sheet")).toMatch(/say it like/i);
  expect(await js("[D.settings.name, D.settings.level, D.bands.map(b => b.name).join()].join('|')")).toBe("Jo|advanced|The Test Pilots"); await sound("setup, band leader");
}, 60000);

test("say a gig: the name left over is who booked it, and the lineup is the one you named", async () => {
  await as("D");
  const tess = await js<string>("(() => { const b = D.bands[0], l = b.lineups.find(l => l.members.length === 2); const o = D.musicians.find(m => l.members.includes(m.id) && !m.me); return [l.name, o.name.split(' ')[0], l.id].join('|'); })()"), [lname, first, lid] = tess.split("|");
  await tap(".plus.big"); await tap("#fk_say_note"); await ph.page.keyboard.type(`Gus Tanner this Saturday 9 to 12 at the Rusty Nail, 150, ${lname} with ${first}`);
  const got = await text("#fk_got"); for (const w of ["Sat, Dec 26", "9 PM to 12 AM", "The Rusty Nail", "$150", "Gus Tanner", `${lname}: you and ${first}`]) expect(got).toContain(w);
  expect(got).not.toContain("Solo");
  await ph.done("#sheet .sbtn"); await tap("#sheet .sbtn");
  const g = await js("(() => { const g = D.gigs[D.gigs.length - 1]; return [g.date, g.start, g.end, g.pay, venue(g.venueId).name, client(g.clientId).name, g.lineupId, g.status].join('|'); })()");
  expect(g).toBe(`2026-12-26|21:00|00:00|150|The Rusty Nail|Gus Tanner|${lid}|booked`); await sound("the new gig");
}, 60000);

test("say a gig with no day: it asks for one, a tap answers it; a known client and place are matched, not made twice", async () => {
  await as("D"); const [n, c, v] = await js<number[]>("[D.gigs.length, D.clients.length, D.venues.length]");
  await tap(".plus.big"); await tap("#sheet .sbtn"); expect(await text("#fk_fix")).toContain("Which day?"); expect(await js("D.gigs.length")).toBe(n);
  await tap(".ra-days .chip", "24"); await tap("#fk_say_note"); await ph.page.keyboard.type(await js<string>("D.venues[0].name + ' 8pm 200'"));
  await ph.done("#sheet .sbtn"); await tap("#sheet .sbtn");
  expect(await js("[D.gigs.length, D.clients.length, D.venues.length].join()")).toBe([n + 1, c, v].join());
  expect(await js("(() => { const g = D.gigs[D.gigs.length - 1]; return [g.date, g.start, g.pay, g.venueId === D.venues[0].id].join(); })()")).toBe("2026-12-24,20:00,200,true"); await sound("day only");
}, 60000);

test("Drummer Mode has no client or band tiles it doesn't track, and never says Solo", async () => {
  await as("B"); await tap(".plus.big"); const got = await text("#fk_got");
  expect(got).toContain("Booked by"); expect(got).not.toContain("Playing"); expect(got).not.toContain("Client");
  await js("closeSheet(); tab('gigs')"); await ph.wait(200);
  const rows = await text("#glist"); expect(rows).not.toMatch(/\bSolo\b/); expect(rows).not.toContain("$0"); expect(rows).toMatch(/(Mon|Tue|Wed|Thu|Fri|Sat|Sun) \d/); await sound("drummer's gigs");
}, 60000);

test("Home: tonight on the dark with the start labelled, then short parts in a fixed order", async () => {
  await as("D");
  expect(await text("header.nh")).toMatch(/Tonight[\s\S]*STARTS[\s\S]*7\s*PM[\s\S]*Starling Hall[\s\S]*your take-home/i);
  const parts = await js<string[]>("[...document.querySelectorAll('.fk-s')].map(e => e.dataset.s)");
  expect(parts).toEqual(["just", "owed", "needs", "up", "month", "quiet"]);
  expect(await js("[document.querySelectorAll('[data-s=up] .tl-i').length, document.querySelectorAll('[data-s=owed] .fk-owe').length, document.querySelectorAll('[data-s=needs] .row').length <= 3, document.querySelectorAll('[data-s=quiet] .rb-q').length].join()")).toBe("3,2,true,2");
  expect(await text("[data-s=needs]")).not.toMatch(/Link \d/); expect(await js("needsYou().some(x => (x.key || '').startsWith('link:'))")).toBe(false);
  expect(await js("document.documentElement.scrollHeight")).toBeLessThan(2000);
  await sound("leader's Home");
  await ph.close(); await as("B");
  expect(await js<string[]>("[...document.querySelectorAll('.fk-s')].map(e => e.dataset.s)")).toEqual(["just", "up", "month"]);
  expect(await text("header.nh")).toMatch(/for you/); await sound("drummer's Home");
}, 60000);

test("paid in cash is one tap on Home, the card keeps its spot, and Undo takes it back", async () => {
  await as("B"); const id = await js("document.querySelector('.fk-just').dataset.id"), was = await js(`JSON.stringify(gig('${id}').payments || [])`), top = () => js<number>(`document.querySelector('.fk-just[data-id="${id}"]').getBoundingClientRect().top + scrollY`), y = await top();
  await tap(".fk-just .ra-q .btn2", "Cash");
  expect(await js(`(() => { const g = gig('${id}'), p = g.payments[g.payments.length - 1]; return [g.status, p.method, paidTotal(g) >= g.pay].join(); })()`)).toBe("paid,Cash,true");
  expect(await text(`.fk-just[data-id="${id}"]`)).toContain("in cash"); expect(Math.abs(await top() - y)).toBeLessThan(2);
  await tap(".ra-q.done button", "Undo"); expect(await js(`JSON.stringify(gig('${id}').payments || [])`)).toBe(was); expect(await js(`gig('${id}').status`)).not.toBe("paid"); await sound("undo");
}, 60000);

test("who owes you: Got paid asks how, Nudge hands the words to the phone and sends nothing itself", async () => {
  await as("D"); const id = await js("rb_owing().filter(g => !document.querySelector(`.fk-just[data-id='${g.id}']`))[0].id");
  await tap(".fk-owe .btn2", "Nudge"); expect(await js("OUTBOX.length")).toBe(1); expect(await js("OUTBOX[0].body || OUTBOX[0].text || JSON.stringify(OUTBOX[0])")).toMatch(/reminder/i);
  await js("document.querySelectorAll('.toast').forEach(e => e.remove())");
  await tap(".fk-owe .btn", "Got paid"); expect(await text("#sheet")).toContain("How did they pay?"); await tap("#sheet .rb-how .btn2", "Venmo");
  expect(await js(`(() => { const g = gig('${id}'), p = g.payments[g.payments.length - 1]; return [g.status, p.method].join(); })()`)).toBe("paid,Venmo"); await sound("who owes you");
}, 60000);

test("a played gig asks Got paid? on its own dark card; Not yet offers the rest", async () => {
  await as("D"); const id = await js("rb_owing().find(g => ra_step(g) === 'paid').id"); await js(`openGig('${id}')`); await ph.wait(200);
  expect(await text("#hsw .ra-card")).toMatch(/Started[\s\S]*Got paid\?[\s\S]*Cash[\s\S]*Venmo[\s\S]*Check[\s\S]*Not yet/i);
  await tap("#hsw .ra-card .ra-no", "Not yet"); const sh = await text("#sheet"); for (const w of ["Nudge", "Paid another way", "Only part of it came in", "invoice"]) expect(sh).toContain(w);
  await js("closeSheet()"); await ph.wait(200); await tap("#hsw .ra-card .ra-q .btn2", "Check");
  expect(await js(`gig('${id}').status + gig('${id}').payments.slice(-1)[0].method`)).toBe("paidCheck"); expect(await text("#hsw .ra-card")).toContain("by check"); await sound("paid on the gig");
}, 60000);

test("the gig page says each money number once, and the split, the players and the stats open in place and stay open", async () => {
  await as("D"); const id = await js("VG().filter(g => g.date >= today() && band(g.act) && (g.payouts || []).length).sort((a, b) => a.date.localeCompare(b.date))[0].id"); await js(`openGig('${id}')`); await ph.wait(200);
  const th = await js<string>(`money(takeHome(gig('${id}')))`), all = await text();
  expect(all.split(th).length - 1, `${th} is on the page once`).toBe(1);
  expect(await js("document.querySelectorAll('#hsw > .fk-hero .stbar button').length")).toBe(5); expect(await js("document.querySelectorAll('#hsw > .fk-hero .stbar .on').length")).toBe(1);
  expect(await js("document.querySelectorAll('#app details[open]').length")).toBe(0);
  await tap("details.fk-row > summary"); expect(await js("document.querySelector('details.fk-row').open")).toBe(true); expect(await text("details.fk-row")).toContain("Edit split");
  await js("save()"); await ph.wait(150); expect(await js("document.querySelector('details.fk-row').open")).toBe(true);
  await tap("details.fk-top > summary", "Who's playing"); expect(await text("details.fk-top[open]")).toMatch(/\(you\)/);
  expect(await js("document.documentElement.scrollHeight")).toBeLessThan(2600); await sound("leader's gig");
  await ph.close(); await as("B"); await js("openGig(VG().filter(g => g.date >= today()).sort((a, b) => a.date.localeCompare(b.date))[0].id)"); await ph.wait(200);
  expect(await js("document.documentElement.scrollHeight")).toBeLessThan(1250); expect(await text()).not.toMatch(/Getting paid|Fun stats|Who's playing/); await sound("drummer's gig");
}, 60000);

test("the status row: one lit, a tap changes it, Paid asks how", async () => {
  await as("D"); const id = await js("VG().filter(g => g.date > today() && g.status === 'booked' && +g.pay)[0].id"); await js(`openGig('${id}')`); await ph.wait(200);
  await tap("#hsw .stbar button", "Paid"); expect(await text("#sheet")).toContain("How did they pay?"); await tap("#sheet .rb-how .btn2", "Cash"); expect(await js(`gig('${id}').status`)).toBe("paid");
  await sound("status row");
}, 60000);

test("a gig's card swipes to the next one, three fast in a row, in both modes", async () => {
  for (const who of ["B", "D"]) {
    await as(who); await js("tab('gigs'); openGig(gigSeq()[1].id)"); await ph.wait(150);
    const b = (await ph.box("#hsw"))!, y = b.y + 60, at = await js<number>("gigSeq().findIndex(g => g.id === nav.stack[nav.stack.length - 1].id)");
    for (let i = 0; i < 3; i++) { await ph.swipe(320, y, 60, y); await ph.wait(40); }
    await ph.wait(450); expect(await js("gigSeq().findIndex(g => g.id === nav.stack[nav.stack.length - 1].id)")).toBe(at + 3); await sound(who + " swipes");
    await ph.swipe(60, y, 320, y); await ph.wait(450); expect(await js("gigSeq().findIndex(g => g.id === nav.stack[nav.stack.length - 1].id)")).toBe(at + 2);
    if (who === "B") await ph.close();
  }
}, 90000);

test("forty imported gigs on one screen, and what's left blank isn't asked about again", async () => {
  await as("C"); await js("batchFill()"); await ph.wait(400);
  expect(await text("#sheet")).toContain("40 gigs to tidy up"); const n = await js<number>("document.querySelectorAll('.ra-pl').length"); expect(n).toBeGreaterThan(3);
  expect(await js("[...document.querySelectorAll('.ra-pl select')].map(s => s.selectedOptions[0].textContent).join('|')")).toContain("Crooked Barrel|");
  expect(await js("document.querySelector('#fk_quiet').checked")).toBe(true);
  await tap("#fk_pp_0"); await ph.page.keyboard.type("150"); await ph.done("#sheet .sbtn"); await tap("#sheet .sbtn"); await ph.wait(300);
  expect(await js("D.gigs.filter(g => g.needsInfo).length")).toBe(0); expect(await js("D.gigs.filter(g => g.pay === 150).length")).toBe(20);
  expect(await js("needsYou().filter(x => /^need:(client|pay|venue|who|paid|contacts)/.test(x.nid || '')).map(x => x.nid).join()"), "nothing left to ask about these gigs or the clients it made").toBe("");
  expect(await js("D.clients.some(c => c.name === 'Crooked Barrel')")).toBe(true); await sound("tidied");
}, 60000);

test("the tidy-up keeps what you typed if you leave it, and saves nothing until you say so", async () => {
  await as("C"); await js("batchFill()"); await ph.wait(400);
  await tap("#fk_pp_0"); await ph.page.keyboard.type("175"); await ph.run(() => (document.activeElement as HTMLElement)?.blur()); await ph.wait(100);
  await tap("#sheet .back", "Later"); await ph.wait(300); expect(await js("D.gigs.filter(g => g.needsInfo).length")).toBe(40); expect(await js("D.gigs.filter(g => g.pay === 175).length")).toBe(0);
  await js("batchFill()"); await ph.wait(400); expect(await js("document.querySelector('#fk_pp_0').value")).toBe("175");
  await ph.down([195, 20]); await ph.wait(30); await ph.up(); await ph.wait(400);   // a tap outside: closes, saves nothing
  expect(await js("document.querySelectorAll('#sheet .ov').length")).toBe(0); expect(await js("D.gigs.filter(g => g.needsInfo).length")).toBe(40); await sound("left and came back");
}, 60000);

test("Needs you asks in plain questions, and Money doesn't say nobody owes you while pay is missing", async () => {
  await as("D"); await js("VG().filter(g => g.date < today() && !g.needsInfo).slice(0, 3).forEach(g => { g.pay = 0; g.payments = []; g.status = 'booked'; delete g.skip; }); save(); needsGo()"); await ph.wait(250);
  expect(await text()).toContain("What did these 3 gigs pay?"); expect(await text()).not.toMatch(/gigs need/);
  await js("D.gigs.forEach(g => { if (+g.pay) { g.payments = [{ amount: g.pay, method: 'Cash', date: g.date, note: '' }]; g.status = 'paid'; } }); save(); tab('money')"); await ph.wait(250);
  const m = await text(); expect(m).not.toContain("Nobody owes you anything"); expect(m).toContain("3 played gigs have no pay yet"); await sound("needs and money");
}, 60000);

for (const [who, dev] of [["B", "iPhone SE"], ["D", "iPhone 14"], ["C", "iPhone 14 Pro Max"]] as const) test(`every tab and page opens for ${who} on ${dev}, in light and dark`, async () => {
  await as(who, dev);
  for (const dark of [false, true]) {
    await js(`document.documentElement.classList.toggle('dark', ${dark})`);
    for (const t of ["home", "gigs", "people", "money", "more", "admin", "track", "flyers", "marketing", "coach", "profile", "options", "settings"]) { await js(`tab('${t}')`); await ph.wait(60); await sound(`${who} ${t}`); expect(await js("document.querySelectorAll('#app header.nh').length"), t).toBe(1); }
    for (const w of ["past", "all"]) { await js(`tab('gigs'); gigsWhen('${w}')`); await sound(`${who} gigs ${w}`); }
    const ids = await js<string[]>("['paid','booked','invoiced','inquiry','cancelled'].map(s => (D.gigs.find(g => g.status === s) || {}).id).filter(Boolean).concat(D.gigs.filter(g => g.needsInfo).slice(0, 1).map(g => g.id))");
    for (const id of ids) { await js(`openGig('${id}')`); await ph.wait(60); await sound(`${who} gig ${id}`); expect(await js("document.querySelectorAll('#app > header.nh').length")).toBe(1); }
    for (const x of ["openMoney('month','2026-12')", "D.clients[0] && openPeople('client', D.clients[0].id)", "D.venues[0] && openPeople('venue', D.venues[0].id)", "D.bands[0] && openPeople('band', D.bands[0].id)"]) { await js(x); await ph.wait(60); await sound(`${who} ${x}`); }
  }
}, 120000);
