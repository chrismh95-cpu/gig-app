// v0.62, the app as it ships: the calendar list says what it leaves out, a repeating "not a gig" stops asking, loaded files come in
// as plain text, there's a way back after anything replaces the whole app, a save the phone refuses is said out loud, tax files
// cover last year, and nothing that arrives on its own redraws the page under a finger.
import { afterAll, afterEach, beforeAll, expect, test } from "vitest";
import { Phone, startAll, stopAll } from "./phone";
Phone.picks = null;
declare const D: any;
beforeAll(startAll, 60000); afterAll(stopAll);
let ph: Phone; afterEach(async () => { expect(ph?.errors || []).toEqual([]); await ph?.close(); });
const js = <T = any>(code: string): Promise<T> => ph.page.evaluate(code) as Promise<T>;
async function tap(sel: string, text = "") {
  const b = await ph.run(([sel, text]: string[]) => { const e = [...document.querySelectorAll(sel)].filter(x => x.getClientRects().length && !(x as HTMLElement).closest("[inert]") && (!text || x.textContent!.includes(text)))[0] as HTMLElement; if (!e) return null; e.scrollIntoView({ block: "center" }); const r = e.getBoundingClientRect(); return [r.x + r.width / 2, r.y + r.height / 2]; }, [sel, text]);
  if (!b) throw new Error(`nothing to tap: ${sel} ${text}`);
  await ph.wait(40); await ph.down([b[0], b[1]]); await ph.wait(30); await ph.up(); await ph.wait(380);
}
async function as(who = "D") { ph = await Phone.open(); await js(`localStorage.setItem("gig-app-data", JSON.stringify(PERSONAS.find(p => p.id === "${who}").make()))`); await ph.page.reload(); await ph.page.waitForFunction(() => !!document.querySelector("#app")?.innerHTML); await ph.wait(250); }
const ics = (evs: string[]) => "BEGIN:VCALENDAR\n" + evs.map(l => "BEGIN:VEVENT\n" + l + "\nEND:VEVENT").join("\n") + "\nEND:VCALENDAR";
const CAL = ics([
  "UID:fest\nSUMMARY:Tahoe Blue Estate\nDTSTART;VALUE=DATE:20270109",                       // an all-day event with nothing gig-like about it
  "UID:off\nSUMMARY:Day off\nDTSTART;VALUE=DATE:20270112",
  "UID:wed\nSUMMARY:Smith wedding\nDTSTART;VALUE=DATE:20270116",
  "UID:bd\nSUMMARY:Rosa's birthday\nDTSTART;VALUE=DATE:20270118",                           // all day, and "birthday" alone isn't work
  "UID:bdp\nSUMMARY:Jim's 50th birthday party\nDTSTART;VALUE=DATE:20270119",                            // all day, with one of the gig words
  "UID:meet\nSUMMARY:Staff meeting\nDTSTART:20270104T090000\nRRULE:FREQ=WEEKLY;COUNT=3",
  "UID:gig1\nSUMMARY:Late show $300\nLOCATION:The Loft\nDTSTART:20270115T210000",
]);
const sort = (text: string) => js(`(() => { const evs = parseICS(${JSON.stringify(text)}); evs.forEach(e => e.src = "c1"); CALQ = calCandidates(evs); calBulk(); })()`);

test("the calendar list says how many all-day events it leaves out and shows them on a tap; ones that look like work are on it from the start", async () => {
  await as(); await sort(CAL); await ph.wait(300);
  const titles = () => js<string[]>(`[...document.querySelectorAll("#imp_list .t1")].map(e => e.textContent)`);
  expect(await titles()).toContain("Smith wedding"); expect(await titles()).toContain("Jim's 50th birthday party"); expect(await titles()).not.toContain("Rosa's birthday"); expect(await titles()).not.toContain("Tahoe Blue Estate"); expect(await titles()).not.toContain("Day off");
  expect(await js(`document.querySelector("#imp_hid").innerText`)).toMatch(/3 all-day events aren't on this list/);
  expect(await js(`document.querySelector("#imp_side").innerText`)).toMatch(/3 unticked events will be set aside as not gigs/);   // the three staff meetings
  await tap("#imp_hidgo"); expect(await titles()).toContain("Tahoe Blue Estate"); expect(await titles()).toContain("Day off"); expect(await js(`document.querySelector("#imp_hid").innerText`)).toMatch(/^6 unticked events will be set aside/);
  expect(await js(`IMP.sel.has(IMP.evs.find(e => e.title === "Tahoe Blue Estate").key)`)).toBe(false);   // shown, not ticked for you
  expect(await ph.sideways()).toEqual({ canPan: 0, scrolledX: 0, wider: 0 });
});
test("with the switch off every all-day event is on the list, and Settings says how many are left out when it's on", async () => {
  await as(); await js(`D.cal.skipAllDay = false`); await sort(CAL); await ph.wait(200);
  expect(await js(`IMP.evs.some(e => e.title === "Day off")`)).toBe(true); expect(await js(`document.querySelector("#imp_hid").innerText`)).not.toMatch(/all-day/);
  await js(`closeSheet(); D.cal.skipAllDay = true; CALQ = calCandidates(parseICS(${JSON.stringify(CAL)}))`); expect(await js(`CALHID.length`)).toBe(3);
});
test("a repeating event you said isn't a gig stops asking for its later dates; one you never answered keeps asking; a date kept as a gig keeps the rest asking", async () => {
  await as(); await sort(CAL); await ph.wait(200);
  // Untick the meeting yourself (it has no place and no pay, so tick it and untick it: that's you saying so), then step 2.
  await js(`IMP.evs.filter(e => e.uid === "meet").forEach(e => { e.told = true; IMP.sel.delete(e.key); }); impDo()`); await ph.wait(300);
  expect(await js(`!!D.cal.notGig.meet`)).toBe(true); expect(await js(`!!D.cal.notGig.gig1`)).toBe(false);
  const later = ics(["UID:meet\nSUMMARY:Staff meeting\nDTSTART:20270104T090000\nRRULE:FREQ=WEEKLY;COUNT=6", "UID:jam\nSUMMARY:Jam night\nDTSTART:20270105T190000\nRRULE:FREQ=WEEKLY;COUNT=2"]);
  await js(`closeSheet(); CALQ = calCandidates(parseICS(${JSON.stringify(later)}))`);
  expect(await js(`CALQ.map(e => e.uid)`)).toEqual(["jam", "jam"]); expect(await js(`Object.keys(D.cal.seen).filter(k => k.startsWith("meet|")).length`)).toBe(6);
  // Leaving the list without touching the jam night: nothing is remembered about it.
  await js(`calBulk(); impDo()`); await ph.wait(200); expect(await js(`!!D.cal.notGig.jam`)).toBe(false);
  // Reopen everything, keep one meeting date as a gig after all: the series asks again from then on.
  await js(`closeSheet(); (() => { const evs = calCandidates(parseICS(${JSON.stringify(later)}), true); IMP = { evs, q: "", range: "all", fromCal: true, resume: true, filter: "all", qs: [], hid: [] }; IMP.sel = new Set([evs.find(e => e.uid === "meet").key]); impDo(); })()`); await ph.wait(300);
  expect(await js(`!!D.cal.notGig.meet`)).toBe(false);
});
test("a backup file with odd things where ids and numbers belong restores as plain text", async () => {
  await as();
  const d = await js<any>(`JSON.parse(JSON.stringify(D))`), odd = `<img src=x onerror="window.__odd=1">`, g = d.gigs.filter((x: any) => x.date >= "2026-12-22").sort((a: any, b: any) => a.date.localeCompare(b.date))[0];
  g.id = [`x'+(window.__odd=2)+'`]; g.no = [odd]; g.venueId = [odd]; g.invoice = { number: [odd], sentAt: "2026-12-01", terms: 14, items: [{ desc: odd, qty: odd, rate: odd }], notes: odd }; g.title = odd;
  d.settings.camp = { name: odd, min: odd }; d.clients[0].name = odd;
  await js(`tab("settings")`); await ph.page.locator("input[type=file][onchange*=importBackup]").setInputFiles({ name: "b.json", mimeType: "application/json", buffer: Buffer.from(JSON.stringify({ app: "gig-app", version: 1, data: d })) });
  await ph.page.waitForSelector("#ask_yes"); await js(`document.querySelector("#ask_yes").click()`); await ph.wait(500);
  for (const p of [`tab("home")`, `tab("gigs")`, `tab("people")`, `tab("money")`, `tab("marketing")`, `tab("admin")`, `openGig(D.gigs.find(g => g.title.includes("onerror")).id)`, `quickInvoice(D.gigs.find(g => g.title.includes("onerror")).id)`]) { await js(p); await ph.wait(250); }
  await js(`closeSheet(); tab("home")`); await ph.wait(200); await tap("#app [onclick*=openGig]"); await ph.wait(300);
  expect(await js(`window.__odd`)).toBeUndefined(); expect(await js(`document.querySelectorAll("img[src=x]").length`)).toBe(0);
  expect(await js(`D.gigs.every(g => /^[\\w-]+$/.test(g.id))`)).toBe(true);
});
test("after a restore, Settings offers one step back, and it brings everything back; what it replaced is kept the same way", async () => {
  await as(); const n = await js<number>(`D.gigs.length`), name = await js<string>(`D.clients[0].name`);
  const small = { gigs: [], clients: [{ id: "c9", name: "Only One", contacts: [] }], venues: [], musicians: [], bands: [], settings: { name: "Sam", cut: {} } };
  await js(`tab("settings")`); expect(await js(`!!document.querySelector("#s_undo")`)).toBe(false);
  await ph.page.locator("input[type=file][onchange*=importBackup]").setInputFiles({ name: "b.json", mimeType: "application/json", buffer: Buffer.from(JSON.stringify({ data: small })) });
  await ph.page.waitForSelector("#ask_yes"); await js(`document.querySelector("#ask_yes").click()`); await ph.wait(500);
  expect(await js(`D.gigs.length`)).toBe(0); await js(`tab("settings")`); expect(await js(`document.querySelector("#s_undo").innerText`)).toMatch(new RegExp(`a backup was restored: ${n} gigs`));
  await tap("#s_undo"); await ph.page.waitForSelector("#ask_yes"); await tap("#ask_yes"); await ph.wait(400);
  expect(await js(`D.gigs.length`)).toBe(n); expect(await js(`D.clients[0].name`)).toBe(name);
  // And back again: the small copy was kept when it was replaced.
  await js(`tab("settings")`); await tap("#s_undo"); await tap("#ask_yes"); await ph.wait(400); expect(await js(`D.clients.map(c => c.name)`)).toEqual(["Only One"]);
  // Start fresh can be taken back too.
  await js(`tab("settings")`); await tap("#s_undo"); await tap("#ask_yes"); await ph.wait(300); await js(`startFresh(); 1`); await ph.page.waitForSelector("#ask_yes"); await tap("#ask_yes"); await ph.wait(500);
  expect(await js(`D.gigs.length`)).toBe(0); await js(`wizClose(); tab("settings")`); await tap("#s_undo"); await tap("#ask_yes"); await ph.wait(400); expect(await js(`D.gigs.length`)).toBe(n);
});
test("earlier copies: the list opens, fits, and nothing is replaced without a yes", async () => {
  await as(); const n = await js<number>(`D.gigs.length`);
  await js(`tab("settings"); historySheet([{ id: "a".repeat(24), at: Date.parse("2026-12-21T15:10:00"), version: 12, gigs: 61 }, { id: "b".repeat(24), at: Date.parse("2026-12-20T09:00:00"), version: 9, gigs: 1 }])`); await ph.wait(350);
  expect(await js(`document.querySelector("#sheet").innerText`)).toMatch(/Before Dec 21, 3:10 PM\s+61 gigs/); expect(await js(`document.querySelector("#sheet").innerText`)).toMatch(/1 gig\b/);
  await tap("#sheet .row", "61 gigs"); await ph.page.waitForSelector("#ask"); expect(await js(`document.querySelector("#ask").innerText`)).toMatch(/Go back to this copy\?/);
  await tap("#ask_no"); expect(await js(`D.gigs.length`)).toBe(n); expect(await ph.sideways()).toEqual({ canPan: 0, scrolledX: 0, wider: 0 });
  await js(`closeSheet(); historySheet([])`); await ph.wait(300); expect(await js(`document.querySelector("#sheet").innerText`)).toMatch(/No earlier copies yet/);
});
test("a save the phone refuses is said out loud and stays said; the next save that works takes it away; the copy in the app is still the newest", async () => {
  await as(); const n = await js<number>(`D.gigs.length`);
  await js(`{ const s = Storage.prototype.setItem; window.__set = s; Storage.prototype.setItem = function (k, v) { if (k === "gig-app-data") { const e = new Error("full"); e.name = "QuotaExceededError"; throw e; } return s.call(this, k, v); }; } 1`);
  await js(`D.gigs.push({ ...D.gigs[0], id: "zz1", title: "After Full", no: undefined }); save()`); await ph.wait(300);
  expect(await js(`document.querySelector("#nosave").innerText`)).toMatch(/couldn't save.*Save a backup/s); expect(await js(`JSON.parse(store()).gigs.length`)).toBe(n + 1);
  const r = await ph.box("#nosave"); expect(r.x).toBeGreaterThanOrEqual(0); expect(r.x + r.w).toBeLessThanOrEqual(390);
  await js(`tab("gigs"); tab("home")`); expect(await js(`!!document.querySelector("#nosave")`)).toBe(true);
  await js(`Storage.prototype.setItem = window.__set; save()`); await ph.wait(200); expect(await js(`!!document.querySelector("#nosave")`)).toBe(false);
  await ph.page.reload(); await ph.page.waitForFunction(() => !!document.querySelector("#app")?.innerHTML); expect(await js(`D.gigs.some(g => g.id === "zz1")`)).toBe(true);
});
test("a second open copy of the app takes what the first one saved instead of writing over it", async () => {
  await as(); const two = await ph.ctx.newPage(); await two.clock.install({ time: new Date("2026-12-22T12:00:00") }); await two.goto(ph.page.url(), { waitUntil: "domcontentloaded" }); await two.waitForFunction(() => !!document.querySelector("#app")?.innerHTML);
  await js(`D.gigs.push({ ...D.gigs[0], id: "tab1", title: "From The First", no: undefined }); save()`); await ph.wait(700);
  expect(await two.evaluate(`D.gigs.some(g => g.id === "tab1")`)).toBe(true);
  await two.evaluate(`D.gigs.push({ ...D.gigs[0], id: "tab2", title: "From The Second", no: undefined }); save()`); await ph.wait(700);
  expect(await js(`D.gigs.filter(g => g.id === "tab1" || g.id === "tab2").length`)).toBe(2); expect(await js(`new Set(D.gigs.map(g => g.no)).size`)).toBe(await js(`D.gigs.length`));
});
test("tax files: this year or last, the column names on the first line, and words stay words in a spreadsheet", async () => {
  await as(); await js(`window.__f = null; download = f => { window.__f = f; }; D.gigs.find(g => g.date < "2026-12-01").payments.push({ amount: 123, method: "Check", date: "2025-06-01", note: "=1+1" }); tab("money"); exportAsk()`); await ph.wait(300);
  expect(await js(`[...document.querySelectorAll("#tax_y button")].map(b => b.textContent + (b.classList.contains("on") ? "*" : ""))`)).toEqual(["2025", "2026*"]);
  await tap("#tax_y button", "2025"); expect(await js(`document.querySelector("#sheet").innerText`)).toMatch(/Every payment in 2025/);
  await tap("#sheet button", "Leave tips out"); await ph.wait(200);
  const last = await js<string>(`window.__f.text()`), name = await js<string>(`window.__f.name`);
  expect(name).toBe("gig-app-payments-2025.csv"); expect(last.split("\n")[0]).toBe(`"Date","Amount","Method","Client","Gig","Gig date","Act","Note"`); expect(last).toContain(`"2025-06-01","123","Check"`); expect(last).toContain(`"'=1+1"`);
  await js(`TAXY = ""; exportCSV("none")`); const now = await js<string>(`window.__f.text()`); expect(await js(`window.__f.name`)).toBe("gig-app-payments-2026.csv"); expect(now.split("\n").length).toBeGreaterThan(3); expect(now.split("\n")[0]).toMatch(/^"Date"/);
  expect(await js(`csvText([["a", -5, "-5", "+1", "@x", "ok"]])`)).toBe(`"a","-5","'-5","'+1","'@x","ok"`);
});
test("sending an invoice again keeps the day it first went out, so a late one stays late", async () => {
  await as(); const id = await js<string>(`(() => { const g = D.gigs.find(g => g.date < "2026-11-01" && g.pay > 0 && g.status !== "cancelled"); g.payments = []; g.status = "invoiced"; g.invoice = { number: g.no, sentAt: "2026-10-02", terms: 14, items: [{ desc: "Music", qty: 1, rate: g.pay }], notes: "" }; save(); return g.id; })()`);
  expect(await js(`isLate(gig("${id}"))`)).toBe(true);
  await js(`IV = { gid: "${id}", v: invFor(gig("${id}")) }; markSent(IV.v)`);
  expect(await js(`gig("${id}").invoice.sentAt`)).toBe("2026-10-02"); expect(await js(`gig("${id}").invoice.resentAt`)).toBe("2026-12-22"); expect(await js(`isLate(gig("${id}"))`)).toBe(true); expect(await js(`invFor(gig("${id}")).date`)).toBe("2026-10-02");
});
test("an invoice PDF keeps accented letters", async () => {
  await as(); const pdf = await js<string>(`(() => { const g = D.gigs.find(g => g.clientId && g.pay > 0); client(g.clientId).name = "Zoë's Bistró"; const v = invFor(g); v.from = "Señor Café Trío"; return new TextDecoder().decode(makePDF(v)); })()`);
  expect(pdf).toContain("(Se\\361or Caf\\351 Tr\\355o)"); expect(pdf).toContain("Zo\\353's Bistr\\363");
});
test("tips saved as $0 stay $0 the next time the pop-up is saved", async () => {
  await as(); const id = await js<string>(`(() => { D.settings.tipFloor = 20; const g = D.gigs.find(g => g.date < "2026-12-01" && g.status !== "cancelled"); g.tips = 0; save(); return g.id; })()`);
  await js(`tipsForm("${id}")`); await ph.wait(300); expect(await js(`document.querySelector("#tp_amt").value`)).toBe("0");
  await js(`tipsSave("${id}")`); await ph.wait(200); expect(await js(`gig("${id}").tips`)).toBe(0);
});
test("something that arrives on its own (the online copy, the calendar) never redraws the page under a finger", async () => {
  await as(); await js(`window.__n = 0; { const r = render; render = function () { __n++; return r(); }; } 1`);
  const y = (await ph.box("#hsw")).y + 60, shown = () => js(`document.querySelector("#hsw .ngig").dataset.id`), before = await shown();
  // Mid-swipe on the Next gig card.
  await ph.down([330, y]); for (let x = 320; x >= 200; x -= 20) { await ph.move([x, y]); await ph.wait(10); }
  await js(`renderSoon()`); for (let x = 180; x >= 60; x -= 20) { await ph.move([x, y]); await ph.wait(10); } await ph.up(); await ph.wait(900);
  expect(await shown()).not.toBe(before); expect(await js(`getComputedStyle(document.querySelector("#hsw")).transform`)).toBe("none");
  // A finger resting on the page (not a swipe): it waits for the lift.
  await js(`tab("more"); __n = 0`); await ph.wait(200); await ph.down([195, 300]); await ph.move([195, 290]); await ph.wait(50); await js(`renderSoon()`); await ph.wait(700); expect(await js(`__n`)).toBe(0);
  await ph.move([195, 280]); await ph.up(); await ph.wait(900); expect(await js(`__n`)).toBe(1);
});
