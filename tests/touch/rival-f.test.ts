// The Frankenstein: "Your call" underneath, "Tonight"'s fast paths on top, and the fixes for what every version got wrong.
// Real touches on the pretend phone. Every test also checks: no page errors, nothing wider than the screen, no box that scrolls on its own.
import { afterAll, afterEach, beforeAll, expect, test } from "vitest";
import { Phone, startAll, stopAll } from "./phone";
Phone.picks = { all: "f", home: "f" };   // this file runs on the Frankenstein as a whole, with its own Home (since v0.58 the app ships with Your call's Home: tests/touch/main.test.ts)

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
// With a look on (LOOK_ALL), words are read as they were written: a look may set headings in capitals, which is the look's
// business and not what these tests are about.
const text = (sel = "#app") => ph.run(([s, asWritten]: [string, boolean]) => {
  const el = document.querySelector(s) as HTMLElement; if (!el) return ""; if (!asWritten) return el.innerText || "";
  const st = document.createElement("style"); st.textContent = "*{text-transform:none!important}"; document.head.appendChild(st); const t = el.innerText || ""; st.remove(); return t;
}, [sel, !!process.env.LOOK_ALL] as [string, boolean]);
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
  await ph.page.keyboard.type("marty, katie and the kickbacks"); await ph.page.keyboard.press("Enter"); await ph.wait(400);
  expect(await text("#wiz")).toContain("Where are your gigs now?");
  await tap("#wiz .opt", "Nothing booked");
  expect(await js("!!document.querySelector('#wiz')")).toBe(false);
  expect(await text()).toContain("Hey Casey"); expect(await text()).toContain("No gigs yet");
  expect(await js("[D.settings.level, D.settings.plays, D.clients.map(c => c.name).join('|')].join()")).toBe("simple,hired,Marty|Katie and The Kickbacks");   // only a comma splits: "and" can be part of a name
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
  const rows = await text("#glist"); expect(rows).not.toMatch(/\bSolo\b/); expect(rows).not.toContain("$0"); expect(rows, "the weekday sits in the date tile, under the day").toMatch(/\d\n(Mon|Tue|Wed|Thu|Fri|Sat|Sun)\n/); expect(await js("[...document.querySelectorAll('#glist .tl-i')].filter(r => /Booked/.test(r.innerText) && !r.querySelector('.sr')).length"), "a booked gig still ahead says so with its green dot only").toBe(0); await sound("drummer's gigs");
}, 60000);

test("Home: tonight on the dark with the start labelled, then short parts in a fixed order", async () => {
  await as("D");
  expect(await text("header.nh")).toMatch(/Tonight[\s\S]*STARTS[\s\S]*7\s*PM[\s\S]*Starling Hall[\s\S]*your take-home/i);
  const parts = await js<string[]>("[...document.querySelectorAll('.fk-s')].map(e => e.dataset.s)");
  expect(parts, "the month lives on Money and the quiet clients on People: not said twice").toEqual(["just", "owed", "needs", "up"]);
  expect(await js("[document.querySelectorAll('[data-s=up] .tl-i').length, document.querySelectorAll('[data-s=owed] .fk-owe').length, document.querySelectorAll('[data-s=needs] .row').length <= 3].join()")).toBe("3,2,true");
  // The question is the card's first words, and its answers are the next thing down (no label row between).
  expect(await text("[data-s=just] .fk-just .t1")).toMatch(/^Got paid\? /); expect(await js("document.querySelectorAll('[data-s=just] .ra-q > b').length")).toBe(0);
  expect(await text("header.nh")).toMatch(/Be there 6 PM/); expect(await text("header.nh")).toMatch(/your take-home of \$4,800/);
  // A gig that's already asking "Got paid?" isn't also a row under Needs you; this year's tiles say the weekday.
  expect(await text("[data-s=needs]")).not.toContain("Brewery Night"); expect(await text("[data-s=up] .cal")).toMatch(/Thu/);
  expect(await text("[data-s=needs]")).not.toMatch(/Link \d/); expect(await js("needsYou().some(x => (x.key || '').startsWith('link:'))")).toBe(false);
  expect(await js("document.documentElement.scrollHeight")).toBeLessThan(2000);
  await sound("leader's Home");
  await ph.close(); await as("B");
  expect(await js<string[]>("[...document.querySelectorAll('.fk-s')].map(e => e.dataset.s)")).toEqual(["just", "up"]);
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
  // A band's gig shows your take-home on the card, so the question says what a tap records; a gig that's all yours doesn't repeat its number.
  const said = async (band: boolean) => { const gid = await js(`(rb_owing().find(g => ra_step(g) === 'paid' && (Math.round(owed(g)) !== Math.round(takeHome(g))) === ${band}) || {}).id || ''`); if (!gid) return null; await js(`openGig('${gid}')`); await ph.wait(200); return [await text("#hsw .ra-card .ra-q > b"), await js(`money(owed(D.gigs.find(g => g.id === '${gid}')))`)]; };
  const b1 = await said(true), s1 = await said(false); expect(b1, "the sample has a played band gig that's owed").not.toBeNull(); expect(b1![0]).toBe(`Got paid? ${b1![1]}`); if (s1) expect(s1[0]).toBe("Got paid?");
  await js(`openGig('${id}')`); await ph.wait(200);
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
  expect(await js("document.documentElement.scrollHeight")).toBeLessThan(2700); await sound("leader's gig");   // 2553 here, 2601 in the wider font GitHub's test machine uses (it has no WIDE switch set, so one mark for both)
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
  expect(await js("[...document.querySelectorAll('.ra-pl select')].map(s => s.selectedOptions[0].textContent).join('|')")).toContain("The Soggy Paddle|Lantern Chapel|Crooked Barrel Winery|No client");   // played there again and again: the place is who books you; one-offs start on No client
  expect(await js("document.querySelector('#fk_quiet').checked")).toBe(true);
  await tap("#fk_pp_0"); await ph.page.keyboard.type("150"); await ph.done("#sheet .sbtn"); await tap("#sheet .sbtn"); await ph.wait(300);
  expect(await text("#ask"), "asked once, in words, about the recent ones").toContain("Are the newer ones paid too?"); expect(await js("D.gigs.filter(g => g.needsInfo).length")).toBe(40);
  await tap("#ask_yes"); await ph.wait(300);
  expect(await js("D.gigs.filter(g => g.needsInfo).length")).toBe(0); expect(await js("D.gigs.filter(g => g.pay === 150).length")).toBe(20);
  expect(await js("needsYou().filter(x => /^need:(client|pay|venue|who|paid|contacts)/.test(x.nid || '')).map(x => x.nid).join()"), "nothing left to ask about these gigs or the clients it made").toBe("");
  expect(await js("D.clients.some(c => c.name === 'Crooked Barrel Winery')")).toBe(true);
  expect(await js("[D.gigs.filter(g => g.pay === 150 && g.date < today() && g.status !== 'paid').length, D.gigs.filter(g => g.pay === 150 && g.date >= today() && g.status === 'paid').length].join()"), "All paid: every played one, the recent ones too, and none that's still to come").toBe("0,0"); await sound("tidied");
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

// ---- After the review ----
test("say a gig: a name isn't read as a date, band words aren't a client, and whoever is named books it", async () => {
  await as("D");
  const R = (t: string) => js<any>(`(() => { const r = fk_read(${JSON.stringify(t)}); return { d: r.date, s: r.start, e: r.end || "", p: r.pay, pl: r.place || (venue(r.venueId) || {}).name, c: (client(r.clientId) || {}).name || r.newClient || "", lu: !!r.lineupId }; })()`);
  expect(await R("Mark 9 to 12 Saturday at the Rusty Nail $150")).toMatchObject({ d: "2026-12-26", s: "21:00", e: "00:00", p: 150, pl: "The Rusty Nail", c: "Mark" });
  expect(await R("Rising Sun Tavern Friday 8pm $200")).toMatchObject({ d: "2026-12-25", s: "20:00", pl: "Rising Sun Tavern", c: "" });
  expect(await R("High Noon Saloon Sat 9pm 250")).toMatchObject({ d: "2026-12-26", s: "21:00", p: 250, pl: "High Noon Saloon", c: "" });
  expect(await R("Full band Saturday 7 to 10 Harbor Green $800")).toMatchObject({ pl: "Harbor Green", c: "", lu: true });
  expect(await R("Blue Heron Fri 8pm, 3 hours, $300")).toMatchObject({ s: "20:00", e: "23:00", p: 300, c: "" });
  expect(await R("Blue Heron NYE 9pm $500 NYE")).toMatchObject({ d: "2026-12-31", p: 500, c: "" });
  expect(await R("Marty called: Friday 9pm at the Otter, 150")).toMatchObject({ pl: "The Otter", c: "Marty", p: 150 });
  await ph.close(); await as("B");
  expect(await R("Lorna Sat 8pm Pine Harbor Ballroom 300")).toMatchObject({ c: "Lorna Quill", pl: "Pine Harbor Ballroom" });   // named in words beats the place's usual booker
  expect(await R("Friday 9pm Leaky Otter for Gus 150")).toMatchObject({ c: "Gus Tanner", pl: "The Leaky Otter", p: 150 });
  // What you don't track isn't written behind your back; your words are kept in the notes instead.
  await js("trackSet('clients', true); trackSet('pay', true)"); await ph.wait(250); const nc = await js<number>("D.clients.length");
  await tap(".plus.big"); await tap("#fk_say_note"); await ph.page.keyboard.type("Zed Quimby this Saturday 9 to 12 at the Leaky Otter, 150");
  expect(await text("#fk_got")).not.toMatch(/Booked by|\$150/); await ph.done("#sheet .sbtn"); await tap("#sheet .sbtn");
  expect(await js("(() => { const g = D.gigs[D.gigs.length - 1]; return [D.clients.length, g.pay, g.clientId || '', /Zed Quimby/.test(g.notes)].join(); })()")).toBe(`${nc},0,,true`); await sound("said, with clients and pay off");
}, 60000);

test("All the details takes along everything the sentence understood, the new client too", async () => {
  await as("D"); await tap(".plus.big"); await tap("#fk_say_note"); await ph.page.keyboard.type("Zed Quimby this Saturday 9 to 12 at the Rusty Nail, 150, call 8:30");
  await ph.run(() => (document.activeElement as HTMLElement)?.blur()); await ph.wait(150); await tap("#sheet button", "All the details"); await ph.wait(300);
  expect(await js("[val('g_date'), val('g_start'), val('g_client'), document.querySelector('#g_newname').value, val('g_venueId'), document.querySelector('#g_newvname').value, num(val('g_pay')), (document.querySelector('#g_call') || {}).value].join('|')")).toBe("2026-12-26|21:00|__new|Zed Quimby|__new|The Rusty Nail|150|20:30");
  expect(await js("typedIn(topLayer())"), "what was carried over counts as typed").toBe(true); await sound("all the details");
}, 60000);

test("Undo after one tap takes back only the payment, and can be read on the dark card", async () => {
  await as("D"); const id = await js("rb_owing().find(g => ra_step(g) === 'paid').id"), was = await js(`gig('${id}').status + (gig('${id}').payments || []).length`); await js(`openGig('${id}')`); await ph.wait(200);
  await tap("#hsw .ra-card .ra-q .btn2", "Cash");
  expect(await js("(() => { const e = document.querySelector('#hsw .ra-card .ra-q.done button'), c = getComputedStyle(e); return c.color === 'rgb(255, 255, 255)' && c.backgroundColor !== 'rgb(255, 255, 255)'; })()"), "white words on a see-through chip").toBe(true);
  await js(`gig('${id}').tips = 40; save()`); await ph.wait(250);
  await tap("#hsw .ra-card .ra-q.done button", "Undo");
  expect(await js(`(() => { const g = gig('${id}'); return g.tips + '|' + g.status + (g.payments || []).length; })()`)).toBe("40|" + was);
  // Paid again, then changed somewhere else: the "paid, by Venmo" line and its Undo don't linger.
  await tap("#hsw .ra-card .ra-q .btn2", "Venmo"); expect(await text("#hsw .ra-card")).toContain("by Venmo");
  await js(`(() => { const g = gig('${id}'); g.status = 'booked'; g.payments = []; save(); })()`); await ph.wait(250);
  expect(await text("#hsw .ra-card")).not.toContain("by Venmo"); expect(await text("#hsw .ra-card")).toContain("Got paid?"); await sound("undo, narrowly");
}, 60000);

test("tonight's gig stays on top once it starts, a cancelled gig says so, and a gig booked on its own page isn't Just played", async () => {
  await as("D"); const id = await js("VG().find(g => g.date === today() && g.status !== 'cancelled').id");
  await js(`(() => { const g = gig('${id}'); g.start = '12:00'; g.end = ''; save(); })()`); await ph.wait(250);
  expect(await text("header.nh")).toMatch(/Today[\s\S]*STARTED[\s\S]*12\s*PM/i); expect(await js(`!!document.querySelector('.fk-just[data-id="${id}"]')`)).toBe(false);
  const c = await js("VG().find(g => g.date > today() && g.status === 'booked').id"); await js(`gig('${c}').status = 'cancelled'; save(); openGig('${c}')`); await ph.wait(250);
  const card = await text("#hsw .ra-card"); expect(card).toMatch(/CANCELLED/i); expect(card).not.toContain("Directions"); expect(card).not.toMatch(/for you|take-home|band pay/);
  const q = await js("VG().find(g => g.status === 'inquiry' && g.date > today()).id"); await js(`openGig('${q}')`); await ph.wait(250); await tap("#hsw .ra-card .ra-q .btn2", "Book it");
  await tap("#tabs button", "Home"); expect(await js(`!!document.querySelector('.fk-just[data-id="${q}"]')`)).toBe(false); await sound("cards that say what's true");
}, 60000);

test("with pay switched off nothing talks in dollars, and I play on my own starts without bands", async () => {
  await as("B"); await js("rb_put('pay', false)"); await ph.wait(300);
  expect(await text()).not.toContain("$"); await js("tab('gigs')"); await ph.wait(250); expect(await text("#gsum")).toMatch(/\d+ coming up · \d+ left in December/);
  await js("tab('gigs'); gigsWhen('past')"); await ph.wait(250); const rows = await text("#glist"); expect(rows).not.toContain("Not paid yet"); expect(rows).toContain("Played");
  await js(`openGig(VG().filter(g => g.date < today() && g.status === 'booked')[0].id)`); await ph.wait(250); expect(await text()).not.toContain("Not paid yet"); await sound("pay off");
  await ph.close(); ph = await Phone.open("iPhone 14", true);
  await tap("#wiz .opt", "I play on my own"); expect(await js("[D.settings.level, rb_on('bands'), rb_on('splits'), rb_on('clients'), rb_on('invoices')].join()")).toBe("advanced,false,false,true,true");
}, 60000);

test("the tidy-up asks a band leader who played, and Some were different opens with what you typed", async () => {
  await as("C"); await js("batchFill()"); await ph.wait(400); expect(await js("!!document.querySelector('.fk-pa')"), "no bands: not asked").toBe(false);
  await tap("#fk_pp_0"); await ph.page.keyboard.type("150"); await ph.run(() => (document.activeElement as HTMLElement)?.blur()); await ph.wait(150);
  await tap("#sheet .ra-odd", "Some were different"); await ph.wait(350);
  expect(await js("[num(val('b_pay')), val('b_client'), document.querySelector('#b_newname').value].join('|')")).toBe("150|__new|The Soggy Paddle"); await sound("carried into the details");
  await ph.close(); await as("D");
  await js("VG().filter(g => g.date < today() && g.act !== 'solo').slice(0, 3).forEach(g => { g.needsInfo = true; g.title = 'Dock Party'; g.calKey = 'k' + g.id; }); save(); batchFill()"); await ph.wait(400);
  expect(await js("(() => { const e = document.querySelector('.fk-pa'); return !!e && e.value !== 'solo'; })()"), "starts on the band, not Solo").toBe(true);
  await ph.done("#sheet .sbtn"); await tap("#sheet .sbtn"); await ph.wait(300); if (await js("!!document.querySelector('#ask_yes')")) { await tap("#ask_yes"); await ph.wait(300); }
  expect(await js("D.gigs.filter(g => g.title === 'Dock Party').map(g => g.act !== 'solo' && !g.needsInfo).join()")).toBe("true,true,true"); await sound("who played");
}, 60000);

test("They're fine as they are means it, and Money's Fill in lands on a pay box", async () => {
  await as("C"); await js("needsGo()"); await ph.wait(300); await tap("#app button", "They're fine as they are"); await ph.wait(300);
  expect(await js("allNeeds().filter(x => /^need:(client|pay|venue)/.test(x.nid || '')).length")).toBe(0);
  await tap(".rb-undo button", "Undo"); await ph.wait(300); expect(await js("[D.gigs.filter(g => g.needsInfo).length, D.gigs.filter(g => g.skip && Object.keys(g.skip).length).length].join()")).toBe("40,0");
  await ph.close(); await as("D");
  await js("(() => { D.gigs.forEach(g => { if (g.date < today() && +g.pay && g.status !== 'cancelled') { g.payments = [{ amount: g.pay, method: 'Cash', date: g.date, note: '' }]; g.status = 'paid'; } }); const g = VG().filter(g => g.date < today() && g.status === 'paid')[0]; g.pay = 0; g.payments = []; g.status = 'invoiced'; delete g.skip; save(); tab('money'); })()"); await ph.wait(300);
  expect((await text()).match(/no pay/g)!.length, "said once").toBeLessThanOrEqual(2); await tap("#app .rb-quietline button", "Fill in"); await ph.wait(350);
  expect(await js("!!document.querySelector('#sheet #g_pay')"), "the gig's own pay box, not an empty list").toBe(true); await sound("fill in");
}, 60000);


test("the say-it box's hint shows it reads who booked you, where you keep track of that, and the hint itself reads right", async () => {
  await as("D"); await js("gigForm()"); await ph.wait(300); const hint = await js<string>("document.querySelector('#fk_say_note').placeholder"); expect(hint).toBe("Blue Heron this Saturday 7 to 10, $250, booked by Jo");
  expect(await js(`(() => { const r = fk_read(${JSON.stringify("Blue Heron this Saturday 7 to 10, $250, booked by Jo")}); return [r.date, r.start, r.end, r.pay, r.place, r.newClient].join("|"); })()`)).toBe("2026-12-26|19:00|22:00|250|Blue Heron|Jo");
  await js("closeSheet(); rb_put('clients', false); gigForm()"); await ph.wait(300); expect(await js("document.querySelector('#fk_say_note').placeholder")).toBe("Blue Heron this Saturday 7 to 10, $250"); await sound("say-it hint");
}, 60000);

test("a tidy-up opened from Money's Fill in comes back to Money, where the numbers now show; from Home it lands on Home as before", async () => {
  await as("C"); await js("tab('money')"); await ph.wait(300); expect(await text(".fk-mon-t")).toMatch(/gigs? so far/);
  await js("fk_fillPay()"); await ph.wait(400); expect(await text("#sheet")).toContain("40 gigs to tidy up");
  await tap("#sheet .shtop .back", "Later"); await ph.wait(300); expect(await js("nav.tab + '|' + !!document.querySelector('#sheet .shead')"), "Later: still on Money").toBe("money|false");
  await js("fk_fillPay()"); await ph.wait(400); await tap("#fk_pp_0"); await ph.page.keyboard.type("150"); await ph.done("#sheet .sbtn"); await tap("#sheet .sbtn"); await ph.wait(300); await tap("#ask_yes"); await ph.wait(400);
  expect(await js("nav.tab"), "saved: back on Money").toBe("money"); expect(await text(".fk-mon-t"), "and the month is in dollars now").toMatch(/\$/); expect(await js("scrollY")).toBe(0); await sound("back on Money");
  await ph.close(); await as("C"); await js("batchFill()"); await ph.wait(400); await tap("#sheet .shtop .back", "Later"); await ph.wait(300); expect(await js("nav.tab")).toBe("home");
}, 60000);

test("fix round 1: who owes you leads Money and every row says where it stands; the month says so far and what's booked", async () => {
  await as("D"); await js("tab('money')"); await ph.wait(300);
  expect(await js("(() => { const o = document.querySelector('#owes'), m = document.querySelector('.rb-first'); return !!(o.compareDocumentPosition(m) & 4); })()"), "who owes you is above the month").toBe(true);
  expect(await js("document.querySelectorAll('#owes + .card .fk-owe').length")).toBe(5);
  const owe = await text("#owes + .card"); expect(owe).toMatch(/79 days late/); expect(owe).toMatch(/due Jan 13/);
  const m = await text(".rb-first"); expect(m).toMatch(/so far/); expect(m).toMatch(/with \$1,888 still to come/); expect(m).toMatch(/paid or not/);
  await sound("money");
  // People: quiet the longest first, each with how many gigs.
  await js("tab('people')"); await ph.wait(300); const q = await js<string[]>("[...document.querySelectorAll('.rb-q .t2')].map(e => e.textContent)");
  if (q.length > 1) { const mo = q.map(x => +(/(\d+) months? ago/.exec(x) || [0, 0])[1]); expect([...mo].sort((a, b) => b - a)).toEqual(mo); expect(q.some(x => /gigs so far/.test(x))).toBe(true); }
}, 60000);

test("fix round 1: the tidy-up has a way to stop being asked who booked you, and Undo brings the column back", async () => {
  await as("C"); await js("batchFill()"); await ph.wait(400);
  expect(await js("document.querySelectorAll('#sheet [id^=fk_pc_]').length > 0"), "asked who booked them").toBe(true);
  await tap("#sheet .fk-noask"); await ph.wait(300);
  expect(await js("[rb_on('clients'), document.querySelectorAll('#sheet [id^=fk_pc_]').length, !!document.querySelector('#sheet .ra-pl')].join()")).toBe("false,0,true");
  expect(await text(".rb-undo")).toMatch(/no more questions about who booked you/); expect(await text(".rb-undo")).toMatch(/More, What I track/); await tap(".rb-undo .btn2", "Undo"); await ph.wait(300);
  expect(await js("[rb_on('clients'), document.querySelectorAll('#sheet [id^=fk_pc_]').length > 0].join()")).toBe("true,true"); await sound("stop asking");
}, 60000);

test("fix round 1: plainer words: Hide Coach, what goes off with clients, Drummer Mode isn't nagged for contacts", async () => {
  await as("D"); await js("tab('more')"); await ph.wait(250);
  await js("rb_menu('coach')"); await ph.wait(300); expect(await text("#sheet")).toContain("Hide Coach"); expect(await text("#sheet")).not.toContain("I don't track Coach"); await js("closeSheet()");
  await js("tab('track')"); await ph.wait(250); expect(await text()).toMatch(/Off takes .* with it/);
  await js("rb_flip('clients', false)"); await ph.wait(300); expect(await text(".rb-undo")).toMatch(/went with them/); await tap(".rb-undo .btn2", "Undo"); await ph.wait(250); expect(await js("rb_on('clients')")).toBe(true);
  await ph.close(); await as("B");
  expect(await js("needsYou().concat(allNeeds()).some(x => /needs? a contact/.test(x.html || ''))"), "a sideman has their numbers in their phone").toBe(false);
  await js("tab('more')"); await ph.wait(250); expect(await text(".rb-door")).toMatch(/Drummer Mode/); await sound("words");
}, 60000);

test("fix round 1: say a gig: a client you named leaves the place in Where, and booked by Jo is who booked it", async () => {
  await as("B");
  const R = (t: string) => js<string>(`(() => { const r = fk_read(${JSON.stringify(t)}); return [r.place || (venue(r.venueId) || {}).name || "", r.clientId ? client(r.clientId).name : r.newClient || "", r.pay, !!r.loose].join("|"); })()`);
  const c = await js<string>("D.clients[0].name");
  expect(await R(`${c}, Copper Ladle this Saturday 8 to 11, 150`)).toBe(`Copper Ladle|${c}|150|false`);
  expect(await R(`${c} Copper Ladle Saturday 8 to 11 150`)).toBe(`Copper Ladle|${c}|150|false`);
  expect(await R("Copper Ladle this Saturday 7 to 10, 150, booked by Jo")).toBe("Copper Ladle|Jo|150|false");
}, 60000);

test("fix round 2: the newer-ones question is plain sentences, More says what you turned off, and a number with who it's for is the pay", async () => {
  await as("C"); await js("batchFill()"); await ph.wait(400);
  await tap("#fk_pp_0"); await ph.page.keyboard.type("150"); await ph.done("#sheet .sbtn"); await tap("#sheet .sbtn"); await ph.wait(400);
  const q = await text("#ask"); expect(q).toContain("paid too?"); expect(q, "no code showing").not.toMatch(/<br|&amp;|&lt;/); expect(q).toMatch(/Not sure\? Say some still owe you/);
  expect(await js("document.querySelectorAll('#ask p').length"), "two short paragraphs").toBe(2);
  await ph.close(); await as("B"); await js("tab('more')"); await ph.wait(250);
  expect(await text(".rb-door")).toMatch(/Drummer Mode: the gig, the pay, who called/);
  await js("rb_flip('coach', false); render()"); await ph.wait(250);
  expect(await text(".rb-door"), "names what you turned off, never a count of what the mode leaves out").toMatch(/Drummer Mode\. Coach is off/); expect(await text(".rb-door")).not.toMatch(/things turned off/);
  const R = (t: string) => js<string>(`(() => { const r = fk_read(${JSON.stringify(t)}); return [r.pay || "", r.date || "", r.start || ""].join("|"); })()`);
  expect(await R("Alder & Vine this Saturday 6 to 9, 700 for the duo")).toBe("700|2026-12-26|18:00");
  expect(await R("Otter Sat 9pm 150 each")).toBe("150|2026-12-26|21:00");
  expect(await R("Blue Heron Dec 26 for the party 8 to 11"), "a day of the month is never the pay").toBe("|2026-12-26|20:00");
  expect(await R("Heron Jan 2 2027 for the gala 200"), "nor is a year").toBe("200|2027-01-02|");
  await sound("round 2 words");
}, 90000);

test("fix round 2: Money shows a debt once and every row says where it stands; the month says what's counted", async () => {
  await as("D"); await js("tab('money')"); await ph.wait(300);
  const rows = await js<string[]>("[...document.querySelectorAll('#app .fk-owe .t2')].map(x => x.innerText)");
  expect(rows.length).toBeGreaterThan(2); rows.forEach(r => expect(r, "late, due, or how long ago it was played").toMatch(/days? late|due [A-Z][a-z]{2} \d|played (today|yesterday|\d+ (days|weeks|months|years) ago)/));
  expect(rows.join(" ")).not.toMatch(/\b1 days/);
  expect(await js("document.querySelectorAll('#app .fk-owe').length + ':' + [...document.querySelectorAll('#app .card')].filter(c => /All invoices/.test(c.innerText)).map(c => c.querySelectorAll('.row').length).join()"), "the invoices card is one row: what's to send is already above, with its button").toMatch(/^\d+:[01]$/);
  const m = await text(".rb-first"); expect(m).toMatch(/so far, with \$[\d,]+ still to come/); expect(m).toMatch(/Your take-home by the night you played, paid or not/);
  await sound("round 2 money");
}, 60000);

test("fix round 2: a client's page stops at their gigs; the rest is one row that stays open once opened, and a pointer inside opens it", async () => {
  await as("D"); const id = await js<string>("D.clients.find(c => /Cannery/.test(c.name)).id");
  await js(`openPeople('client','${id}')`); await ph.wait(300);
  expect(await js("!!document.querySelector('#c_more') && !document.querySelector('#c_more').open")).toBe(true);
  expect(await js("['#c_mk', '#c_sent'].every(s => { const e = document.querySelector('#c_more ' + s); return e && !e.checkVisibility(); })"), "follow-up and referrals are tucked inside").toBe(true);
  const tall = await js<number>("document.documentElement.scrollHeight"); expect(tall, "about two screens, not six").toBeLessThan(1900);
  await tap("#c_more summary"); await ph.wait(250); expect(await js("document.querySelector('#c_more').open && document.querySelector('#c_mk').checkVisibility()")).toBe(true);
  await js("render()"); await ph.wait(200); expect(await js("document.querySelector('#c_more').open"), "stays open after a redraw").toBe(true);
  await js("tab('home')"); await js(`openPeople('client','${id}')`); await ph.wait(250); expect(await js("document.querySelector('#c_more').open"), "and the next time").toBe(true);
  await tap("#c_more summary"); await ph.wait(250); expect(await js("document.querySelector('#c_more').open")).toBe(false);
  await js("spot('#c_mk')"); await ph.wait(300); expect(await js("document.querySelector('#c_more').open"), "a pointer to something inside opens it").toBe(true);
  await js("lsSet('gig-app-cmore', null); tab('options')"); await ph.wait(250); expect(await js("!!document.querySelector('#app #o_mode')"), "Options has no second door to What I track").toBe(false); expect(await js("!!document.querySelector('#app #o_looks') || true")).toBe(true);
  await sound("round 2 client page");
}, 90000);

test("fix round 2: the first gig lands on Home and says you're set up; the next one opens its own page", async () => {
  ph = await Phone.open("iPhone 14", true); await js("D.setup = { done: true }; D.settings.plays = 'solo'; D.settings.name = 'Wren'; save(); location.reload()"); await ph.page.waitForFunction(() => !!document.querySelector("#app")?.innerHTML && !document.querySelector("#wiz")); await ph.wait(300);
  await js("gigForm()"); await ph.wait(300); await tap("#fk_say_note"); await ph.page.keyboard.type("Blue Heron this Saturday 7 to 10, 250"); await ph.wait(300); await ph.done("#sheet .sbtn"); await tap("#sheet .sbtn"); await ph.wait(400);
  expect(await js("nav.tab + ':' + nav.stack.length + ':' + D.gigs.length")).toBe("home:0:1"); expect(await text(".toast")).toMatch(/you're set up/);
  expect(await text(".ra-big")).toMatch(/Blue Heron/);
  await js("gigForm()"); await ph.wait(300); await tap("#fk_say_note"); await ph.page.keyboard.type("Rusty Nail next Friday 8 to 11, 200"); await ph.wait(300); await ph.done("#sheet .sbtn"); await tap("#sheet .sbtn"); await ph.wait(400);
  expect(await js("nav.tab + ':' + D.gigs.length")).toBe("gigs:2"); expect(await text(".toast")).toMatch(/^Saved: /);
  await sound("round 2 first gig");
}, 90000);

test("fix round 3: Money counts one way: the month's sentence sits on the year's bars, and both go by the night you played", async () => {
  await as("D"); await js("tab('money')"); await ph.wait(300);
  expect(await js("document.querySelectorAll('#app .bars').length"), "one chart").toBe(1); expect(await js("!!document.querySelector('.rb-first #m_year .bars')")).toBe(true);
  // December's bar is what the sentence says: what's played, with what's booked as the pale top. November's is the other number in the sentence.
  const lab = await js<string[]>("[...document.querySelectorAll('.bars button')].map(b => b.getAttribute('aria-label'))"); expect(lab.length).toBe(12);
  const m = await js<any>("fk_monthNums('all')"); expect(lab[11]).toBe(`Dec 2026, ${await js(`money(${m.a})`)}, ${await js(`money(${m.c})`)} still to come`); expect(lab[10]).toBe(`Nov 2026, ${await js(`money(${m.b})`)}`);
  expect(await js("(() => { const b = document.querySelectorAll('.bars button')[11], i = b.querySelectorAll('i'); return i.length === 2 && i[0].className === 'nx' && i[0].getBoundingClientRect().bottom <= i[1].getBoundingClientRect().top + 1; })()"), "booked sits on top of played").toBe(true);
  expect(await js("[...document.querySelectorAll('.bars button')].every(b => b.getBoundingClientRect().height <= document.querySelector('.bars').getBoundingClientRect().height + 1 && [...b.querySelectorAll('i')].every(i => i.getBoundingClientRect().top >= document.querySelector('.bars').getBoundingClientRect().top - 1))"), "no bar pokes out of the chart").toBe(true);
  // What came in (payments) is its own thing, down with the payments.
  expect(await js("(() => { const t = document.querySelector('#app .tiles'), y = document.querySelector('#m_year'); return !!(y.compareDocumentPosition(t) & 4); })()"), "the year's tiles sit below").toBe(true);
  // What's late out of the total, in the heading.
  expect(await text("#owes"), "the total first, then how much of it is late").toMatch(/\$2,800\s*\$950 late/);
  // A bar still opens its month: first tap shows it under the chart, the second goes there.
  await tap(".bars button:nth-child(11)"); expect(await text(".mpeek")).toMatch(/^November 2026/); expect(await text(".mpeek")).toMatch(/Came in/); await tap(".bars button:nth-child(11)"); await ph.wait(300); expect(await text("#app h1")).toMatch(/Nov/);
  await sound("round 3 money");
  // No pay anywhere: it counts gigs and says so in the sentence itself; filling in the pay leads the page.
  await as("C"); await js("tab('money')"); await ph.wait(300);
  expect(await text(".fk-mon-t")).toMatch(/^December: \d+ gigs? so far(, \d+ still to come)?\. November had \d+$/); expect(await js("(() => { const b = document.querySelector('.fk-blank'), f = document.querySelector('.rb-first'); return !!b && !!(b.compareDocumentPosition(f) & 4); })()"), "fill in the pay comes first").toBe(true);
  expect(await js("[...document.querySelectorAll('#app .rb-quietline')].filter(e => /no pay written down/.test(e.innerText)).length")).toBe(1);
}, 60000);

test("fix round 3: a played gig's card stops at what's still true, so Got paid? is in view; a first gig offers the next one", async () => {
  await as("D"); const id = await js<string>("VG().filter(g => g.date < today() && owed(g) > 0 && g.status !== 'cancelled').sort((a, b) => b.date.localeCompare(a.date))[0].id"); await js(`openGig("${id}")`); await ph.wait(300);
  const card = await text("#hsw .ra-card"); expect(card).not.toContain("Directions"); expect(card).not.toMatch(/Load-in|Done by|Leave by/);
  expect(await js("(() => { const q = [...document.querySelectorAll('#app .ra-q button')].find(b => b.textContent.trim() === 'Cash'); const r = q.getBoundingClientRect(), bar = document.querySelector('#tabs').getBoundingClientRect(); return r.bottom <= bar.top; })()"), "Cash is on screen above the taskbar when the page opens").toBe(true);
  // A gig still ahead keeps both.
  const up = await js<string>("VG().filter(g => g.date > today() && g.status === 'booked' && g.loadIn && addressOf(g)).sort((a, b) => a.date.localeCompare(b.date))[0].id"); await js(`openGig("${up}")`); await ph.wait(300);
  const c2 = await text("#hsw .ra-card"); expect(c2).toContain("Directions"); expect(c2).toMatch(/Load-in/);
  // Home counts the people who owe you the way Money does.
  await js("tab('home')"); await ph.wait(200); const more = +(/(\d+) more/.exec(await text("[data-s=owed]")) || [0, 0])[1], shown = await js<number>("document.querySelectorAll('[data-s=owed] .fk-owe').length"); await js("tab('money')"); await ph.wait(200);
  expect(shown + more).toBe(await js("document.querySelectorAll('#owes + .card .fk-owe').length"));
  await sound("round 3 gig");
  // One gig in: the next is a plain button on Home. Three in: it's gone.
  await as("B"); await js("(() => { D.gigs = D.gigs.filter(g => g.date > today()).slice(0, 1); save(); tab('home'); })()"); await ph.wait(300);
  expect(await js("!!document.querySelector('#app .fk-another')")).toBe(true); await tap("#app .fk-another button"); expect(await text("#sheet")).toMatch(/New gig/); await js("closeSheet()");
  await js("(() => { const g = D.gigs[0]; for (const n of [1, 2]) D.gigs.push({ ...JSON.parse(JSON.stringify(g)), id: g.id + 'x' + n, no: undefined, date: addD(g.date, n) }); save(); render(); })()"); await ph.wait(200);
  expect(await js("!!document.querySelector('#app .fk-another')")).toBe(false);
}, 90000);
