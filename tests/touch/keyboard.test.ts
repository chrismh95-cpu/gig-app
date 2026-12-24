// The keyboard: while you type nothing floats, and the box you're in sits in the middle of the space above the keyboard.
// Goes through every text box on every page and pop-up, both ways an iPhone reports its keyboard (see Phone.keyboard).
import { afterAll, afterEach, beforeAll, describe, expect, test } from "vitest";
import { Phone, startAll, stopAll } from "./phone";
// KB_WORLD: the whole version this run goes through ("0" = the pages from before v0.58, "main" = the app as it ships, "a", "b", "c", "f"). Run it once for each.
// "main" = the app as it ships (no picks at all): the Frankenstein's pages with Your call's Home, so the same boxes as "f".
const KB = process.env.KB_WORLD || "0", W = KB === "main" ? "f" : KB; Phone.picks = KB === "main" ? null : { all: W };
const only = (w: string, l: [string, string][]) => W === w ? l : [];
const pile = W === "a" ? "ra_pileOdd(0);" : W === "f" ? "fk_pileOdd(0);" : "";   // "Tonight" tidies up on one screen first; the old details sheet is one tap in
let ph: Phone;
beforeAll(startAll); afterAll(stopAll);
afterEach(async () => { expect(ph.errors).toEqual([]); await ph.close(); });
const js = (code: string) => ph.run((c: string) => { (window as any).eval(c); }, code);

// Everything still pinned to the screen that you can see. Pop-ups, wizards and messages are the layers themselves, not bars.
const pinned = () => ph.run(() => [...document.querySelectorAll("body *")].filter(e => /fixed|sticky/.test(getComputedStyle(e).position) && e.getClientRects().length && !e.matches(".ov,.wiz,.toast,.askov")).map(e => e.id || e.className || e.tagName));
// Where the active box ended up: fully visible, and centered unless the page is already at its very top or its very end.
const where = () => ph.run(() => {
  const e = document.activeElement!, s = e.closest(".wz-body,.sheet"), b = e.getBoundingClientRect(), vv = visualViewport!, r = s ? s.getBoundingClientRect() : { top: vv.offsetTop, bottom: vv.offsetTop + vv.height };
  const mid = Math.abs(b.top + b.height / 2 - (r.top + r.bottom) / 2) < 14, atTop = (s ? s.scrollTop : scrollY) < 2 && b.top + b.height / 2 < (r.top + r.bottom) / 2;
  const c = s || document.scrollingElement!, atEnd = c.scrollTop + c.clientHeight >= c.scrollHeight - 2 && b.top + b.height / 2 > (r.top + r.bottom) / 2;
  return { seen: b.top >= r.top - 1 && b.bottom <= vv.offsetTop + vv.height + 1, ok: mid || atTop || atEnd, tall: b.height > r.bottom - r.top - 24 };
});
const BOXES = `[...document.querySelectorAll("#app,#wiz,#sheet .ov:last-child")].filter(r=>!r.inert).flatMap(r=>[...r.querySelectorAll("textarea,input")]).filter(e=>!/^(checkbox|radio|button|submit|file|range|color|date|time)$/.test(e.type)&&!e.disabled&&e.getClientRects().length&&getComputedStyle(e).visibility!=="hidden"&&!e.closest("details:not([open])"))`;   // a box you can't see can't be typed in

const G = `D.gigs.find(g=>g.act!=="solo"&&g.date<"2026-12-01").id`, C = `D.clients[0].id`, V = `D.venues[0].id`, M = `D.musicians[0].id`, B = `D.bands[0].id`;
const fresh = `D.gigs.filter(g=>g.date<"2026-12-01").slice(0,2).forEach(g=>{g.needsInfo=true;g.title="Same"})`;
// Today's screens that "One thing at a time" (rival C) replaces with its own question cards: not there to type in.
const NOT_C = /^(Import details|Stop asking|Startup)/;
const PLACES: [string, string][] = ([
  ["Profile", `tab("profile")`], ["Options", `tab("options")`], ["Campaign", `campForm()`], ["Default campaign", `campDefForm()`], ["Lead source", `leadSheet()`], ["Flyer", `tab("flyers");flyNew("dates")`],
  ...only("a", [...["day", "time", "place", "pay", "client", "who"].map(k => ["Say a gig, " + k, `gigForm();ra_addOpen("${k}")`] as [string, string]), ["Say a gig, all the details", `gigForm();ra_addAll()`], ["Nudge", `ra_nudge(${G})`], ["Say hi", `ra_hello(${C})`], ["Tidy up", `${fresh};batchFill()`]]),
  ...only("f", [
    ["Startup name, sideman", 'D.setup={at:"name"};D.settings.plays="hired";setupOpen()'],
    ["Got paid, no pay yet", 'const g=D.gigs.find(g=>g.date<"2026-12-01"&&g.status!=="cancelled");g.status="booked";g.pay=0;g.payments=[];rb_paid(g.id)'],...["day", "time", "place", "pay", "client", "who"].map(k => ["Say a gig, " + k, `gigForm();fk_addOpen("${k}")`] as [string, string]), ["Say a gig, all the details", `gigForm();fk_addAll()`], ["Tidy up", `${fresh};batchFill()`]]),
  ...only("b", [["New gig, the rest", `gigForm();document.querySelector("#sheet details.rb-more").open=true`]]),
  ["Search", `searchSheet()`], ["New gig", `gigForm()`], ["Filter", `tab("gigs");filterForm()`],
  ...["title", "pay", "notes"].map(p => ["Gig " + p, `gigEdit(${G},"${p}")`] as [string, string]),
  ["Tips", `tipsForm(${G})`], ["Payment", `payForm(${G})`], ["Pay split", `payoutForm(${G})`], ["Template", `tplForm()`],
  ["Gigs that need pay", `D.gigs.filter(g=>g.date<"2026-12-01").slice(0,3).forEach(g=>{g.pay=0;g.status="booked";delete g.skip});needSheet("pay")`],
  ["Import details", `${fresh};batchFill();${pile}`], ["Import details, rename", `${fresh};batchFill();${pile}document.querySelector("#b_ren").style.display="flex"`],
  ["Import details, some different and new names", `${fresh};batchFill();${pile}document.querySelectorAll("#b_diff,#b_newc,#b_newv,#b_roomf").forEach(e=>e.style.display="block");document.querySelectorAll("[id^=b_dx_]").forEach(e=>e.style.visibility="visible")`],
  ["Stop asking", `dismissForm(Object.keys(NEEDS).find(k=>!k.startsWith("need:")),true)`],
  ["New client", `clientForm()`], ["Several clients", `quickClients()`], ["Client name", `clientEdit(${C},"name")`], ["Client notes", `clientEdit(${C},"notes")`], ["Contact", `contactForm(${C})`],
  ["New venue", `venueForm()`], ["Venue notes", `venueEdit(${V},"notes")`], ["Room", `roomForm(${V})`],
  ["New musician", `musicianForm()`], ["Musician phone", `musEdit(${M},"phone")`], ["New band", `bandForm()`], ["Band wizard", `groupWizard()`], ["Lineup", `lineupForm(${B})`], ["Split rule", `ruleForm(${B});RF.kind="between";rfKind();rfAdd("oth");rfWho(0,"__name");rfAdd("sp");rfRest($("#rf_seg").children[1])`],
  ["Add an expense", `tab("money");expForm()`], ["Gear", `gearForm();document.querySelector("#gr_nb").style.display="block"`], ["Vehicle", `tab("money");go("car")`], ["Gig expenses", `D.settings.travel="drive";openMoney("gigexp",${G})`],
  ["Invoice settings", `tab("money");go("invset")`],
  ["Sign up", `accountSheet("signup")`], ["Reset", `resetSheet()`], ["Password", `passwordSheet()`],
  ["Ask for a gig", `saySheet()`], ["Songs", `songSheet()`], ["Rate", `rateSheet()`], ["Packing", `packSheet()`],
  ...(W === "0" ? ["you", "bands", "clients"] : W === "a" || W === "f" ? ["name"] : [""]).map(p => ["Startup " + p, p ? `D.setup={at:"${p}"};D.settings.plays="leader";setupOpen()` : `D.setup={};setupOpen()`] as [string, string]),
] as [string, string][]).filter(p => W !== "c" || !NOT_C.test(p[0]));
describe.each(["tab", "home"] as const)("every text box, keyboard reported the %s way", how => {
  test.each([0, 1, 2, 3])("part %i of 4", async part => {
    ph = await Phone.open(part % 2 ? "iPhone SE" : "iPhone 14"); let boxes = 0; const bad: string[] = [];
    for (const [name, open] of PLACES.filter((_, i) => i % 4 === part)) {
      await js(`closeSheet();wizClose();tab("home");${open}`).catch(e => { throw new Error(name + ": " + e.message); }); await ph.wait(380);
      const n = await ph.run((q: string) => (window as any).eval(q).length, BOXES); if (!n) bad.push(name + ": no boxes found");
      for (let i = 0; i < n; i++) {
        const id = await ph.run(([q, i]: any[]) => { const e = (window as any).eval(q)[i]; if (!e) return ""; e.focus(); return e.id || e.className || e.type; }, [BOXES, i]); if (!id) continue; boxes++;
        const early = await pinned(); await ph.keyboard(true, how); await ph.wait(620);
        const w = await where(), p = await pinned(), kb = await ph.run(() => document.documentElement.classList.contains("kb"));
        if (early.length || p.length || !kb || !(w.tall || w.seen && w.ok)) bad.push(`${name} › ${id}: ${JSON.stringify({ early, p, kb, ...w })}`);
        await ph.run(() => (document.activeElement as HTMLElement).blur()); await ph.keyboard(false, how); await ph.wait(90);
      }
      const left = await ph.run(() => document.documentElement.className); if (/typing|kb/.test(left)) bad.push(name + ": still thinks you're typing");
    }
    expect(bad).toEqual([]); expect(boxes).toBeGreaterThan(8); expect(await ph.sideways()).toEqual({ wider: 0, scrolledX: 0, canPan: 0 });
  }, 120000);
});
test.each(["tab", "home"] as const)("scrolled to the end with the keyboard up, the Save button sits right on the keyboard (%s)", async how => {
  ph = await Phone.open(); const gap = (sel: string) => ph.run((s: string) => Math.round(visualViewport!.offsetTop + visualViewport!.height - [...document.querySelectorAll(s)].pop()!.getBoundingClientRect().bottom), sel);
  for (const [open, box, end] of [["ra_gigForm0()", "#g_title", "#sheet .sbtn,#sheet .sbar"], [`clientForm()`, "#sheet input", "#sheet .sbtn,#sheet .sbar,#sheet .btn"]]) {
    await js(`closeSheet();${open}`); await ph.wait(400); await ph.page.focus(box); await ph.keyboard(true, how); await ph.wait(700);
    await ph.run(() => { const s = document.querySelector("#sheet .sheet")!; s.scrollTop = 1e5; }); await ph.wait(80);
    const g = await gap(end); expect({ open, g, ok: g >= 6 && g <= 30 }).toEqual({ open, g, ok: true }); await ph.run(() => (document.activeElement as HTMLElement).blur()); await ph.keyboard(false, how); await ph.wait(90);
  }
});
test.skipIf(W === "c")("the bars come back: after Done, after a pop-up closes with the keyboard up, and when only the keyboard is put away", async () => {
  ph = await Phone.open(); const cls = () => ph.run(() => /typing|kb/.test(document.documentElement.className)), up = async (s: string) => { await ph.page.focus(s); await ph.keyboard(true, "home"); await ph.wait(100); expect(await cls()).toBe(true); };
  await js(`${fresh};batchFill();${pile}document.querySelector("#b_newc").style.display="block"`); await ph.wait(400); expect(await pinned()).toContain("btns sbar");
  await up("#b_newname"); expect(await pinned()).toEqual([]);
  await ph.keyboard(false, "home"); await ph.wait(100); expect(await cls()).toBe(false); expect(await pinned()).toContain("btns sbar");   // Android's back button: the box is still active
  await ph.keyboard(true, "home"); await ph.wait(100); expect(await cls()).toBe(true);
  await js("closeSheet()"); await ph.keyboard(false, "home"); await ph.wait(150); expect(await cls()).toBe(false); expect(await pinned()).toContain("tabs");
  await js(`tab("profile")`); await ph.page.focus("#s_nextNo"); expect(await pinned()).toEqual([]); await js(`tab("home")`); await ph.wait(150); expect(await pinned()).toContain("tabs");   // the box was redrawn away
});
test("your finger wins: scrolling right after tapping a box isn't pulled back to the middle", async () => {
  ph = await Phone.open(); await js("ra_gigForm0()"); await ph.wait(400); await ph.page.focus("#g_title"); await ph.keyboard(true, "home"); await ph.wait(60);
  await ph.swipe(200, 300, 200, 120, 6, 10); await ph.wait(150); const y = await ph.run(() => document.querySelector(".sheet")!.scrollTop); await ph.wait(700);
  expect(y).toBeGreaterThan(60); expect(await ph.run(() => document.querySelector(".sheet")!.scrollTop)).toBeGreaterThanOrEqual(y);
});
test.skipIf(W === "c")("only the layer on top can be typed in: the keyboard's arrows can't wander behind a pop-up", async () => {
  ph = await Phone.open(); const on = () => ph.run(() => ["#app", "#tabs", ...[...document.querySelectorAll("#sheet .ov")].map((_, i) => `#sheet .ov:nth-child(${i + 1})`)].filter(s => !(document.querySelector(s) as any).inert));
  expect(await on()).toEqual(["#app", "#tabs"]); await js("gigForm()"); expect(await on()).toEqual(["#sheet .ov:nth-child(1)"]); await js("groupWizard()"); expect(await on()).toEqual(["#sheet .ov:nth-child(2)"]);
  await js(`ask("Sure?")`); await ph.wait(50); expect(await on()).toEqual([]); await js("ASK.end(false)"); expect(await on()).toEqual(["#sheet .ov:nth-child(2)"]); await js("closeTop()"); expect(await on()).toEqual(["#sheet .ov:nth-child(1)"]); await js("closeTop()"); expect(await on()).toEqual(["#app", "#tabs"]);
});
