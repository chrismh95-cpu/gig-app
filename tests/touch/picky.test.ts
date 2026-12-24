// Picky around the app as it ships: his cards on the tabs, the pick at the top of a page, the words with a picture behind them.
// Every step of every walkthrough and of both tours is in walks.test.ts; scroll.test.ts checks he never moves the page; main.test.ts
// has his switch and the startup's offer.
import { afterAll, afterEach, beforeAll, expect, test } from "vitest";
import { Phone, startAll, stopAll } from "./phone";
Phone.picks = null;   // he only talks in the app exactly as it ships: his words are written for those pages
let ph: Phone;
beforeAll(startAll); afterAll(stopAll);
afterEach(async () => { expect(ph.errors).toEqual([]); await ph.close(); });
const js = (s: string) => ph.page.evaluate(s) as Promise<any>;
const tapOn = async (sel: string) => { await ph.done(sel); await js(`document.querySelector(${JSON.stringify(sel)}).scrollIntoView({block:"center"})`); await ph.wait(40); const b = await ph.box(sel); await ph.down([b.cx, b.cy]); await ph.wait(30); await ph.up(); await ph.wait(330); };
const fine = async () => expect(await ph.sideways()).toEqual({ wider: 0, scrolledX: 0, canPan: 0 });
const tip = () => js(`(document.querySelector("#app .gtip .tip")||{dataset:{}}).dataset.tip||""`), pk = () => js(`document.querySelectorAll("#app .pkbtn").length`);
const cards = `D.settings.pickyBtn=false;`;

test("one card at a time, Not now for later, Dismiss for good, then just the pick; the switch turns him off", async () => {
  ph = await Phone.open();
  await js(`${cards}D.settings.plays="hired";tab("gigs")`); expect(await tip()).toBe("g-open"); expect(await pk()).toBe(0); await fine();
  await tapOn("#app .gtip .tr-b .lnk"); expect(await tip()).toBe("g-cal"); await tapOn("#app .gtip .lnk:last-child"); expect(await tip()).toBe("g-filter"); await tapOn("#app .gtip .lnk:last-child"); expect(await tip()).toBe(""); expect(await pk()).toBe(1);   // the batch card is only for people who run things
  await js(`D.settings.plays="manager";tab("gigs")`); expect(await tip()).toBe("g-select"); await tapOn("#app .gtip .lnk:last-child"); expect(await pk()).toBe(1); await fine();
  await tapOn("#app .pkbtn"); expect(await js(`document.querySelector("#sheet").textContent`)).toMatch(/Show me around this page.*Open a gig and change it.*Tour the whole app/); await js(`closeSheet()`);
  for (const t of ["home", "people", "money", "more", "admin", "marketing", "profile", "settings"]) { await js(`tab("${t}")`); expect([t, await tip() !== ""]).toEqual([t, true]); await fine(); }
  for (const t of ["track", "options", "coach"]) { await js(`tab("${t}")`); expect([t, await tip(), await pk()]).toEqual([t, "", 1]); }   // nothing to nag about there: just the pick
  await js(`D.settings.pickyOff=true;tab("money")`); expect([await tip(), await pk()]).toEqual(["", 0]);
  await js(`D.settings.pickyOff=false;save()`); await ph.page.reload(); await ph.wait(400); await js(`tab("gigs")`); expect(await tip()).toBe("g-open");   // put off, so it's back
});

test("Show me on a card starts that card's own walkthrough, on every tab that has cards", async () => {
  ph = await Phone.open(); await js(`${cards}D.settings.plays="manager"`); const seen: Record<string, string[]> = {};
  for (const t of ["home", "gigs", "people", "money", "more", "admin", "marketing", "profile", "settings", "flyers"]) {
    await js(`tab("${t}")`); seen[t] = [];
    for (let i = 0; i < 8; i++) {
      const k = await tip(); if (!k) break; seen[t].push(k); await tapOn("#app .gtip .tipgo");
      expect([k, await js(`!!TOUR&&TOUR.steps.at(-1).end`), await js(`document.querySelectorAll("#app .gtip").length`)]).toEqual([k, k, 0]); expect(await js(`!!document.querySelector("#tour")&&!document.querySelector("#tour").hidden`)).toBe(true);
      await js(`tourEnd(1);closeSheet();tab("${t}");tipDone("${k}")`); await ph.wait(120);
    }
  }
  expect(seen).toEqual({ home: ["h-next", "h-find", "h-just", "h-needs"], gigs: ["g-open", "g-cal", "g-filter", "g-select"], people: ["c-open", "c-quiet", "c-sort"], money: ["m-owes", "m-side", "m-year"], more: ["mo-track"], admin: ["a-tiles"], marketing: ["k-camps", "k-leads"], profile: ["p-you"], settings: ["s-cal"], flyers: ["f-pick"] });
}, 120000);

test("doing what a card says puts it away for good, and the next card waits until you're back on the page: a swipe each way for Next gig, opening Search, writing down a payment", async () => {
  ph = await Phone.open(); await js(`${cards}D.settings.plays="leader";localStorage.setItem(TIPS_KEY,'{"h-needs":1}');tab("home")`); await ph.wait(150); expect(await tip()).toBe("h-next"); expect(await js(`document.querySelector(".gtip .tr-n").textContent`)).toBe("2 more");
  await js(`homeStep(1)`); await ph.wait(400); expect(await tip()).toBe("h-next"); await js(`homeStep(-1)`); await ph.wait(400); expect([await tip(), await pk()]).toEqual(["", 1]);
  await js(`render()`); expect([await tip(), await pk()]).toEqual(["", 1]);   // a redraw for any other reason doesn't bring the next one in either
  await js(`tab("home")`); expect(await tip()).toBe("h-find"); await js(`searchSheet()`); expect([await tip(), await pk()]).toEqual(["", 1]); await js(`closeSheet();tab("home")`); expect(await tip()).toBe("h-just");
  await js(`rb_paidBy(document.querySelector("#app .rb-just [onclick*=rb_paid]").getAttribute("onclick").match(/'([^']+)'/)[1],"Cash")`); await ph.wait(200); expect([await tip(), await pk()]).toEqual(["", 1]); await js(`tab("money")`); expect(await tip()).toBe("m-side");   // who owes you is done too
  // Not now and Dismiss are taps on the card itself: the next one comes straight away.
  await tapOn("#app .gtip .tr-b .lnk"); expect(await tip()).toBe("m-year");
});

test("press and hold a word: the real taskbar, small, right above it; gone after you let go", async () => {
  ph = await Phone.open("iPhone SE"); await js(`tab("home");tourStart("full")`); await ph.wait(200); const b = await ph.box("#tour .dw"); await ph.down([b.cx, b.cy]); await ph.wait(1700);
  const r = await js(`(()=>{const o=document.querySelector("#dwb"),q=o.getBoundingClientRect();return{n:o.querySelectorAll("nav button").length,bottom:q.bottom,l:q.left,r:innerWidth-q.right,tabs:document.querySelectorAll("#tabs").length}})()`);
  expect(r.n).toBe(5); expect(r.tabs).toBe(1); expect(r.bottom).toBeLessThanOrEqual(b.y + 1); expect(Math.min(r.l, r.r)).toBeGreaterThanOrEqual(11); await ph.up(); await ph.wait(100); expect(await js(`!!document.querySelector("#dwb")`)).toBe(false); expect(await js(`nav.tab`)).toBe("home");
  // The picture has the taskbar this phone has: Drummer Mode with nothing about money has four buttons.
  await js(`tourEnd(1);rb_preset("simple");rb_put("pay",false);rb_tabs();tab("home");tourStart("full")`); await ph.wait(200); await js(`dwShow(document.querySelector('#tour .dw[data-w="taskbar"]'))`); expect(await js(`[document.querySelectorAll("#dwb nav button").length,document.querySelectorAll("#tabs button").length]`)).toEqual([4, 4]); await js(`dwHide(1)`);
});
