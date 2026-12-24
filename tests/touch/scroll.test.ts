// The page goes where your finger takes it and nowhere else. A phone's browser changes the height of the window while you scroll (its bar
// slides away going down and comes back going up), so every scroll in here does that too. With and without Picky on the page.
import { afterAll, afterEach, beforeAll, describe, expect, test } from "vitest";
import { Phone, startAll, stopAll } from "./phone";
Phone.picks = null;   // the app exactly as it ships: Picky only talks there
let ph: Phone;
beforeAll(startAll); afterAll(stopAll);
afterEach(async () => { expect(ph.errors).toEqual([]); await ph.close(); });
const js = (s: string) => ph.page.evaluate(s) as Promise<any>;
const SHORT = 600, TALL = 664, bar = (up: boolean) => ph.page.setViewportSize({ width: 390, height: up ? SHORT : TALL });
const y = () => js(`Math.round(scrollY)`), end = () => js(`document.documentElement.scrollHeight-innerHeight`);
// One slow drag of `by` px (minus = down the page), the bar sliding half way through. Then a wait: anything that wants to pull the page back has had its chance.
async function drag(by: number, barUp: boolean) {
  const from = by < 0 ? 520 : 190, x = 14; await ph.down([x, from]); for (let i = 1; i <= 10; i++) { await ph.move([x, from + by * i / 10]); await ph.wait(14); if (i === 5) await bar(barUp); } await ph.up(); await ph.wait(40);
}
// To the bottom, then up a little, a few times. Returns what jumped.
export async function wander(name: string, bad: string[]) {
  await bar(true); await ph.wait(700);   // his own move to the thing is done
  for (let k = 0; k < 3; k++) await drag(-300, false); await js(`scrollTo(0,document.documentElement.scrollHeight)`); await ph.wait(120);
  let was = await y(); const max = await end(); if (max < 250) return;
  for (const [by, up] of [[140, true], [120, true], [-90, false], [150, true]] as [number, boolean][]) {
    await drag(by, up); const now = await y(), want = Math.max(0, was - by); if (Math.abs(now - want) > 75) { bad.push(`${name}: finger ${by}, page went ${was} → ${now}`); return; } was = now;
    await ph.wait(330); const rest = await y(); if (Math.abs(rest - was) > 75) { bad.push(`${name}: moved by itself ${was} → ${rest}`); return; } was = rest;
  }
}
const past = `D.gigs.find(g=>g.act!=="solo"&&owed(g)>0&&g.date<today()).id`;
const PAGES = [`tab("home")`, `tab("gigs")`, `openGig(${past})`, `openGig(D.gigs.find(g=>g.date>today()).id)`, `tab("people")`, `tab("people");ui.people="musicians";render()`, `openPeople("client",D.clients[0].id)`, `openPeople("venue",D.venues[0].id)`, `openPeople("band",D.bands[0].id)`, `tab("money")`, `tab("money");ui.moneySide="exp";render()`, `openMoney("month",today().slice(0,7))`, `openMoney("gigexp",${past})`, `openMoney("car","")`, `openMoney("invoices","")`, `openMoney("invset","")`, `tab("admin")`, `tab("more")`, `tab("marketing")`, `tab("coach")`, `tab("profile")`, `tab("settings")`, `tab("options")`, `tab("flyers");flyNew("dates")`, `tab("track")`, `rb_preset("simple");rb_tabs();tab("home")`, `rb_preset("simple");rb_tabs();openGig(${past})`, `rb_preset("simple");rb_tabs();tab("money")`];
describe.each(["with Picky's cards", "on his walkthrough", "with the snake running", "on the last step"])("scrolling, %s", how => {
  test.each([0, 1])("no page ever moves by itself (half %i)", async half => {
    ph = await Phone.open(); const bad: string[] = [], keep = await js(`JSON.stringify(D)`); await js(`Element.prototype.animate&&0`);
    for (const open of PAGES.filter((_, i) => i % 2 === half)) {
      await js(`tourEnd(1);closeSheet();D=JSON.parse(${JSON.stringify(keep)});rb_tabs();D.settings.pickyBtn=${how !== "with Picky's cards"};${open}`); await bar(false);
      if (how !== "with Picky's cards") await js(`tourStart("page");${how === "on the last step" ? `(()=>{const i=TOUR.steps.findLastIndex(s=>s.p===TOUR.steps[0].p);tourTo(i)})()` : how === "with the snake running" ? `TOUR.mode="loud"` : ""}`);
      await wander(open, bad);
    } expect(bad).toEqual([]);
  }, 200000);
});
test("the whole-app tour, on the gig and on Money, where it used to jump to the top; and his pop-up steps", async () => {
  ph = await Phone.open(); const bad: string[] = []; for (const at of ["ghero", "#owes"]) { await js(`tourEnd(1);tab("home");tourStart("full");tourTo(TOUR.steps.findIndex(s=>String(tval(s.at)).includes("${at}")))`); expect([at, await js(`TOUR.i`)]).not.toEqual([at, -1]); await wander("tour step " + at, bad); } expect(bad).toEqual([]);
  await bar(false); await js(`tourEnd(1);openPeople("client",D.clients[0].id);tourStart("page","c-open");tourTo(1)`); await ph.wait(1000); const top = () => js(`Math.round(topLayer().querySelector(".sheet").scrollTop)`); const a = await top();
  await ph.down([195, 300]); for (let i = 1; i <= 8; i++) { await ph.move([195, 300 + i * 15]); await ph.wait(14); if (i === 4) await js(`dispatchEvent(new Event("resize"))`); } await ph.up(); await ph.wait(700); const b = await top(); expect(b).toBeLessThan(a - 60); await js(`dispatchEvent(new Event("resize"))`); await ph.wait(500); expect(await top()).toBe(b);
});
describe("new versions", () => {
  test("it starts over by itself on the page you were on when nothing's going on, and waits with a button when something is", async () => {
    ph = await Phone.open(); await js(`openPeople("client",D.clients[1].id);save()`); const id = await js(`nav.stack[0].id`); await js(`scrollTo(0,300);clientEdit(D.clients[1].id,"name")`); await js(`updReady(true)`); await ph.wait(200);
    expect(await js(`[document.querySelector("#upd").textContent,layers().length]`)).toEqual(["New version ready. Update", 1]); await js(`closeSheet()`); await Promise.all([ph.page.waitForNavigation(), js(`void setTimeout(()=>updReady(true),0)`)]); await ph.wait(300);
    expect(await js(`[nav.tab,nav.stack[0].id,Math.round(scrollY),!!document.querySelector("#upd"),D.clients.length>5]`)).toEqual(["people", id, 300, false, true]);
  });
  test("mid-tour or mid-scroll it never starts over", async () => { ph = await Phone.open(); await js(`window.mine=1;tourStart("full");updReady(true)`); await ph.wait(300); await js(`tourEnd(1);dispatchEvent(new Event("scroll"));updReady()`); await ph.wait(300); expect(await js(`[window.mine,!!document.querySelector("#upd")]`)).toEqual([1, true]); });
});
test("the pictures behind his words are about what he's saying", async () => {
  ph = await Phone.open(); const lit = async (w: string) => { await js(`dwShow(document.querySelector('#tour .dw[data-w="${w}"]'))`); const r = await js(`(()=>{const o=document.querySelector("#dwb");return [[...o.querySelectorAll("nav .on,.dw-tabs .on")].map(e=>e.textContent.trim()).join(),(o.querySelector(".dw-pg b,.mtab .t1,.opill")||{}).textContent||""].join("|")})()`); await js(`dwHide(1)`); return r; };
  const step = async (re: RegExp) => { const i = await js(`TOUR.steps.findIndex(s=>${re}.test(tval(s.say)))`); await js(`tourTo(${i})`); await ph.wait(260); };
  await js(`tab("home");tourStart("full")`); await ph.wait(200); expect(await lit("taskbar")).toBe("Home|"); await step(/Your turn/); expect(await lit("taskbar")).toBe("Gigs|"); await step(/Next up/); expect(await lit("taskbar")).toBe("Money|"); await step(/client has a/); expect(await lit("page")).toBe("|" + await js(`client(gig(nav.stack[0].id).clientId).name`));
  await step(/This is the client/); expect(await lit("taskbar")).toBe("People|"); expect(await lit("back button")).toMatch(/^\|↩ Gig #\d+$/); await step(/Everything that didn/); expect(await lit("taskbar")).toBe("More|"); await step(/opens a whole/); expect([await lit("card"), await lit("tab")]).toEqual(["|What I track", "What I track|"]);
  await js(`tab("gigs");tourStart("page","g-open")`); await ph.wait(260); expect(await lit("page")).toBe("|" + await js(`document.querySelector(".glist [data-next] .t1").lastChild.textContent`));
});
