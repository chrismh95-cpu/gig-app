// Rival B, "Your call": the app only shows what you track. Real touches on the pretend phone.
// Every test also checks: no page errors, nothing wider than the screen, no box in the page that scrolls on its own.
import { afterAll, beforeAll, expect, test } from "vitest";
import { Phone, startAll, stopAll } from "./phone";
Phone.picks = { all: "b" };   // this file runs on rival B as a whole
declare const D: any, tab: any, openGig: any, openPeople: any, openMoney: any, importICS: any, addD: any, today: any, nav: any, rb_preset: any, rb_on: any, VIEWS: any, OUTBOX: any[], closeSheet: any, save: any, paidTotal: any;

beforeAll(startAll); afterAll(stopAll);

const phone = async (fresh = false, device = "iPhone 14") => {
  const ph = await Phone.open(device, fresh);
  await ph.ctx.route((u: URL) => u.hostname !== "127.0.0.1", r => r.abort());   // never leaves this machine
  await ph.ctx.route(/^(sms|mailto):/, r => r.abort());
  return ph;
};
// A finger tap in the middle of the first match (after bringing it into view), or of the one with these words.
const at = (ph: Phone, sel: string, words = "") => ph.run(([s, w]: string[]) => {
  const l = [...document.querySelectorAll<HTMLElement>(s)].filter(e => e.getClientRects().length && (!w || (e.textContent || "").includes(w))), e = l[0]; if (!e) return null;
  e.scrollIntoView({ block: "center" }); const r = e.getBoundingClientRect(), x = r.left + r.width / 2, y = r.top + r.height / 2, hit = document.elementFromPoint(x, y);
  return { x, y, ok: !!hit && (e === hit || e.contains(hit) || hit.contains(e)) };
}, [sel, words]);
async function tap(ph: Phone, sel: string, words = "") {
  await ph.done(sel); const p = await at(ph, sel, words); expect(p, `${sel} ${words} is on the page`).not.toBeNull(); expect(p!.ok, `${sel} ${words} isn't covered`).toBe(true);
  await ph.wait(40); await ph.down([p!.x, p!.y]); await ph.wait(30); await ph.up(); await ph.wait(280);
}
const type = async (ph: Phone, id: string, v: string) => { await tap(ph, "#" + id); await ph.page.fill("#" + id, v); await ph.run(() => (document.activeElement as HTMLElement)?.blur()); await ph.wait(80); };
const windows = (ph: Phone) => ph.run(() => [...document.querySelectorAll("#app *")].filter(e => /auto|scroll/.test(getComputedStyle(e).overflowY) && e.scrollHeight > e.clientHeight + 1).length);
async function sound(ph: Phone, where: string) {
  expect(await ph.sideways(), where).toEqual({ wider: 0, scrolledX: 0, canPan: 0 });
  expect(await windows(ph), where + " has no box that scrolls on its own").toBe(0);
  expect(ph.errors, where).toEqual([]);
}
const text = (ph: Phone, sel = "#app") => ph.run((s: string) => (document.querySelector(s) as HTMLElement)?.innerText || "", sel);
const tabs = (ph: Phone) => ph.run(() => [...document.querySelectorAll<HTMLElement>("#tabs button, nav.tabs button")].map(b => b.innerText.trim()).filter((x, i, a) => x && a.indexOf(x) === i));

test("a brand-new phone gets through setup by touch, Drummer Mode", async () => {
  const ph = await phone(true);
  await type(ph, "su_name", "sunny"); await tap(ph, "#wz_next");
  await tap(ph, "#wiz .wz-card, #wiz button, #wiz label", "Just my gigs"); await tap(ph, "#wz_next");
  await tap(ph, "#wiz .wz-card, #wiz button, #wiz label", "On paper"); await tap(ph, "#wz_next");
  expect(await ph.run(() => [D.settings.name, D.settings.level, !!D.setup.done, !!document.querySelector("#wiz")?.innerHTML])).toEqual(["Sunny", "simple", true, false]);
  expect(await text(ph)).toContain("Add your first gig"); await sound(ph, "Home after setup");
  for (const t of ["gigs", "people", "money", "more"]) { await ph.run((t: string) => tab(t), t); await ph.wait(80); await sound(ph, "empty " + t); }
  await ph.close();
}, 60000);

test("setup, let me pick: what's turned off there is off, and listed in What I track", async () => {
  const ph = await phone(true);
  await type(ph, "su_name", "Casey"); await tap(ph, "#wz_next");
  await tap(ph, "#wiz .wz-card, #wiz button, #wiz label", "Let me pick"); await tap(ph, "#wz_next");
  await tap(ph, "#wiz .rb-sw .switch");   // the first one: Pay
  await tap(ph, "#wz_next");
  await tap(ph, "#wiz .wz-card, #wiz button, #wiz label", "On paper"); await tap(ph, "#wz_next");
  expect(await ph.run(() => [rb_on("pay"), rb_on("tips"), rb_on("invoices"), rb_on("clients")])).toEqual([false, false, false, true]);
  await tap(ph, "nav.tabs button", "More"); await tap(ph, ".rb-door");
  expect(await text(ph, "#rb_offs + .card")).toContain("Pay"); await sound(ph, "What I track");
  await ph.close();
}, 60000);

test("every tab and every page, in both modes and with everything off", async () => {
  const ph = await phone();
  for (const mode of ["advanced", "simple", "off"]) {
    await ph.run((m: string) => { if (m === "off") { rb_preset("advanced"); ["pay", "tips", "invoices", "splits", "expenses", "clients", "contacts", "venues", "bands", "marketing", "flyers", "coach", "links", "tiers", "stats", "picky"].forEach(k => (window as any).eval(`rb_put("${k}", false)`)); } else rb_preset(m); }, mode);
    for (const t of ["home", "gigs", "people", "money", "more", "track", "options", "settings", "profile", "admin", "marketing", "flyers", "coach"]) {
      await ph.run((t: string) => tab(t), t); await ph.wait(60); expect((await text(ph)).length, `${mode} ${t}`).toBeGreaterThan(20); await sound(ph, `${mode} ${t}`);
    }
    for (const seg of ["clients", "venues", "musicians", "bands"]) { await ph.run((s: string) => { (window as any).eval(`ui.people="${s}"`); tab("people"); }, seg); await ph.wait(40); await sound(ph, `${mode} people ${seg}`); }
    const ids = await ph.run(() => ({ past: D.gigs.find((g: any) => g.date < today()).id, next: D.gigs.find((g: any) => g.date > today()).id, c: D.clients[0].id, v: D.venues[0].id, m: D.musicians[0].id, b: D.bands[0].id }));
    for (const g of [ids.past, ids.next]) { await ph.run((g: string) => openGig(g), g); await ph.wait(60); await sound(ph, `${mode} gig`); }
    for (const [k, id] of [["client", ids.c], ["venue", ids.v], ["musician", ids.m], ["band", ids.b]]) { await ph.run(([k, id]: string[]) => openPeople(k, id), [k, id]); await ph.wait(60); await sound(ph, `${mode} ${k}`); }
    for (const [k, id] of [["month", "2026-12"], ["invoices", ""], ["gear", ""], ["car", ""]]) { await ph.run(([k, id]: string[]) => openMoney(k, id), [k, id]); await ph.wait(60); await sound(ph, `${mode} ${k}`); }
  }
  await ph.close();
}, 120000);

test("What I track: a switch turns a thing off everywhere, the list says so, one tap brings it back", async () => {
  const ph = await phone(); const before = await ph.run(() => JSON.stringify([D.gigs, D.clients, D.venues]));
  await tap(ph, "nav.tabs button", "More"); await tap(ph, ".rb-door");
  await tap(ph, "#tr_pay .switch"); expect(await ph.run(() => [D.settings.off.pay, rb_on("invoices")])).toEqual([true, false]);
  await tap(ph, "#tr_expenses .switch");
  expect(await tabs(ph), "the taskbar holds still while you look at it").toContain("Money");
  await tap(ph, "nav.tabs button", "Home"); expect(await tabs(ph)).not.toContain("Money"); expect(await text(ph)).not.toMatch(/\$\d/); await sound(ph, "Home without pay");
  await tap(ph, "nav.tabs button", "Gigs"); expect(await text(ph)).not.toMatch(/\$\d/);
  await tap(ph, "nav.tabs button", "More"); expect(await text(ph, ".rb-door")).toMatch(/turned off/); await tap(ph, ".rb-door");
  expect(await text(ph, "#rb_offs + .card")).toContain("Pay"); await tap(ph, "#rb_offs + .card #tr_pay .switch");
  expect(await ph.run(() => rb_on("pay"))).toBe(true);
  await tap(ph, "nav.tabs button", "Home"); expect(await tabs(ph)).toContain("Money"); expect(await text(ph)).toMatch(/\$\d/);
  expect(await ph.run(() => JSON.stringify([D.gigs, D.clients, D.venues])), "nothing was deleted or changed").toBe(before);
  await sound(ph, "back on"); await ph.close();
}, 60000);

test("changing modes loses nothing, and Undo puts the switches back", async () => {
  const ph = await phone(); const before = await ph.run(() => JSON.stringify([D.gigs, D.clients, D.bands, D.expenses]));
  await ph.run(() => tab("track")); await tap(ph, "#tr_flyers .switch");
  await tap(ph, ".rb-pre", "Drummer"); expect(await ph.run(() => [D.settings.level, rb_on("invoices"), rb_on("bands")])).toEqual(["simple", false, false]);
  await tap(ph, ".rb-undo .btn2"); expect(await ph.run(() => [D.settings.level === "simple", rb_on("invoices"), rb_on("flyers")])).toEqual([false, true, false]);
  await tap(ph, ".rb-pre", "Drummer"); await tap(ph, "#tr_expenses .switch"); expect(await ph.run(() => [D.settings.level, rb_on("expenses")]), "one switch wins over the mode").toEqual(["simple", true]);
  await tap(ph, ".rb-pre", "Manager"); expect(await ph.run(() => JSON.stringify([D.gigs, D.clients, D.bands, D.expenses]))).toBe(before);
  await sound(ph, "modes"); await ph.close();
}, 60000);

test("the dots: I don't track this, Undo, and the way back", async () => {
  const ph = await phone(); await ph.run(() => tab("home"));
  await tap(ph, "#owes .rb-dots"); expect(await text(ph, "#sheet")).toContain("I don't track pay"); expect(await ph.run(() => rb_on("pay")), "never instant").toBe(true);
  await tap(ph, "#sheet .row", "I don't track pay"); expect(await ph.run(() => rb_on("pay"))).toBe(false); expect(await text(ph, ".rb-undo")).toContain("What I track");
  await tap(ph, ".rb-undo .btn2"); expect(await ph.run(() => rb_on("pay"))).toBe(true); expect(await ph.run(() => !!document.querySelector("#owes"))).toBe(true);
  await tap(ph, "#owes .rb-dots"); await tap(ph, "#sheet .row", "I don't track pay"); await tap(ph, ".rb-undo .lnk");
  expect(await ph.run(() => nav.tab)).toBe("track"); await tap(ph, "#rb_offs + .card #tr_pay .switch"); expect(await ph.run(() => rb_on("pay"))).toBe(true);
  await sound(ph, "after the dots"); await ph.close();
}, 60000);

test("Not now hides a part for a week, and What I track shows it again", async () => {
  const ph = await phone(); await ph.run(() => tab("home"));
  await tap(ph, "#owes .rb-dots"); await tap(ph, "#sheet .row", "Not now"); expect(await ph.run(() => !!document.querySelector("#owes"))).toBe(false);
  await ph.run(() => tab("track")); expect(await text(ph, "#rb_hid + .card")).toContain("Who owes you"); await tap(ph, "#rb_hid + .card button", "Show now");
  await ph.run(() => tab("home")); expect(await ph.run(() => !!document.querySelector("#owes"))).toBe(true); await sound(ph, "not now"); await ph.close();
}, 60000);

test("a Needs you row pulled left opens the little menu; a short pull, an up-and-down drag or a lost touch doesn't", async () => {
  const ph = await phone(); await ph.run(() => tab("admin"));
  const row = async () => { await at(ph, ".rb-pull"); await ph.wait(40); return ph.box(".rb-pull"); }, open = () => ph.run(() => !!document.querySelector("#sheet .ov")), rest = () => ph.run(() => (document.querySelector(".rb-pull .rb-in") as HTMLElement).getBoundingClientRect().left - (document.querySelector(".rb-pull") as HTMLElement).getBoundingClientRect().left);
  let b = await row(); await ph.swipe(b.cx + 40, b.cy, b.cx + 5, b.cy); await ph.wait(400); expect(await open(), "35px isn't enough").toBe(false); expect(Math.round(await rest())).toBe(0);
  b = await row(); await ph.swipe(b.cx, b.cy, b.cx + 120, b.cy); await ph.wait(400); expect(await open(), "to the right does nothing").toBe(false); expect(Math.round(await rest())).toBe(0);
  b = await row(); await ph.swipe(b.cx, b.cy, b.cx + 6, b.cy - 120, 10, 12); await ph.wait(400); expect(await open(), "scrolling").toBe(false);
  b = await row(); await ph.down([b.cx + 80, b.cy]); for (let i = 1; i < 8; i++) await ph.move([b.cx + 80 - i * 20, b.cy]); await ph.cancel(); await ph.wait(400); expect(await open(), "a lost touch").toBe(false); expect(Math.round(await rest())).toBe(0);
  b = await row(); await ph.down([b.cx + 90, b.cy]); for (let i = 1; i <= 12; i++) { await ph.move([b.cx + 90 - i * 12, b.cy]); await ph.wait(20); } expect(await rest(), "follows the finger").toBeLessThan(-60); await sound(ph, "mid pull"); expect(await open(), "nothing opens under the finger").toBe(false);
  await ph.up(); await ph.wait(400); expect(await open(), "a slow pull").toBe(true); expect(Math.round(await rest())).toBe(0); await tap(ph, "#sheet .shead button", "Close");
  for (let n = 0; n < 3; n++) { b = await row(); await ph.swipe(b.cx + 90, b.cy, b.cx - 60, b.cy); await ph.wait(400); expect(await open(), "a quick one, time " + n).toBe(true); expect(await ph.run(() => document.querySelectorAll("#sheet .ov").length), "one pop-up").toBe(1); await tap(ph, "#sheet .shead button", "Close"); }
  await sound(ph, "after pulling"); await ph.close();
}, 90000);

test("last night's gig, paid in cash: two taps from Home, and Undo", async () => {
  const ph = await phone();
  await ph.run(() => { D.gigs.push({ ...JSON.parse(JSON.stringify(D.gigs[0])), id: "gx1", no: 0, title: "Tuesday Trio", date: addD(today(), -1), status: "booked", payments: [], pay: 180, invoice: null }); save(); tab("home"); });
  const g = () => ph.run(() => { const g = D.gigs.find((g: any) => g.id === "gx1"); return [g.status, paidTotal(g), (g.payments || []).map((p: any) => p.method).join()]; });
  await tap(ph, ".rb-just .btn"); await tap(ph, ".rb-how button", "Cash"); expect(await g()).toEqual(["paid", 180, "Cash"]);
  await tap(ph, ".rb-undo .btn2"); expect(await g()).toEqual(["booked", 0, ""]);
  await ph.run(() => openGig("gx1")); await ph.wait(100); await tap(ph, ".stbar button", "Paid"); await tap(ph, ".rb-how button", "Cash"); expect(await g()).toEqual(["paid", 180, "Cash"]);
  await sound(ph, "paid"); await ph.close();
}, 60000);

test("who owes you: Nudge hands the words to the phone and remembers when", async () => {
  const ph = await phone(); await ph.run(() => { window.open = () => null; }); await tap(ph, "nav.tabs button", "Money");
  await tap(ph, ".rb-owe .btn2", "Nudge"); expect(await ph.run(() => OUTBOX.length)).toBe(1); expect(await ph.run(() => D.gigs.some((g: any) => g.nudged === today()))).toBe(true);
  expect(ph.errors).toEqual([]); await ph.close();
}, 60000);

test("someone you haven't played for: Say hi, and they're in touch today", async () => {
  const ph = await phone(); await tap(ph, "nav.tabs button", "People"); const n = await ph.run(() => document.querySelectorAll(".rb-q").length); expect(n).toBeGreaterThan(0);
  await tap(ph, ".rb-q .btn"); expect(await ph.run(() => OUTBOX.length)).toBe(1); expect(await ph.run(() => D.clients.filter((c: any) => c.reached === today()).length)).toBe(1); expect(await ph.run(() => document.querySelectorAll(".rb-q").length)).toBe(n - 1);
  expect(ph.errors).toEqual([]); await ph.close();
}, 60000);

test("a gig from a text: a name and a day are enough, the rest is typed", async () => {
  const ph = await phone(); const n = await ph.run(() => D.gigs.length);
  await tap(ph, ".plus.big"); await tap(ph, "#sheet .sbtn"); expect(await ph.run(() => D.gigs.length), "it says what's missing").toBe(n);
  await type(ph, "rb_title", "patio set"); await tap(ph, "#rb_days .chip", "Tomorrow"); await type(ph, "rb_start", "19:00"); await type(ph, "rb_where", "the made up patio"); await type(ph, "rb_pay", "250"); await tap(ph, "#sheet .sbtn");
  expect(await ph.run(() => { const g = D.gigs[D.gigs.length - 1]; return [D.gigs.length, g.title, g.date === addD(today(), 1), g.start, +g.pay, g.status, D.venues.find((v: any) => v.id === g.venueId).name]; })).toEqual([n + 1, "Patio Set", true, "19:00", 250, "booked", "The Made Up Patio"]);
  await tap(ph, "nav.tabs button", "Home"); expect(await text(ph, ".rb-ng")).toContain("Patio Set"); expect(await text(ph, ".rb-ng")).toContain("Tomorrow"); await sound(ph, "added"); await ph.close();
}, 60000);

// Forty gigs out of a calendar, nothing filled in.
const pile = (ph: Phone) => ph.run(() => { D.setup = { done: "2026-12-22" }; D.settings.name = "Casey"; D.settings.pickyBtn = true; const w = document.querySelector("#wiz") as HTMLElement; if (w) (window as any).eval("wizClose()"); const N = ["Patio Set", "Trivia Night", "Oak Room Jazz", "Farm Market", "Private Party"]; let s = ""; for (let i = 0; i < 40; i++) { const d = addD("2026-10-20", i * 2).replace(/-/g, ""); s += `BEGIN:VEVENT\r\nUID:e${i}@example.com\r\nSUMMARY:${N[i % 5]}\r\nLOCATION:Gig room ${i % 5}\r\nDTSTART:${d}T190000\r\nDTEND:${d}T220000\r\nEND:VEVENT\r\n`; } importICS(new File(["BEGIN:VCALENDAR\r\n" + s + "END:VCALENDAR"], "a.ics")); });
test("a pile of imported gigs: say you don't track clients, right there, and get it back", async () => {
  const ph = await phone(true); await pile(ph); await ph.wait(500);
  await tap(ph, "#imp_go"); expect(await ph.run(() => D.gigs.filter((g: any) => g.needsInfo).length)).toBe(40);
  expect(await ph.run(() => !!document.querySelector("#b_save"))).toBe(true);
  await tap(ph, "#sheet .rb-fd .rb-dots"); await tap(ph, "#sheet .ov:last-child .row", "I don't track clients");
  expect(await ph.run(() => [rb_on("clients"), !!document.querySelector("#b_save"), (document.querySelector("#b_client") as HTMLElement)?.closest(".f")!.getClientRects().length]), "still filling in, one question fewer").toEqual([false, true, 0]);
  await tap(ph, ".rb-undo .btn2"); expect(await ph.run(() => [rb_on("clients"), !!document.querySelector("#b_save"), (document.querySelector("#b_client") as HTMLElement).getClientRects().length > 0])).toEqual([true, true, true]);
  await ph.run(() => { closeSheet(); tab("admin"); }); await ph.wait(100); await sound(ph, "the pile");
  await tap(ph, ".rb-asks .chip", "Client"); await tap(ph, ".rb-asks .chip", "Pay"); await tap(ph, ".rb-asks .chip", "Who played"); await tap(ph, ".rb-asks .chip", "Venue");
  await tap(ph, ".rb-pile button", "fine as they are"); expect(await ph.run(() => D.gigs.filter((g: any) => g.needsInfo).length)).toBe(0); expect(await ph.run(() => document.querySelectorAll(".rb-pull").length), "at most one more suggestion").toBeLessThan(2);
  await tap(ph, "nav.tabs button", "More"); await tap(ph, ".rb-door"); await tap(ph, "#rb_offs + .card #tr_clients .switch"); expect(await ph.run(() => rb_on("clients"))).toBe(true);
  await sound(ph, "tidied"); await ph.close();
}, 90000);

test("a small phone holds it all too", async () => {
  const ph = await phone(false, "iPhone SE");
  for (const t of ["home", "gigs", "people", "money", "more", "track", "options", "admin"]) { await ph.run((t: string) => tab(t), t); await ph.wait(60); await sound(ph, "SE " + t); }
  await ph.run(() => { const g = D.gigs.find((g: any) => g.date > today()); openGig(g.id); }); await ph.wait(100); await sound(ph, "SE gig");
  await ph.close();
}, 60000);

test("Home puts what you tap first, and only the next time it opens", async () => {
  const ph = await phone(); await ph.run(() => tab("home")); const order = () => ph.run(() => [...document.querySelectorAll<HTMLElement>(".rb-s")].map(e => e.dataset.s));
  expect(((await order()) as string[]).indexOf("month")).toBeGreaterThan(1);
  for (let i = 0; i < 3; i++) { await tap(ph, '[data-s="month"] .rb-vs'); await tap(ph, "nav.tabs button", "Home"); }
  const o = (await order()) as string[]; expect(o.filter(k => k !== "just")[0]).toBe("month");
  await sound(ph, "Home, reordered"); await ph.close();
}, 60000);

test("Drummer Mode hides boxes without blanking them: saving Profile and a gig's pay keeps the rest", async () => {
  const ph = await phone(); await ph.run(() => { rb_preset("simple"); D.settings.checkTo = "Sunny Sample"; D.settings.terms = 30; save(); tab("profile"); });
  const keep = () => ph.run(() => ["business", "checkTo", "terms", "loadInMin", "packOutMin", "nextNo", "venmo"].map(k => D.settings[k] ?? ({ loadInMin: 60, packOutMin: 30 } as any)[k] ?? "").join("|")), was = await keep();
  expect(await text(ph)).not.toMatch(/invoice/i); await type(ph, "s_name", "Casey"); await tap(ph, "#app .btn", "Save"); expect(await ph.run(() => D.settings.name)).toBe("Casey"); expect(await keep()).toBe(was);
  const id = await ph.run(() => { const g = D.gigs.find((g: any) => g.date > today() && g.status === "booked"); g.terms = 45; save(); openGig(g.id); return g.id; }); await ph.wait(100);
  await ph.run((id: string) => (window as any).eval(`gigEdit("${id}","pay")`), id); await ph.wait(300); expect(await text(ph, "#sheet")).not.toContain("Payment due"); await type(ph, "g_pay", "410"); await tap(ph, "#sheet .btn", "Save");
  expect(await ph.run((id: string) => { const g = D.gigs.find((g: any) => g.id === id); return [+g.pay, g.terms]; }, id)).toEqual([410, 45]);
  await sound(ph, "saved"); await ph.close();
}, 60000);
