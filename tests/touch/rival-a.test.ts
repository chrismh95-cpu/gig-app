// "Tonight" (rival A): its setup, its pages and its one-tap answers, with real touches.
import { afterAll, afterEach, beforeAll, expect, test } from "vitest";
import { Phone, startAll, stopAll } from "./phone";
Phone.picks = { all: "a" };   // this file runs on rival A as a whole

beforeAll(startAll, 60000); afterAll(stopAll);
let ph: Phone; afterEach(async () => { await ph?.close(); });
// The app's own functions, by name (they're globals in the page, not in this file).
const js = <T = any>(code: string): Promise<T> => ph.page.evaluate(code) as Promise<T>;
async function tap(sel: string, text = "") {
  const b = await ph.run(([sel, text]: string[]) => {
    const e = [...document.querySelectorAll(sel)].filter(x => x.getClientRects().length && !(x as HTMLElement).closest("[inert]") && (!text || x.textContent!.includes(text)))[0] as HTMLElement;
    if (!e) return null; e.scrollIntoView({ block: "center" }); const r = e.getBoundingClientRect(); return [r.x + r.width / 2, r.y + r.height / 2];
  }, [sel, text]);
  if (!b) throw new Error(`nothing to tap: ${sel} ${text}`);
  await ph.wait(40); await ph.down(b as [number, number]); await ph.wait(30); await ph.up(); await ph.wait(360);
}
const text = (sel = "#app") => ph.run((s: string) => (document.querySelector(s) as HTMLElement)?.innerText || "", sel);
// Nothing broke, nothing pans sideways, and nothing in the page scrolls on its own.
async function sound(where: string) {
  expect(ph.errors, where).toEqual([]);
  expect(await ph.sideways(), where + ": sideways").toEqual({ canPan: 0, scrolledX: 0, wider: 0 });
  expect(await ph.run(() => [...document.querySelectorAll("#app *")].filter(e => /auto|scroll/.test(getComputedStyle(e).overflowY) && e.scrollHeight > e.clientHeight + 1).length), where + ": a box that scrolls").toBe(0);
}

test("a brand-new phone gets through setup by touch", async () => {
  ph = await Phone.open("iPhone 14", true);
  expect(await text("#wiz")).toContain("What do you do?");
  await tap("#wiz .opt", "other people's bands"); expect(await text("#wiz")).toContain("What should we call you?");
  await tap("#su_name"); await ph.page.keyboard.type("casey"); await ph.done("#wz_next"); await tap("#wz_next");
  expect(await text("#wiz")).toContain("Where are your gigs now?");
  await tap("#wiz .opt", "Nothing booked");
  expect(await js("!!document.querySelector('#wiz')")).toBe(false);
  expect(await text()).toContain("Hey Casey"); expect(await text()).toContain("No gigs yet");
  expect(await js("D.settings.level")).toBe("simple");
  await sound("after setup");
}, 60000);

test("setup hands over to the calendar or the plus", async () => {
  ph = await Phone.open("iPhone SE", true);
  await tap("#wiz .opt", "I run a band"); await tap("#su_band1"); await ph.page.keyboard.type("the test pilots"); await ph.done("#wz_next"); await tap("#wz_next");
  await tap("#wiz .opt", "In my texts"); expect(await text("#sheet")).toMatch(/say it like/i);
  expect(await js("D.bands.map(b => b.name).join()")).toBe("The Test Pilots"); await sound("setup, band leader");
}, 60000);

test("add a gig by saying it", async () => {
  ph = await Phone.open();
  await tap(".plus.big"); await tap("#ra_say_note"); await ph.page.keyboard.type("Blue Heron this Saturday 7 to 10, $250");
  const got = await text("#ra_got"); for (const w of ["Sat, Dec 26", "7 to 10 PM", "Blue Heron", "$250"]) expect(got).toContain(w);
  await ph.done("#sheet .sbtn"); await tap("#sheet .sbtn");
  const g = await js("(() => { const g = D.gigs[D.gigs.length - 1]; return [g.date, g.start, g.end, g.pay, venue(g.venueId).name, g.status].join('|'); })()");
  expect(g).toBe("2026-12-26|19:00|22:00|250|Blue Heron|booked"); expect(await text()).toContain("Blue Heron"); await sound("the new gig");
}, 60000);

test("no day: it asks for one, a tap answers it, and that's enough to save", async () => {
  ph = await Phone.open(); const n = await js("D.gigs.length");
  await tap(".plus.big"); await tap("#sheet .sbtn"); expect(await text("#ra_fix")).toContain("Which day?"); expect(await js("D.gigs.length")).toBe(n);
  await tap(".ra-days .chip", "24"); await tap("#sheet .sbtn"); expect(await js("D.gigs.length")).toBe(n + 1);
  expect(await js("needsYou().filter(x => (x.key || '').includes(D.gigs[D.gigs.length - 1].id)).length")).toBe(0); await sound("day only");
}, 60000);

test("paid in cash is one tap on Home, and Undo takes it back", async () => {
  ph = await Phone.open(); const id = await js("document.querySelector('.ra-ask').dataset.id"), was = await js(`JSON.stringify(gig('${id}').payments)`);
  await tap(".ra-ask .ra-q .btn2", "Cash");
  expect(await js(`(() => { const g = gig('${id}'), p = g.payments[g.payments.length - 1]; return [g.status, p.method, paidTotal(g) >= g.pay].join(); })()`)).toBe("paid,Cash,true");
  expect(await text(`.ra-ask[data-id="${id}"]`)).toContain("in cash");
  await tap(".ra-q.done button", "Undo"); expect(await js(`JSON.stringify(gig('${id}').payments)`)).toBe(was); expect(await js(`gig('${id}').status`)).not.toBe("paid"); await sound("undo");
}, 60000);

test("the same answer on a card in the Gigs list, and a yes to an inquiry", async () => {
  ph = await Phone.open(); await tap("nav.tabs button", "Gigs");
  const id = await js("[...document.querySelectorAll('#glist [data-id]')].find(e => e.textContent.includes('Paid?')).dataset.id");
  await tap(`#glist [data-id="${id}"] .btn2`, "Check"); expect(await js(`gig('${id}').status`)).toBe("paid");
  const q = await js("[...document.querySelectorAll('#glist [data-id]')].find(e => e.textContent.includes('Is it a yes?')).dataset.id");
  await tap(`#glist [data-id="${q}"] .btn2`, "Book it"); expect(await js(`gig('${q}').status`)).toBe("booked"); await sound("Gigs");
}, 60000);

test("nudge whoever owes you: the words are ready and only the phone's own app sends them", async () => {
  ph = await Phone.open(); await js("window.handOff = (...a) => OUTBOX.push(a)"); await tap("nav.tabs button", "Money");
  expect(await text(".ra-beat")).toMatch(/December.*November/s); await tap("#owes ~ .card .btn2", "Nudge");
  const w = await js("document.querySelector('#ra_msg_note').value"); expect(w).toMatch(/^Hi .*\$\d/); expect(w).not.toContain("$0");
  await tap("#sheet .ra-send .btn"); expect(await js("OUTBOX.length")).toBe(1); expect(await js("OUTBOX[0][2]")).toBe(w); await sound("Money");
}, 60000);

test("say hi to a client who's gone quiet", async () => {
  ph = await Phone.open(); await js("window.handOff = (...a) => OUTBOX.push(a)"); await tap("nav.tabs button", "People");
  await tap(".ra-while .btn2", "Say hi"); await tap("#sheet .ra-send .btn"); expect(await js("OUTBOX.length")).toBe(1); expect(await js("D.clients.filter(c => c.reached === today()).length")).toBe(1); await sound("People");
}, 60000);

test("turn something off, and it comes back from the same list", async () => {
  ph = await Phone.open(); await tap("nav.tabs button", "More"); await tap(".mt-options"); await tap("#o_off_marketing");
  expect(await js("trackOff('marketing')")).toBe(true); await tap("nav.tabs button", "More"); expect(await text()).not.toContain("Follow-up");
  await tap(".mt-options"); await tap("#o_off_marketing"); expect(await js("trackOff('marketing')")).toBe(false); await tap("nav.tabs button", "More"); expect(await text()).toContain("Follow-up"); await sound("Options");
}, 60000);

test("forty imported gigs, one screen", async () => {
  ph = await Phone.open("iPhone 14", true);
  await ph.run(() => {
    const ev = (t: string, d: string, i: number) => `BEGIN:VEVENT\r\nUID:t${i}@test\r\nSUMMARY:${t}\r\nDTSTART:${d}T190000\r\nDTEND:${d}T220000\r\nLOCATION:${t}\\, 5 Dock St\r\nEND:VEVENT`;
    const l: string[] = []; for (let m = 3; m <= 12; m++) for (const [t, d] of [["Blue Heron", "05"], ["Rusty Nail", "11"], ["Red Door", "18"], ["Pine Room", "20"]]) l.push(ev(t, `2026${String(m).padStart(2, "0")}${d}`, l.length));
    (window as any).__ics = `BEGIN:VCALENDAR\r\n${l.join("\r\n")}\r\nEND:VCALENDAR`;
  });
  await js("wizClose(); D.setup.done = today(); save(); tab('home'); importICS(new File([window.__ics], 'a.ics'))"); await ph.wait(400); await js("document.querySelector('#imp_go').click()"); await ph.wait(500);
  expect(await text("#sheet")).toContain("40 gigs to tidy up"); expect(await js("document.querySelectorAll('.ra-pl').length")).toBe(4);
  await tap("#ra_pp_0"); await ph.page.keyboard.type("150"); await ph.done("#sheet .sbtn"); await tap("#sheet .sbtn");
  expect(await js("D.gigs.filter(g => g.needsInfo).length")).toBe(0); expect(await js("D.gigs.filter(g => g.pay === 150 && g.status === 'paid').length")).toBe(8); expect(await js("D.clients.length")).toBe(4); await sound("tidied");
}, 60000);

for (const [mode, dev] of [["simple", "iPhone SE"], ["advanced", "iPhone 14"]] as const) test(`every tab and page opens in ${mode} on ${dev}`, async () => {
  ph = await Phone.open(dev); await js(`D.settings.level = '${mode}'; save()`);
  for (const t of ["home", "gigs", "people", "money", "more", "admin", "flyers", "marketing", "coach", "profile", "options", "settings"]) { await js(`tab('${t}')`); await ph.wait(60); await sound(`${mode} ${t}`); }
  for (const w of ["past", "all"]) { await js(`tab('gigs'); gigsWhen('${w}')`); await sound(`${mode} gigs ${w}`); }
  const ids = await js<string[]>("['paid','booked','invoiced','inquiry','cancelled'].map(s => (D.gigs.find(g => g.status === s) || {}).id).filter(Boolean)");
  for (const id of ids) { await js(`openGig('${id}')`); await ph.wait(60); await sound(`${mode} gig ${id}`); expect(await js("document.querySelectorAll('#app > header.nh').length")).toBe(1); }
  for (const x of ["openMoney('month','2026-12')", "openMoney('invoices')", "openPeople('client', D.clients[0].id)", "openPeople('venue', D.venues[0].id)", "openPeople('band', D.bands[0].id)", "openMoney('gigexp', D.gigs[0].id)"]) { await js(x); await ph.wait(60); await sound(`${mode} ${x}`); }
}, 90000);

test("a gig's card still swipes to the next one, three fast in a row", async () => {
  for (const mode of ["simple", "advanced"]) {
    ph = await Phone.open(); await js(`D.settings.level = '${mode}'; save(); openGig(homeSeq()[3].id)`); await ph.wait(100);
    const b = (await ph.box("#hsw"))!, y = b.y + 60;
    for (let i = 0; i < 3; i++) { await ph.swipe(320, y, 60, y); await ph.wait(40); }
    await ph.wait(400); expect(await js("homeSeq().findIndex(g => g.id === nav.stack[nav.stack.length - 1].id)")).toBe(6); await sound(mode + " swipes"); if (mode === "simple") await ph.close();
  }
}, 60000);

test("closing a half-said gig and All the details keep working", async () => {
  ph = await Phone.open(); await js("gigForm(); RA_A.text = 'Harbor Lights party Jan 9 6pm to 9, $400'; ra_addDraw()"); await ph.wait(500); await tap("#sheet .ra-all");
  expect(await js("[val('g_date'), val('g_start'), val('g_end'), val('g_pay')].join('|')")).toBe("2027-01-09|18:00|21:00|400"); await tap("#sheet .sbtn"); expect(await js("D.gigs[D.gigs.length - 1].pay")).toBe(400); await sound("All the details");
}, 60000);

test("a swipe left on a card in the Gigs list opens its menu; right, up and a tap don't", async () => {
  ph = await Phone.open(); await tap("nav.tabs button", "Gigs"); await ph.run(() => scrollTo(0, 0)); await ph.wait(100);
  const id = await js("document.querySelectorAll('#glist [data-sw=card]')[1].dataset.id"), at = async () => (await ph.box(`#glist [data-id="${id}"]`))!;
  const open = () => js<number>("document.querySelectorAll('#sheet .ov').length");
  let b = await at(); await ph.swipe(120, b.y + 30, 330, b.y + 30); await ph.wait(300); expect(await open()).toBe(0); expect((await at()).x).toBe(b.x);
  await ph.swipe(200, b.y + 90, 196, b.y - 60); await ph.wait(500); expect(await open()).toBe(0);
  // It follows the finger, never past its stop, and nothing is redrawn while the finger is down.
  await ph.run((i: string) => { (document.querySelector(`#glist [data-id="${i}"]`) as any).__same = 1; scrollTo(0, 0); }, id); await ph.wait(200); b = await at();
  await ph.down([320, b.y + 30]); for (const x of [300, 260, 200, 120, 60]) { await ph.move([x, b.y + 30]); await ph.wait(16); }
  expect(Math.round((await at()).x - b.x)).toBe(-120); expect(await js(`document.querySelector('#glist [data-id="${id}"]').__same`)).toBe(1); expect(await ph.sideways()).toEqual({ canPan: 0, scrolledX: 0, wider: 0 });
  await ph.up(); await ph.wait(450); expect(await text("#sheet")).toContain("Go to gig"); expect(Math.round((await at()).x)).toBe(Math.round(b.x));
  await tap("#sheet .btn2", "Cash"); expect(await js(`gig('${id}').status`)).toBe("paid"); await sound("card menu");
  // Again and again, fast: one menu each time.
  for (let i = 0; i < 3; i++) { const c = await ph.box("#glist [data-sw=card]"); await ph.swipe(300, c!.y + 30, 90, c!.y + 30); await ph.wait(300); expect(await open()).toBe(1); await js("closeSheet()"); await ph.wait(60); }
  await sound("fast swipes");
}, 60000);

test("the box reads a gig the way people text it", async () => {
  ph = await Phone.open();
  const read = (t: string) => js(`(() => { const r = ra_read(${JSON.stringify(t)}, today()); return [r.date, r.start, r.end, r.pay, r.venueId ? venue(r.venueId).name : r.place, r.title].map(x => x || "").join("|"); })()`);
  for (const [t, want] of [
    ["Blue Heron this Saturday 7 to 10, $250", "2026-12-26|19:00|22:00|250|Blue Heron|"],
    ["Hey are you free Saturday Jan 16? Need a drummer at The Copper Kettle, 8-11, pays 200", "2027-01-16|20:00|23:00|200|The Copper Kettle|"],
    ["yo my drummer bailed can you cover friday at Rusty Nail 9pm 150 cash", "2026-12-25|21:00||150|Rusty Nail|"],
    ["Can you play the Red Door on the 14th at 8? pays 175", "2027-01-14|20:00||175|The Red Door|"],
    ["Rusty Nail 8-11 fri 200", "2026-12-25|20:00|23:00|200|Rusty Nail|"],
    ["Sunday brunch 11-2 Driftwood $180", "2026-12-27|11:00|14:00|180|The Driftwood Bar|Brunch"],
    ["Wedding 6/12/27 4-9pm 1200 cash", "2027-06-12|16:00|21:00|1200||Wedding"],
    ["Harbor Lights party 7", "|19:00||||Harbor Lights Party"], ["gig tomorrow 6:30", "2026-12-23|18:30||||"],
  ]) expect(await read(t), t).toBe(want);
  await sound("reading");
}, 60000);

// Any one of my areas can be lifted out and sit among today's pages.
test("each area works alone, and the rest works without it", async () => {
  for (const [a, alone] of ["home", "gigs", "gig", "add", "setup", "import", "money", "people", "needs", "more"].flatMap(a => [[a, true], [a, false]] as const)) {
    ph = await Phone.open(); await js(`VPICKS.all = '*'; Object.keys(VAREAS).forEach(k => VPICKS[k] = (k === '${a}') === ${alone} ? 'a' : '0'); vSave()`); await ph.page.reload(); await ph.wait(250);
    expect(await js(`vRunning('${a}', 'a')`)).toBe(alone);
    for (const t of ["home", "gigs", "people", "money", "more", "admin", "options"]) { await js(`tab('${t}')`); await sound(`${a} ${alone ? "alone" : "left out"}: ${t}`); }
    await js("openGig(homeSeq()[3].id)"); await ph.wait(30); await js("gigForm()"); await ph.wait(60); await js("closeSheet(); setupOpen()"); await ph.wait(60); await js("wizClose()"); await sound(`${a} ${alone ? "alone" : "left out"}: gig, new gig, setup`); await ph.close();
  }
  ph = await Phone.open();
}, 120000);
