// The gestures that must work every time on the phone. Real touch events at iPhone size against the built app.
import { afterAll, afterEach, beforeAll, beforeEach, describe, expect, test } from "vitest";
import { Phone, startAll, stopAll } from "./phone";

declare let IMP: any, BSKIP: any, BRUN: any; declare const impSheet: any, batchFill: any, BG: any;
declare const searchSheet: any, searchDraw: any, seeGigsX: any;
declare const makeLink: any, linked: any, saveGigPart: any, gigEdit: any, seeGigs: any;
declare const D: any, nav: any, ui: any, gig: any, gigSeq: any, openGig: any, tab: any, filterForm: any, pushSheet: any, shead: any, openPeople: any;
let ph: Phone;
beforeAll(startAll); afterAll(stopAll);
beforeEach(async () => { ph = await Phone.open(); });
afterEach(async () => { expect(ph.errors).toEqual([]); await ph.close(); });

const SETTLE = 600;
const fine = async () => expect(await ph.sideways()).toEqual({ wider: 0, scrolledX: 0, canPan: 0 });

describe("gig card: swipe to the next / previous gig", () => {
  // Opens a gig in the middle of the list (with a yellow banner: the case that once stranded a card) and
  // returns helpers. pos() = where the open gig sits in date order.
  async function openMiddle(banner = true) {
    await ph.run((b: boolean) => { const s = gigSeq(), g = s[Math.floor(s.length / 2)]; if (b) g.needsInfo = true; openGig(g.id); }, banner);
    await ph.wait(300);
    const b = await ph.box("#hsw");
    return { y: b.y + 60, pos: () => ph.run(() => gigSeq().findIndex((g: any) => g.id === nav.stack[nav.stack.length - 1].id)) };
  }
  const settled = () => ph.run(() => getComputedStyle(document.querySelector("#hsw")!).transform);
  const left = (y: number) => ph.swipe(320, y, 60, y), right = (y: number) => ph.swipe(60, y, 330, y);

  test("one swipe left goes to the next gig, right to the previous", async () => {
    const { y, pos } = await openMiddle(); const p0 = await pos();
    await left(y); await ph.wait(SETTLE); expect(await pos()).toBe(p0 + 1);
    await right(y); await ph.wait(SETTLE); expect(await pos()).toBe(p0);
    expect(await settled()).toBe("none"); await fine();
  });
  test("four fast swipes in a row all count", async () => {
    const { y, pos } = await openMiddle(); const p0 = await pos();
    for (let i = 0; i < 4; i++) { await left(y); await ph.wait(40); }
    await ph.wait(SETTLE); expect(await pos()).toBe(p0 + 4); expect(await settled()).toBe("none"); await fine();
  });
  test("fast direction changes: left, right, left ends one gig later", async () => {
    const { y, pos } = await openMiddle(); const p0 = await pos();
    await left(y); await right(y); await left(y);
    await ph.wait(SETTLE); expect(await pos()).toBe(p0 + 1); expect(await settled()).toBe("none"); await fine();
  });
  test("a touch while the new card is still sliding in counts", async () => {
    const { y, pos } = await openMiddle(); const p0 = await pos();
    await left(y); await ph.wait(60); await left(y);
    await ph.wait(SETTLE); expect(await pos()).toBe(p0 + 2); await fine();
  });
  test("dragging out and back stays on the same gig", async () => {
    const { y, pos } = await openMiddle(); const p0 = await pos();
    await ph.down([300, y]); for (const x of [260, 200, 150, 200, 260, 295]) { await ph.move([x, y]); await ph.wait(12); } await ph.up();
    await ph.wait(SETTLE); expect(await pos()).toBe(p0); expect(await settled()).toBe("none"); await fine();
  });
  test("the card follows the finger and nothing is redrawn under it", async () => {
    const { y, pos } = await openMiddle(); const p0 = await pos();
    await ph.run(() => { (window as any).__card = document.querySelector("#hsw"); });
    await ph.down([300, y]); await ph.move([280, y]); await ph.move([200, y]); await ph.wait(30);
    const mid = await ph.run(() => ({ same: document.querySelector("#hsw") === (window as any).__card, tx: new DOMMatrix(getComputedStyle(document.querySelector("#hsw")!).transform).m41 }));
    expect(mid.same).toBe(true); expect(mid.tx).toBeLessThan(-60); expect(mid.tx).toBeGreaterThan(-110);
    await fine(); // the neighbor cards are clipped even mid-drag
    await ph.move([60, y]); await ph.up(); await ph.wait(SETTLE); expect(await pos()).toBe(p0 + 1);
  });
  test("a second finger landing mid-swipe doesn't break it", async () => {
    const { y, pos } = await openMiddle(); const p0 = await pos();
    await ph.down([300, y, 0]); await ph.move([220, y, 0]);
    await ph.down([220, y, 0], [100, y + 200, 1]); await ph.move([120, y, 0], [100, y + 220, 1]); await ph.move([60, y, 0], [100, y + 240, 1]);
    await ph.up([100, y + 240, 1]); await ph.up();
    await ph.wait(SETTLE); expect(await pos()).toBe(p0 + 1); expect(await settled()).toBe("none"); await fine();
  });
  test("a cancelled touch springs back", async () => {
    const { y, pos } = await openMiddle(); const p0 = await pos();
    await ph.down([300, y]); await ph.move([200, y]); await ph.move([100, y]); await ph.cancel();
    await ph.wait(SETTLE); expect(await pos()).toBe(p0); expect(await settled()).toBe("none"); await fine();
  });
  test("scrolling up and down doesn't change the gig", async () => {
    const { y, pos } = await openMiddle(); const p0 = await pos();
    await ph.swipe(200, y + 150, 206, y + 10, 6, 10);
    await ph.wait(SETTLE); expect(await pos()).toBe(p0); await fine();
  });
  test("at the last gig it rubber-bands and stays", async () => {
    await ph.run(() => { const s = gigSeq(); openGig(s[s.length - 1].id); }); await ph.wait(300);
    const y = (await ph.box("#hsw")).y + 60, pos = () => ph.run(() => gigSeq().findIndex((g: any) => g.id === nav.stack[nav.stack.length - 1].id)), last = await pos();
    await left(y); await left(y); await ph.wait(SETTLE);
    expect(await pos()).toBe(last); expect(await settled()).toBe("none"); await fine();
    await right(y); await ph.wait(SETTLE); expect(await pos()).toBe(last - 1);
  });
  test("works the same on a gig without a banner, and on a small phone", async () => {
    await ph.close(); ph = await Phone.open("iPhone SE");
    const { y, pos } = await openMiddle(false); const p0 = await pos();
    for (let i = 0; i < 3; i++) { await ph.swipe(300, y, 50, y); await ph.wait(40); }
    await ph.wait(SETTLE); expect(await pos()).toBe(p0 + 3); await fine();
  });
});

describe("switch bars: swipe the list underneath", () => {
  test("Gigs: Past · All · Upcoming, and it stops at the ends", async () => {
    await ph.run(() => tab("gigs")); await ph.wait(300);
    const b = await ph.box("#tlbox"), seg = () => ph.run(() => ui.gigSeg);
    expect(await seg()).toBe("all");
    await ph.swipe(320, b.cy, 60, b.cy, 6, 8); await ph.wait(SETTLE); expect(await seg()).toBe("upcoming");
    await ph.swipe(320, b.cy, 60, b.cy, 6, 8); await ph.wait(SETTLE); expect(await seg()).toBe("upcoming");
    await ph.swipe(60, b.cy, 330, b.cy, 6, 8); await ph.wait(SETTLE); expect(await seg()).toBe("all");
    await ph.swipe(60, b.cy, 330, b.cy, 6, 8); await ph.wait(SETTLE); expect(await seg()).toBe("past");
    await fine();
  });
  test("Gigs: the reel still scrolls up and down without switching", async () => {
    await ph.run(() => tab("gigs")); await ph.wait(300);
    const b = await ph.box("#tlbox"), top0 = await ph.run(() => document.querySelector("#tlbox")!.scrollTop);
    await ph.swipe(200, b.cy + 100, 204, b.cy - 100, 8, 12); await ph.wait(SETTLE);
    expect(await ph.run(() => ui.gigSeg)).toBe("all");
    expect(await ph.run(() => document.querySelector("#tlbox")!.scrollTop)).not.toBe(top0);
  });
  test("People: Clients · Venues · Musicians · Bands", async () => {
    await ph.run(() => tab("people")); await ph.wait(300);
    const b = await ph.box("#pw"), y = b.y + 120, seg = () => ph.run(() => ui.people), seen = [await seg()];
    for (let i = 0; i < 3; i++) { await ph.swipe(320, y, 60, y, 6, 8); await ph.wait(SETTLE); seen.push(await seg()); }
    expect(seen).toEqual(["clients", "venues", "musicians", "bands"]);
    await ph.swipe(60, y, 330, y, 6, 8); await ph.wait(SETTLE); expect(await seg()).toBe("musicians"); await fine();
  });
  test("Money: swiping the page moves to the next option and the pill follows", async () => {
    await ph.run(() => tab("money")); await ph.wait(300);
    const on = () => ph.run(() => document.querySelector("#w-money button.on")!.textContent), b = await ph.box("#mw"), y = b.y + 150, first = await on();
    await ph.swipe(320, y, 60, y, 6, 8); await ph.wait(SETTLE);
    expect(await on()).not.toBe(first); await fine();
  });
});

describe("sheets", () => {
  const sheets = () => ph.run(() => document.querySelectorAll("#sheet .ov").length);
  async function bar() { const b = await ph.box("#sheet .ov:last-child .shtop"); return { x: b.cx, y: b.y + 12 }; }
  test("dragging the top bar down closes it", async () => {
    await ph.run(() => { tab("gigs"); filterForm(); }); await ph.wait(400); expect(await sheets()).toBe(1);
    const { x, y } = await bar();
    await ph.down([x, y]); for (const d of [30, 80, 140, 200]) { await ph.move([x, y + d]); await ph.wait(40); } await ph.wait(250); await ph.up();
    await ph.wait(SETTLE); expect(await sheets()).toBe(0);
  });
  test("a short, slow drag springs back and the sheet stays", async () => {
    await ph.run(() => { tab("gigs"); filterForm(); }); await ph.wait(400);
    const { x, y } = await bar();
    await ph.down([x, y]); for (const d of [10, 25, 40, 50]) { await ph.move([x, y + d]); await ph.wait(60); } await ph.wait(300); await ph.up();
    await ph.wait(SETTLE); expect(await sheets()).toBe(1);
    expect(await ph.run(() => getComputedStyle(document.querySelector("#sheet .sheet")!).transform)).toMatch(/none|matrix\(1, 0, 0, 1, 0, 0\)/);
  });
  test("a quick flick down closes it too", async () => {
    await ph.run(() => { tab("gigs"); filterForm(); }); await ph.wait(400);
    const { x, y } = await bar();
    // A flick is judged by speed. Stop the page's clock so the speed doesn't depend on how fast this computer is.
    await ph.page.clock.pauseAt(new Date("2026-12-22T12:01:00"));
    await ph.swipe(x, y, x, y + 70, 3, 0); await ph.page.clock.runFor(400);
    expect(await sheets()).toBe(0);
  });
  test("with two stacked, only the top one closes", async () => {
    await ph.run(() => { tab("gigs"); filterForm(); pushSheet(shead("On top") + "<p>Second sheet</p>"); }); await ph.wait(500); expect(await sheets()).toBe(2);
    const { x, y } = await bar();
    await ph.down([x, y]); for (const d of [30, 80, 140, 200]) { await ph.move([x, y + d]); await ph.wait(40); } await ph.wait(250); await ph.up();
    await ph.wait(SETTLE); expect(await sheets()).toBe(1);
  });
  test("the page behind a sheet doesn't scroll", async () => {
    await ph.run(() => { tab("more"); }); await ph.wait(200); await ph.run(() => { scrollTo(0, 200); filterForm(); }); await ph.wait(400);
    const y0 = await ph.run(() => scrollY), b = await ph.box("#sheet .ov");
    await ph.swipe(200, b.y + 40, 200, b.y + 5, 4, 10); await ph.swipe(200, b.y + 20, 200, b.y + 140, 6, 10);
    await ph.wait(300); expect(await ph.run(() => scrollY)).toBe(y0);
  });
});

describe("reel cards: tap to open up, tap again to go", () => {
  const tapAt = async (x: number, y: number) => { await ph.down([x, y]); await ph.wait(30); await ph.up(); await ph.wait(350); };
  const cards = () => ph.run(() => { const b = document.querySelector("#tlbox")!.getBoundingClientRect(); return [...document.querySelectorAll("#tlbox .tl-i")].map(e => { const r = e.querySelector(".row")!.getBoundingClientRect(); return { id: (e as HTMLElement).dataset.id, x: r.x + r.width / 2, y: r.y + r.height / 2, open: e.classList.contains("open"), h: e.getBoundingClientRect().height, vis: r.top + r.height / 2 > b.top + 12 && r.top + r.height / 2 < b.bottom - 12 }; }).filter(c => c.vis); });   // cards whose middle is in the reel window
  const page = () => ph.run(() => nav.stack.length ? nav.stack[nav.stack.length - 1].view + ":" + nav.stack[nav.stack.length - 1].id : "list");
  test("first tap opens the card in place, second tap goes to the gig", async () => {
    await ph.run(() => tab("gigs")); await ph.wait(300);
    const c = (await cards())[0];
    await tapAt(c.x, c.y);
    const after = (await cards()).find(x => x.id === c.id)!;
    expect(after.open).toBe(true); expect(after.h).toBeGreaterThan(c.h + 30); expect(await page()).toBe("list");
    expect(Math.abs(after.y - c.y)).toBeLessThan(2);          // the card you tapped doesn't jump
    await fine();
    await tapAt(after.x, after.y); expect(await page()).toBe("gig:" + c.id); await fine();
  });
  test("tapping the opened-up part goes to the gig too", async () => {
    await ph.run(() => tab("gigs")); await ph.wait(300);
    const c = (await cards())[0]; await tapAt(c.x, c.y);
    const b = await ph.run((id: string) => { const r = document.querySelector(`#tlbox .tl-i[data-id="${id}"] .tl-x`)!.getBoundingClientRect(); return { x: r.x + r.width / 2, y: r.y + r.height / 2 }; }, c.id);
    await tapAt(b.x, b.y); expect(await page()).toBe("gig:" + c.id);
  });
  test("opening another card closes the first", async () => {
    await ph.run(() => tab("gigs")); await ph.wait(300);
    const a = (await cards())[0]; await tapAt(a.x, a.y); await ph.wait(500);
    const b = (await cards()).find(x => x.id !== a.id)!; await tapAt(b.x, b.y);   // any other card in view
    const now = await ph.run(() => [...document.querySelectorAll("#tlbox .tl-i.open")].map(e => (e as HTMLElement).dataset.id));
    expect(now).toEqual([b.id]); expect(await page()).toBe("list"); await fine();
  });
  test("a card opened at the bottom of the reel is nudged up until all of it shows", async () => {
    await ph.run(() => tab("gigs")); await ph.wait(300);
    const cs = await cards(), c = cs[cs.length - 1]; await tapAt(c.x, c.y); await ph.wait(700);
    const r = await ph.run((id: string) => { const b = document.querySelector("#tlbox")!.getBoundingClientRect(), e = document.querySelector(`#tlbox .tl-i[data-id="${id}"]`)!.getBoundingClientRect(); return { top: e.top - b.top, gap: b.bottom - e.bottom }; }, c.id);
    expect(r.gap).toBeGreaterThanOrEqual(0); expect(r.top).toBeGreaterThanOrEqual(0); expect(await page()).toBe("list"); await fine();
  });
  test("scrolling the reel never opens a card", async () => {
    await ph.run(() => tab("gigs")); await ph.wait(300);
    const c = (await cards())[1]; await ph.swipe(c.x, c.y, c.x, c.y - 120, 8, 10); await ph.wait(400);
    expect(await ph.run(() => document.querySelectorAll("#tlbox .tl-i.open").length)).toBe(0); expect(await page()).toBe("list");
  });
  test("Home's Coming up reel works the same", async () => {
    const c = await ph.run(() => { const e = document.querySelector(".tlbox .tl-i") as HTMLElement; e.scrollIntoView({ block: "center" }); const r = e.querySelector(".row")!.getBoundingClientRect(); return { id: e.dataset.id, x: r.x + r.width / 2, y: r.y + r.height / 2 }; });
    await ph.wait(200); await tapAt(c.x, c.y);
    expect(await ph.run(() => document.querySelectorAll(".tlbox .tl-i.open").length)).toBe(1); expect(await page()).toBe("list"); await fine();
  });
});

describe("reels outside the Gigs tab, search, and the Gigs tab's usual view", () => {
  const tapAt = async (x: number, y: number) => { await ph.down([x, y]); await ph.wait(30); await ph.up(); await ph.wait(350); };
  test("a client's gigs are a reel: tap opens the card up, tap again goes to the gig in the Gigs tab with a ↩ pill", async () => {
    const cid = await ph.run(() => { const n: Record<string, number> = {}; D.gigs.forEach((g: any) => { if (g.clientId && g.date < "2026-12-22") n[g.clientId] = (n[g.clientId] || 0) + 1; }); const id = Object.keys(n).sort((a, b) => n[b] - n[a])[0]; openPeople("client", id); return id; });
    await ph.wait(300);
    const c = await ph.run(() => { const e = document.querySelector(".tlbox .tl-i") as HTMLElement; e.scrollIntoView({ block: "center" }); const r = e.querySelector(".row")!.getBoundingClientRect(); return { id: e.dataset.id, x: r.x + r.width / 2, y: r.y + r.height / 2 }; });
    await ph.wait(200); await tapAt(c.x, c.y);
    expect(await ph.run(() => document.querySelectorAll(".tlbox .tl-i.open").length)).toBe(1); expect(await ph.run(() => nav.tab)).toBe("people"); await fine();
    const c2 = await ph.run((id: string) => { const r = document.querySelector(`.tlbox .tl-i[data-id="${id}"] .row`)!.getBoundingClientRect(); return { x: r.x + r.width / 2, y: r.y + r.height / 2 }; }, c.id);
    await tapAt(c2.x, c2.y);
    expect(await ph.run(() => nav.tab + ":" + nav.stack[nav.stack.length - 1].id)).toBe("gigs:" + c.id);
    expect(await ph.run(() => ui.gf.client)).toBe(cid); expect(await ph.run(() => !!document.querySelector(".opill"))).toBe(true); await fine();
  });
  test("search finds things with typos and odd capitals, and a result opens", async () => {
    await ph.run(() => { tab("gigs"); searchSheet(); }); await ph.wait(400);
    const find = (q: string) => ph.run((q: string) => { (document.querySelector("#sq") as HTMLInputElement).value = q; searchDraw(); return document.querySelectorAll("#sr .row").length; }, q);
    const name = await ph.run(() => D.clients[0].name as string);
    expect(await find(name.toUpperCase())).toBeGreaterThan(0);
    expect(await find(name.slice(0, 3).toLowerCase())).toBeGreaterThan(0);
    const word = name.split(" ").find(w => w.length >= 5) || name; const typo = word.slice(0, 2) + "x" + word.slice(3);
    expect(await find(typo)).toBeGreaterThan(0);
    expect(await find("zzqqxxyy")).toBe(0); await fine();
    await find(name); const b = await ph.box("#sr .row"); await tapAt(b.cx, b.cy);
    expect(await ph.run(() => document.querySelector("#sheet")!.children.length)).toBe(0);
    expect(await ph.run(() => nav.stack.length)).toBe(1); await fine();
  });
  test("opening the Gigs tab always goes back to every gig, by date, no filters, Up next in view", async () => {
    await ph.run(() => { tab("gigs"); ui.gf.client = D.clients[0].id; ui.gigSort = "pay"; ui.gigSeg = "past"; tab("home"); }); await ph.wait(200);
    const t = await ph.box('#tabs button[data-t="gigs"]'); await ph.down([t.cx, t.cy]); await ph.up(); await ph.wait(400);
    expect(await ph.run(() => [ui.gf.client, ui.gigSort, ui.gigSeg, ui.gigRev])).toEqual(["", "date", "all", false]);
    expect(await ph.run(() => { const b = document.querySelector("#tlbox")!.getBoundingClientRect(), n = document.querySelector("#tlbox [data-next]")!.getBoundingClientRect(); return n.top >= b.top && n.bottom <= b.bottom; })).toBe(true);
  });
});

describe("linked gigs", () => {
  // A gig that's linked with others, opened on its page.
  const openLinked = () => ph.run(() => {
    const by: Record<string, any[]> = {}; gigSeq().forEach((g: any) => (by[g.title] = by[g.title] || []).push(g));
    const gs = Object.values(by).sort((x, y) => y.length - x.length)[0]; makeLink(gs, gs[0].title);
    const g = gs[Math.floor(gs.length / 2)]; openGig(g.id); return g.id as string;
  });
  const toastText = () => ph.run(() => (document.querySelector(".toast") || {}).textContent || "");
  test("leaving the 'This gig is linked' sheet by dragging it down says it was saved to this gig only", async () => {
    const id = await openLinked(); await ph.wait(300);
    await ph.run((gid: string) => { gigEdit(gid, "pay"); (document.querySelector("#g_pay") as HTMLInputElement).value = "999"; saveGigPart(gid); }, id); await ph.wait(400);
    expect(await ph.run(() => document.querySelector("#sheet h2")!.textContent)).toBe("This gig is linked");
    const b = await ph.box("#sheet .shtop"); await ph.swipe(b.x + b.w / 2, b.y + 20, b.x + b.w / 2, b.y + 260, 8, 12); await ph.wait(400);
    expect(await ph.run(() => document.querySelector("#sheet")!.children.length)).toBe(0);
    expect(await toastText()).toBe("Saved: only this gig");
    expect(await ph.run((gid: string) => gig(gid).pay, id)).toBe(999);
  });
  test("the Linked row opens Gigs filtered, with a ↩ pill back to the gig you were on", async () => {
    const id = await openLinked(); await ph.wait(300);
    await ph.run((gid: string) => seeGigs("link", gig(gid).linkId), id); await ph.wait(400);
    const pill = await ph.box(".opill"); expect(await ph.run(() => document.querySelector(".opill")!.textContent)).toMatch(/^↩ Gig #/);
    // The reel opens on the gig you came from.
    expect(await ph.run((gid: string) => { const b = document.querySelector("#tlbox")!.getBoundingClientRect(), r = document.querySelector(`#tlbox [data-id="${gid}"]`)!.getBoundingClientRect(); return r.top >= b.top && r.bottom <= b.bottom; }, id)).toBe(true);
    await ph.down([pill.x + pill.w / 2, pill.y + pill.h / 2]); await ph.up(); await ph.wait(400);
    expect(await ph.run(() => nav.stack[nav.stack.length - 1].id)).toBe(id); await fine();
  });
});

describe("importer: sorting and the details sheet", () => {
  // A pretend AI-sorted calendar: two sure gigs, and two kinds the AI couldn't call (one of them twice).
  const sorted = () => ph.run(() => {
    const ev = (key: string, title: string, date: string, ai: any) => ({ key, uid: key, title, date, start: "19:00", end: "22:00", location: "", desc: "", ai });
    const evs = [ev("a", "Corner Tap", "2026-11-06", { gig: "yes", sure: true }), ev("b", "Corner Tap", "2026-11-13", { gig: "yes", sure: true }),
      ev("c", "Jam Night", "2026-11-10", { gig: "maybe", sure: false }), ev("d", "Jam Night", "2026-11-17", { gig: "maybe", sure: false }), ev("e", "Dana", "2026-11-20", { gig: "maybe", sure: false })];
    IMP = { evs, q: "", range: "year", filter: "all", ai: true, sel: new Set(["a", "b"]), qs: [{ evs: [evs[2], evs[3]], ask: "maybe" }, { evs: [evs[4]], ask: "maybe" }] };
    impSheet();
  });
  const chips = () => ph.run(() => [...document.querySelectorAll("#imp_filters .chip")].map(c => c.textContent));
  const tapOn = async (sel: string) => { const b = await ph.box(sel); await ph.down([b.cx, b.cy]); await ph.wait(30); await ph.up(); await ph.wait(250); };
  test("AI not sure sits right after All, empties as you answer, then goes away; step 2 has a second button up top", async () => {
    await sorted(); await ph.wait(400);
    expect(await chips()).toEqual(["All", "● AI not sure · 3", "Gigs · 2", "Not gigs · 3", "Later · 0"]);
    await tapOn("#imp_next .btn2");                                   // ✕ Not a gig (Jam Night, twice)
    expect(await chips()).toEqual(["All", "● AI not sure · 1", "Gigs · 2", "Not gigs · 3", "Later · 0"]);
    await tapOn("#imp_filters .chip.ask"); expect(await ph.run(() => document.querySelectorAll("#imp_list .check").length)).toBe(1);
    await tapOn("#imp_next .btn");                                    // ✓ Gig (Dana): nothing left to ask
    expect(await chips()).toEqual(["All", "Gigs · 3", "Not gigs · 2", "Later · 0"]);
    expect(await ph.run(() => IMP.filter)).toBe("all");
    expect(await ph.run(() => [document.querySelector("#imp_go2")!.textContent, document.querySelector("#imp_go")!.textContent])).toEqual(["Step 2: the details ›", "Step 2: import 3 gigs, then the details ›"]);
    await tapOn("#imp_go2"); await ph.wait(300);
    expect(await ph.run(() => document.querySelector("#sheet h2")!.textContent)).toBe("The details"); await fine();
  });
  // The details sheet for one imported gig.
  const details = () => ph.run(() => { const g = gigSeq()[3]; g.needsInfo = true; g.title = "Ritz Lobby"; BSKIP = new Set(); BRUN = null; batchFill(); });
  const pick = (id: string, v: string) => ph.run(([i, x]: string[]) => { const s = document.getElementById(i) as HTMLSelectElement; s.value = x; s.dispatchEvent(new Event("change", { bubbles: true })); }, [id, v]);
  const focus = () => ph.run(() => { const a = document.activeElement as HTMLInputElement; return [a.id, a.selectionStart, a.value.length]; });
  test("+ New client and + New venue go straight to typing, cursor at the end of the suggested name", async () => {
    await details(); await ph.wait(400);
    await pick("b_client", "__new"); expect(await focus()).toEqual(["b_newname", 10, 10]);
    await pick("b_venue", "__new"); expect(await focus()).toEqual(["b_newvname", 10, 10]);
    await ph.wait(500); const b = await ph.box("#b_newvname"); expect(b.y).toBeGreaterThan(60); expect(b.y + b.h).toBeLessThan(await ph.run(() => innerHeight));
  });
  test("the pencil renames the gig, and the suggested new client name follows", async () => {
    await details(); await ph.wait(400); await pick("b_client", "__new");
    await tapOn("#b_pen"); expect((await focus())[0]).toBe("b_title");
    await ph.run(() => { const i = document.querySelector("#b_title") as HTMLInputElement; i.value = "ritz-carlton lobby bar"; i.blur(); }); await ph.wait(100);
    expect(await ph.run(() => [document.querySelector("#b_titlet")!.textContent, BG[0].title, (document.querySelector("#b_newname") as HTMLInputElement).value])).toEqual(["Ritz-Carlton Lobby Bar", "Ritz-Carlton Lobby Bar", "Ritz-Carlton Lobby Bar"]);
  });
  test("+ New band puts the cursor in the name; leaving it any way puts Who played back, so it can be picked again", async () => {
    await details(); await ph.wait(400);
    const sheets = () => ph.run(() => document.querySelectorAll("#sheet .ov").length), who = () => ph.run(() => (document.querySelector("#b_act") as HTMLSelectElement).value);
    const was = await who();
    await pick("b_act", "__new"); await ph.wait(400); expect(await sheets()).toBe(2); expect((await focus())[0]).toBe("gw_name");
    const b = await ph.box("#sheet .ov:last-child .shtop"); await ph.swipe(b.cx, b.y + 12, b.cx, b.y + 280, 8, 12); await ph.wait(SETTLE);   // drag it down
    expect(await sheets()).toBe(1); expect(await who()).toBe(was);
    await pick("b_act", "__new"); await ph.wait(400); expect(await sheets()).toBe(2);                                                           // opens again
    await tapOn("#sheet .ov:last-child .shtop .back"); await ph.wait(300); expect(await sheets()).toBe(1); expect(await who()).toBe(was); await fine();
  });
});
describe("tab bar and page width", () => {
  test("a tab switches the moment it's touched", async () => {
    const b = await ph.box('#tabs button[data-t="money"]');
    await ph.down([b.cx, b.cy]); await ph.wait(50);
    expect(await ph.run(() => nav.tab)).toBe("money");
    await ph.up();
  });
  test("no screen is ever wider than the phone", async () => {
    for (const device of ["iPhone SE", "iPhone 14", "iPhone 14 Pro Max"]) {
      await ph.close(); ph = await Phone.open(device);
      for (const t of ["home", "gigs", "people", "money", "more"]) { await ph.run((t: string) => tab(t), t); await ph.wait(150); expect({ device, t, ...(await ph.sideways()) }).toEqual({ device, t, wider: 0, scrolledX: 0, canPan: 0 }); }
      await ph.run(() => { const s = gigSeq(); s[3].needsInfo = true; openGig(s[3].id); }); await ph.wait(200); expect({ device, t: "gig", ...(await ph.sideways()) }).toEqual({ device, t: "gig", wider: 0, scrolledX: 0, canPan: 0 });
      for (const [k, list] of [["client", "clients"], ["venue", "venues"], ["band", "bands"]]) { await ph.run(([k, list]: string[]) => openPeople(k, D[list][0].id), [k, list]); await ph.wait(150); expect({ device, t: k, ...(await ph.sideways()) }).toEqual({ device, t: k, wider: 0, scrolledX: 0, canPan: 0 }); }
    }
  });
});
