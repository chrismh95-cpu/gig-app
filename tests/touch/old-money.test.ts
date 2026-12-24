// Who owes you on the Money page from before v0.58 (still in the build, not reachable in the real app): Mark paid on the row, written
// down on the spot, and the swipe that grows the button. The same swipe code runs the rows that ship (tests/touch/main.test.ts), so
// this keeps the older half of it honest until those pages are deleted.
import { afterAll, afterEach, beforeAll, describe, expect, test } from "vitest";
import { Phone, startAll, stopAll } from "./phone";
let ph: Phone;
beforeAll(startAll); afterAll(stopAll);
afterEach(async () => { expect(ph.errors).toEqual([]); await ph.close(); });
const js = (s: string) => ph.page.evaluate(s) as Promise<any>;
const tapAt = async (x: number, y: number, ms = 260) => { await ph.down([x, y]); await ph.wait(25); await ph.up(); await ph.wait(ms); };
const tapOn = async (sel: string, ms?: number) => { const b = await ph.box(sel); await tapAt(b.cx, b.cy, ms); };
const at = () => js(`[nav.tab,(nav.stack.at(-1)||{}).view||""].join(" ").trim()`), sheets = () => js(`layers().length`);
describe("Who owes you", () => {
  const n = () => js(`VG().filter(g=>owed(g)>0).length`), first = () => js(`document.querySelector("#owl .ow").dataset.id`);
  const open = async () => { ph = await Phone.open(); await js(`D.gigs.filter(g=>g.date<today()&&g.status==="paid").slice(0,3).forEach(g=>{g.payments=[];g.status="invoiced";g.invoice={number:1,sentAt:g.date,terms:14}});save();tab("money")`); await js(`document.querySelector("#owes").scrollIntoView({block:"start"});scrollBy(0,-120)`); await ph.wait(200); };
  const row = (id: string) => ph.box(`#owl [data-id="${id}"]`);
  test("Mark paid on the row: it turns green where it is, Undo puts it back, and it's gone after you leave", async () => {
    await open(); const was = await n(), id = await first(), st = await js(`gig("${id}").status`), y = (await row(id)).y; expect(was).toBeGreaterThan(3); await tapOn(`#owl [data-id="${id}"] .ow-b`); expect(await n()).toBe(was - 1); expect(Math.abs((await row(id)).y - y)).toBeLessThan(2); expect(await js(`document.querySelector('#owl [data-id="${id}"]').className`)).toBe("ow paid"); expect(await js(`gig("${id}").status`)).toBe("paid");
    await tapOn(`#owl [data-id="${id}"] .lnk`); expect(await n()).toBe(was); expect(await js(`gig("${id}").status`)).toBe(st); await tapOn(`#owl [data-id="${id}"] .ow-b`); await js(`tab("home");tab("money")`); expect(await js(`!!document.querySelector('#owl [data-id="${id}"]')`)).toBe(false);
  });
  test("swiping rows left, one after another: the button grows with your finger, far enough marks it paid, a short one springs back, and the view never switches", async () => {
    await open(); const was = await n(), ids: string[] = await js(`[...document.querySelectorAll("#owl .ow")].slice(0,3).map(e=>e.dataset.id)`); let b = await row(ids[0]);
    await ph.down([330, b.cy]); for (const x of [320, 300, 280]) { await ph.move([x, b.cy]); await ph.wait(16); } const w = (await ph.box(`#owl [data-id="${ids[0]}"] .ow-b`)).w; expect(Math.round(w)).toBe(134); expect(await js(`document.querySelector('#owl .go .ow-b').textContent.trim()`)).toBe("Mark paid"); await ph.up(); await ph.wait(350); expect(await n()).toBe(was); expect(Math.round((await ph.box(`#owl [data-id="${ids[0]}"] .ow-b`)).w)).toBe(84);
    await ph.down([330, b.cy]); for (const x of [300, 250, 200]) { await ph.move([x, b.cy]); await ph.wait(16); } expect(await js(`document.querySelector('#owl .sure .ow-b').textContent.trim()`)).toBe("Let go: paid"); await ph.cancel(); await ph.wait(300); expect(await n()).toBe(was);
    for (const id of ids) { b = await row(id); await ph.swipe(330, b.cy, 120, b.cy, 6, 6); await ph.wait(60); } await ph.wait(450); expect(await n()).toBe(was - 3); expect(await js(`ui.moneyAct`)).toBe("all"); expect(await at()).toBe("money"); expect(await js(`document.querySelectorAll("#owl .ow.paid").length`)).toBe(3);
    const y0 = await js(`scrollY`); b = await row(ids[0]); await ph.swipe(200, b.cy, 204, b.cy + 120, 6, 10); await ph.wait(300); expect(await js(`scrollY`)).not.toBe(y0); expect(await ph.sideways()).toEqual({ wider: 0, scrolledX: 0, canPan: 0 });
  });
  test("its heading goes to the unpaid gigs, already ticked; the odd note about cash is gone; the late pop-up can mark it paid", async () => {
    await open(); expect(await js(`document.querySelector("#app").textContent`)).not.toMatch(/cash that night|dismiss it/); await tapOn("#owes .seeall"); expect(await at()).toBe("gigs"); expect(await js(`[ui.gf.owed,SEL.for,SEL.ids.size===VG().filter(g=>owed(g)>0).length]`)).toEqual([true, "gigs", true]);
    await js(`tab("money");needOpen(Object.keys(NEEDS).find(k=>k.startsWith("late:")||k.startsWith("inv:")))`); await ph.wait(350); const was = await n(); expect(await js(`document.querySelector("#sheet .btn").textContent`)).toMatch(/^Mark paid/); await tapOn("#sheet .btn"); expect(await n()).toBe(was - 1); expect(await sheets()).toBe(0);
  });
});
