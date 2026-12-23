// The gestures that must work every time on the phone. Real touch events at iPhone size against the built app.
import { afterAll, afterEach, beforeAll, beforeEach, describe, expect, test } from "vitest";
import { Phone, startAll, stopAll } from "./phone";

declare const lookNow: any, gigsWhen: any, seeUnpaid: any, gigForm: any, bDates: any, owed: any, ask: any, delGig: any, needsYou: any, marketingNeeds: any; declare let IMP: any, BSKIP: any, BRUN: any, CALQ: any; declare const impAnswer: any, impDo: any, calSort: any, closeSheet: any, render: any, needRows: any, VG: any, needStop: any; declare const impSheet: any, batchFill: any, BG: any;
declare const impList: any; declare const searchSheet: any, searchDraw: any, seeGigsX: any;
declare const makeLink: any, linked: any, saveGigPart: any, gigEdit: any, seeGigs: any;
declare const D: any, nav: any, ui: any, gig: any, gigSeq: any, openGig: any, tab: any, filterForm: any, pushSheet: any, shead: any, openPeople: any;
let ph: Phone;
beforeAll(startAll); afterAll(stopAll);
beforeEach(async () => { ph = await Phone.open(); });
afterEach(async () => { expect(ph.errors).toEqual([]); await ph.close(); });

const SETTLE = 600;
const fine = async () => expect(await ph.sideways()).toEqual({ wider: 0, scrolledX: 0, canPan: 0 });

// Nothing inside a page scrolls on its own any more (v0.37): the page is the only thing a finger scrolls.
const windows = () => ph.run(() => [...document.querySelectorAll("#app *")].filter(e => /auto|scroll/.test(getComputedStyle(e).overflowY) && e.scrollHeight > e.clientHeight + 1).length);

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
  test("a swipe that starts on the status row still moves the card and never changes the status", async () => {
    const { pos } = await openMiddle(false); const p0 = await pos(), b = await ph.box("#hsw > .metal-card .stbar");
    const before = await ph.run(() => JSON.stringify(D.gigs.map((g: any) => g.status)));
    await ph.swipe(b.x + b.w - 30, b.cy, b.x + 20, b.cy); await ph.wait(SETTLE); expect(await pos()).toBe(p0 + 1);
    expect(await ph.run(() => JSON.stringify(D.gigs.map((g: any) => g.status)))).toBe(before); await fine();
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

describe("reel cards: one tap goes to the gig", () => {
  const tapAt = async (x: number, y: number) => { await ph.down([x, y]); await ph.wait(30); await ph.up(); await ph.wait(350); };
  const page = () => ph.run(() => { const t = nav.stack[nav.stack.length - 1]; return t ? t.view + ":" + t.id : "list"; });
  // Cards fully inside the Gigs reel, with the middle of each.
  const cards = () => ph.run(() => { const b = { top: 120, bottom: innerHeight - 110 }; return [...document.querySelectorAll("#glist .tl-i")].map(e => { const r = e.querySelector(".row")!.getBoundingClientRect(); return { id: (e as HTMLElement).dataset.id!, x: r.x + r.width / 2, y: r.y + r.height / 2, vis: r.top + r.height / 2 > b.top + 12 && r.top + r.height / 2 < b.bottom - 12 }; }).filter(c => c.vis); });   // cards whose middle is in the reel window
  beforeEach(async () => { await ph.run(() => tab("gigs")); await ph.wait(300); });
  test("a tap on a card opens the gig; nothing opens up in place", async () => {
    const c = (await cards())[0]; await tapAt(c.x, c.y);
    expect(await page()).toBe("gig:" + c.id); await fine();
  });
  test("scrolling the list never opens a gig, and the page is the only thing that scrolls", async () => {
    await ph.run(() => { gigsWhen("past"); }); await ph.wait(300);
    const c = (await cards())[1]; await ph.swipe(c.x, c.y, c.x, c.y - 220, 8, 10); await ph.wait(400);
    expect(await page()).toBe("list"); expect(await ph.run(() => scrollY)).toBeGreaterThan(100);
    expect(await ph.run(() => !!document.querySelector("#app .tlbox"))).toBe(false); await fine();
  });
  test("Home's Coming up is a handful of fixed cards: a tap goes to the gig, Go to Gigs goes to the Gigs tab, nothing scrolls inside", async () => {
    await ph.run(() => tab("home")); await ph.wait(200);
    expect(await windows()).toBe(0); expect(await ph.run(() => document.querySelectorAll(".gcards .tl-i").length)).toBeLessThanOrEqual(5);
    const m = await ph.run(() => { const e = document.querySelector(".gomore") as HTMLElement; e.scrollIntoView({ block: "center" }); const r = e.getBoundingClientRect(); return { x: r.x + r.width / 2, y: r.y + r.height / 2 }; });
    await ph.wait(200); await tapAt(m.x, m.y); expect(await ph.run(() => nav.tab)).toBe("gigs");
    await ph.run(() => tab("home")); await ph.wait(200);
    const c = await ph.run(() => { const e = document.querySelector(".gcards .tl-i") as HTMLElement; e.scrollIntoView({ block: "center" }); const r = e.querySelector(".row")!.getBoundingClientRect(); return { id: e.dataset.id, x: r.x + r.width / 2, y: r.y + r.height / 2 }; });
    await ph.wait(200); await tapAt(c.x, c.y);
    expect(await page()).toBe("gig:" + c.id); await fine();
  });
});

describe("lists inside a page are fixed previews: no windows", () => {
  const tapOn = async (sel: string) => { await ph.done(sel); await ph.run((q: string) => document.querySelector(q)!.scrollIntoView({ block: "center" }), sel); await ph.wait(200); const b = await ph.box(sel); await ph.down([b.cx, b.cy]); await ph.wait(30); await ph.up(); await ph.wait(300); };
  const longMoney = () => ph.run(() => { D.gigs.filter((g: any) => g.date < "2026-12-22").slice(0, 9).forEach((g: any, i: number) => { g.title = "Odd Job " + i; g.clientId = "c_x" + i; g.linkId = ""; g.status = "booked"; g.payments = []; g.invoice = { sentAt: "2026-06-01", terms: 14 }; }); tab("money"); });
  test("a long list shows a few rows, then Show all opens it in the page; a finger on it scrolls the page", async () => {
    await longMoney(); await ph.wait(300);
    expect(await windows()).toBe(0);
    const card = () => ph.run(() => { const m = [...document.querySelectorAll("#app .more")].find(e => /^Show (all|less)/.test(e.textContent!))!; return { n: m.parentElement!.querySelectorAll(".row:not(.more)").length, t: m.textContent }; });
    const c0 = await card(); expect(c0.n).toBe(4); expect(c0.t).toMatch(/^Show all \d+$/);
    await ph.run(() => document.querySelector("#app .more")!.setAttribute("id", "t_more")); await tapOn("#t_more");
    const c1 = await card(); expect(c1.n).toBeGreaterThan(4); expect(c1.t).toBe("Show less"); expect(await windows()).toBe(0);
    await ph.run(() => scrollTo(0, 300)); await ph.wait(100); const y0 = await ph.run(() => scrollY);
    await ph.swipe(195, 500, 195, 250, 8, 12); await ph.wait(400); expect(await ph.run(() => scrollY)).toBeGreaterThan(y0 + 100); await fine();
  });
  test("no page has a window: Home, a client, a venue, a gig, Money, Needs you", async () => {
    await ph.run(() => tab("home")); expect(await windows()).toBe(0);
    await ph.run(() => openPeople("client", D.clients[0].id)); expect(await windows()).toBe(0);
    await ph.run(() => openPeople("venue", D.venues[0].id)); expect(await windows()).toBe(0);
    await ph.run(() => openGig(gigSeq()[5].id)); expect(await windows()).toBe(0);
    await ph.run(() => tab("money")); expect(await windows()).toBe(0);
    await ph.run(() => tab("admin")); expect(await windows()).toBe(0);
  });
});

describe("the gig page: status on top, getting paid right under the card", () => {
  const tapOn = async (sel: string) => { await ph.done(sel); const b = await ph.box(sel); await ph.down([b.cx, b.cy]); await ph.wait(30); await ph.up(); await ph.wait(300); };
  const on = () => ph.run(() => [...document.querySelectorAll("#hsw > .metal-card .stbar .on")].map(e => e.textContent));
  const open = (pick: string) => ph.run((k: string) => { const t = "2026-12-22", g = D.gigs.find((g: any) => k === "past" ? g.status === "booked" && g.date < t && g.pay > 0 && !(D.clients.find((c: any) => c.id === g.clientId) || {}).autoInvoice : g.status === "booked" && g.date > t); openGig(g.id); return g.id; }, pick);
  test("every gig has exactly one status picked, out of five, and On hold is gone", async () => {
    const bad = await ph.run(() => D.gigs.filter((g: any) => !["inquiry", "booked", "invoiced", "paid", "cancelled"].includes(g.status)).length); expect(bad).toBe(0);
    await open("up"); await ph.wait(200);
    expect(await ph.run(() => [...document.querySelectorAll("#hsw > .metal-card .stbar button")].map(e => e.textContent))).toEqual(["Inquiry", "Booked", "Invoiced", "Paid", "Cancelled"]);
    expect(await on()).toEqual(["Booked"]);
    expect(await ph.run(() => document.querySelectorAll("#hsw > .metal-card .stbar .due").length)).toBe(0);   // Invoiced stays neutral before the gig
    const order = await ph.run(() => [...document.querySelectorAll("#app > .sec")].map(e => e.firstChild!.textContent)); expect(order.slice(0, 2)).toEqual(["Getting paid", "Pay"]);
    await fine();
  });
  test("after the gig Invoiced waits in yellow; a tap marks it invoiced, Paid records the money, Booked takes it back", async () => {
    const id = await open("past"); await ph.wait(200); const st = () => ph.run((i: string) => gig(i).status, id);
    expect(await ph.run(() => document.querySelector("#hsw > .metal-card .stbar .due")!.textContent)).toBe("Invoiced");
    await tapOn("#hsw > .metal-card .stbar button:nth-child(3)"); expect(await st()).toBe("invoiced"); expect(await on()).toEqual(["Invoiced"]);
    await tapOn("#hsw > .metal-card .stbar button:nth-child(4)"); expect(await st()).toBe("paid"); expect(await ph.run((i: string) => gig(i).payments.length, id)).toBe(1);
    await tapOn("#hsw > .metal-card .stbar button:nth-child(2)"); expect(await st()).toBe("paid");   // asks first, in the app
    await tapOn("#ask_no"); expect(await st()).toBe("paid");
    await tapOn("#hsw > .metal-card .stbar button:nth-child(2)"); await tapOn("#ask_yes"); expect(await st()).toBe("booked"); expect(await ph.run((i: string) => [gig(i).payments.length, !!(gig(i).invoice || {}).sentAt], id)).toEqual([0, false]);
    await tapOn("#hsw > .metal-card .stbar button:nth-child(5)"); expect(await st()).toBe("cancelled"); expect(await on()).toEqual(["Cancelled"]);
  });
  test("Home's big plus opens a new gig, already on Booked", async () => {
    await ph.run(() => tab("home")); await ph.wait(200); await tapOn(".plus.big");
    expect(await ph.run(() => (document.querySelector("#g_status") as HTMLSelectElement).value)).toBe("booked");
    expect(await ph.run(() => [...(document.querySelector("#g_status") as HTMLSelectElement).options].map(o => o.textContent))).toEqual(["Inquiry", "Booked", "Invoiced", "Paid", "Cancelled"]);
  });
});

describe("more time to pay", () => {
  test("+30 days moves the due date on this gig only, adds up, and can be taken back", async () => {
    const at = await ph.run(() => { const l = D.gigs.filter((g: any) => g.status === "invoiced"); makeLink(l, "Linked"); openGig(l[0].id); return { id: l[0].id, other: l[1].id }; }); await ph.wait(300);
    const due = () => ph.run((a: any) => { const w = window as any; return w.eval(`[dueDate(gig("${a.id}")),dueDate(gig("${a.other}")),!!gig("${a.id}").locks,isLocked(gig("${a.id}")),D.settings.terms]`); }, at), d0 = await due();
    const show = async (s: string) => { await ph.run((s: string) => document.querySelector(s)!.scrollIntoView({ block: "center" }), s); await ph.wait(100); const b = await ph.box(s); await ph.down([b.cx, b.cy]); await ph.wait(30); await ph.up(); await ph.wait(250); };
    const add = (d: string, n: number) => new Date(Date.parse(d + "T12:00:00Z") + n * 864e5).toISOString().slice(0, 10);
    await show("#g_ext"); expect(await due()).toEqual([add(d0[0], 30), ...d0.slice(1)]); await show("#g_ext"); expect(await due()).toEqual([add(d0[0], 60), ...d0.slice(1)]); await fine();
    await show("#app .hint .lnk"); expect(await due()).toEqual(d0);
  });
});
describe("reels outside the Gigs tab, search, and the Gigs tab's usual view", () => {
  const tapAt = async (x: number, y: number) => { await ph.down([x, y]); await ph.wait(30); await ph.up(); await ph.wait(350); };
  test("a client's gigs are a few fixed cards: a tap goes to the gig in the Gigs tab, filtered to the client, with a ↩ pill; so does Go to Gigs", async () => {
    const cid = await ph.run(() => { const n: Record<string, number> = {}; D.gigs.forEach((g: any) => { if (g.clientId && g.date < "2026-12-22") n[g.clientId] = (n[g.clientId] || 0) + 1; }); const id = Object.keys(n).sort((a, b) => n[b] - n[a])[0]; openPeople("client", id); return id; });
    await ph.wait(300);
    expect(await ph.run(() => document.querySelector(".gcards")!.querySelectorAll(".tl-i").length)).toBe(4); expect(await windows()).toBe(0);
    const m = await ph.run(() => { const e = document.querySelector(".gcards + .gomore") as HTMLElement; e.scrollIntoView({ block: "center" }); const r = e.getBoundingClientRect(); return { t: e.textContent, x: r.x + r.width / 2, y: r.y + r.height / 2 }; });
    expect(m.t).toMatch(/Go to Gigs ›$/); await ph.wait(200); await tapAt(m.x, m.y);
    expect(await ph.run(() => [nav.tab, nav.stack.length, ui.gf.client])).toEqual(["gigs", 0, cid]); expect(await ph.run(() => !!document.querySelector(".opill"))).toBe(true);
    await ph.run((id: string) => openPeople("client", id), cid); await ph.wait(300);
    const c = await ph.run(() => { const e = document.querySelector(".gcards .tl-i") as HTMLElement; e.scrollIntoView({ block: "center" }); const r = e.querySelector(".row")!.getBoundingClientRect(); return { id: e.dataset.id, x: r.x + r.width / 2, y: r.y + r.height / 2 }; });
    await ph.wait(200); await tapAt(c.x, c.y);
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
  test("the Gigs tab always opens on what's coming up: soonest on top, no filters, no past gigs until you ask", async () => {
    await ph.run(() => { tab("gigs"); ui.gf.client = D.clients[0].id; ui.gigSort = "pay"; ui.gigWhen = "past"; tab("home"); }); await ph.wait(200);
    await ph.run(() => tab("gigs")); await ph.wait(300);
    expect(await ph.run(() => [ui.gf.client, ui.gigSort, ui.gigWhen, ui.gigRev])).toEqual(["", "date", "up", false]);
    const ds = () => ph.run(() => [...document.querySelectorAll("#glist [data-d]")].map(e => (e as HTMLElement).dataset.d!));
    const d = await ds(); expect(d.length).toBeGreaterThan(1); expect(d.every(x => x >= "2026-12-22")).toBe(true); expect(d).toEqual([...d].sort());
    expect(await ph.run(() => !!(document.querySelector("#glist .tl-i") as HTMLElement).dataset.call)).toBe(true);       // Up next is the first card
    const b = await ph.run(() => { const e = document.querySelector("#g_past")!; e.scrollIntoView({ block: "center" }); const r = e.getBoundingClientRect(); return { x: r.x + r.width / 2, y: r.y + r.height / 2 }; });
    await ph.wait(200); await tapAt(b.x, b.y);
    const d2 = await ds(); expect(d2.length).toBeGreaterThan(0); expect(d2.every(x => x < "2026-12-22")).toBe(true); expect(d2).toEqual([...d2].sort().reverse()); await fine();   // past only, most recent first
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
    expect(await ph.run(() => document.querySelector(".opill")!.textContent)).toMatch(/^↩ Gig #/);
    // The list opens on the gig you came from; the pill is at the top of the page.
    expect(await ph.run((gid: string) => { const r = document.querySelector(`#glist [data-id="${gid}"]`)!.getBoundingClientRect(); return r.top >= 0 && r.bottom <= innerHeight; }, id)).toBe(true);
    await ph.run(() => scrollTo(0, 0)); await ph.wait(200); const pill = await ph.box(".opill");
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
    IMP = { evs, q: "", range: "year", ai: true, sel: new Set(["a", "b"]), qs: [{ evs: [evs[2], evs[3]], ask: "maybe" }, { evs: [evs[4]], ask: "maybe" }] };
    impSheet();
  });
  const chips = () => ph.run(() => [...document.querySelectorAll("#imp_filters .chip")].map(c => c.textContent));
  const tapOn = async (sel: string) => { await ph.done(sel); const b = await ph.box(sel); await ph.down([b.cx, b.cy]); await ph.wait(30); await ph.up(); await ph.wait(250); };
  test("AI not sure comes first and is open to start with, empties as you answer, then goes away; step 2 has a second button up top", async () => {
    await sorted(); await ph.wait(400);
    expect(await ph.run(() => IMP.filter)).toBe("unsure"); expect(await chips()).toEqual(["● AI not sure · 3", "All", "Gigs · 2", "Not gigs · 3", "Later · 0"]);
    await tapOn("#imp_next .btn2");                                   // ✕ Not a gig (Jam Night, twice)
    expect(await chips()).toEqual(["● AI not sure · 1", "All", "Gigs · 2", "Not gigs · 3", "Later · 0"]);
    expect(await ph.run(() => document.querySelectorAll("#imp_list .check").length)).toBe(1);
    await tapOn("#imp_next .btn");                                    // ✓ Gig (Dana): nothing left to ask
    expect(await chips()).toEqual(["All", "Gigs · 3", "Not gigs · 2", "Later · 0"]);
    expect(await ph.run(() => IMP.filter)).toBe("all");
    expect(await ph.run(() => [document.querySelector("#imp_go2")!.textContent, document.querySelector("#imp_go")!.textContent])).toEqual(["Step 2: the details ›", "Step 2: import 3 gigs, then the details ›"]);
    await tapOn("#imp_go2"); await ph.wait(300);
    expect(await ph.run(() => document.querySelector("#sheet h2")!.textContent)).toBe("The details"); await fine();
  });
  test("AI not sure lists each kind once: its box ticks every date, the arrow opens them, and the answers can be gone through again", async () => {
    await sorted(); await ph.wait(400); const show = async (sel: string) => { await ph.run((s: string) => document.querySelector(s)!.scrollIntoView({ block: "center" }), sel); await ph.wait(100); await tapOn(sel); };
    expect(await ph.run(() => [document.querySelectorAll("#imp_list .ig").length, document.querySelectorAll("#imp_list .card > *").length, document.querySelector(".ig-t .num")!.textContent, (document.querySelector(".ig-d") as HTMLElement).hidden])).toEqual([1, 2, "2", true]);   // Jam Night (twice) and Dana
    await show(".ig-t"); expect(await ph.run(() => (document.querySelector(".ig-d") as HTMLElement).hidden)).toBe(false);
    const sel = () => ph.run(() => ["c", "d", "e"].map(k => IMP.sel.has(k))), half = () => ph.run(() => { const b = document.querySelector("[data-g]") as HTMLInputElement; return [b.checked, b.indeterminate]; });
    await show(".ig-d [data-i]"); expect(await sel()).toEqual([true, false, false]); expect(await half()).toEqual([false, true]); await show("[data-g]"); expect(await sel()).toEqual([true, true, false]); await show("[data-g]"); expect(await sel()).toEqual([false, false, false]); await fine();
    await ph.run(() => { impList(); }); expect(await ph.run(() => document.querySelector("#imp_next .t1")!.textContent)).toBe("Dana"); await show("#imp_next .btn2");   // Jam Night was answered in the list, so only Dana was left
    expect(await ph.run(() => document.querySelector("#imp_redo")!.textContent)).toMatch(/Redo.*· 2/); await show("#imp_redo"); expect(await ph.run(() => [document.querySelector("#imp_next .t1")!.textContent, IMP.filter, IMP.qs.length])).toEqual(["Jam Night", "unsure", 2]); await show("#imp_next .btns .btn"); expect(await sel()).toEqual([true, true, false]);
  });
  test("skipped in an earlier sort: Resume can still go through those cards again", async () => {
    await ph.run(() => { const e = { key: "z", uid: "z", title: "Old One", date: "2026-11-10", start: "19:00", end: "", location: "", desc: "", ai: { gig: "maybe", sure: false } }; D.cal.seen.z = "no"; IMP = { evs: [e], q: "", range: "all", fromCal: true, resume: true, filter: "no", ai: true, sel: new Set(), qs: [] }; impSheet(); }); await ph.wait(400);
    await tapOn("#imp_redo"); expect(await ph.run(() => document.querySelector("#imp_next .t1")!.textContent)).toBe("Old One"); await tapOn("#imp_next .btns .btn"); expect(await ph.run(() => IMP.sel.has("z"))).toBe(true);
  });
  test("Later lands on Home at Needs you; from the Needs you page it stays there; + New client is near the top of the picker", async () => {
    const fill = () => ph.run(() => { D.gigs.filter((g: any) => g.date < "2026-12-01").slice(0, 3).forEach((g: any) => { g.needsInfo = true; }); BSKIP = new Set(); BRUN = null; batchFill(); });
    await ph.run(() => { tab("home"); scrollTo(0, 9999); }); await fill(); await ph.wait(400); expect(await ph.run(() => (document.querySelector("#b_client") as HTMLSelectElement).options[1].value)).toBe("__new"); await tapOn("#sheet .shead .back"); await ph.wait(300);
    const y = await ph.run(() => document.querySelector("#needs")!.getBoundingClientRect().top); expect(y).toBeGreaterThan(-30); expect(y).toBeLessThan(120);
    await ph.run(() => { tab("admin"); scrollTo(0, 9999); }); await fill(); await ph.wait(400); await tapOn("#sheet .shead .back"); await ph.wait(300); expect(await ph.run(() => [nav.tab, scrollY])).toEqual(["admin", 0]);
  });
  test("what the AI couldn't call stays in the queue after an import, and comes back as the question card (no new scan)", async () => {
    await sorted(); await ph.wait(300);
    await ph.run(() => { IMP.fromCal = true; impAnswer("no"); impDo(); }); await ph.wait(300);     // Jam Night answered; Dana left unanswered
    expect(await ph.run(() => [D.cal.seen.c, D.cal.seen.d, D.cal.seen.e, CALQ.map((e: any) => e.key)])).toEqual(["no", "no", undefined, ["e"]]);
    await ph.run(() => { closeSheet(); calSort(); }); await ph.wait(300);
    expect(await ph.run(() => document.querySelector("#imp_next .t1")!.textContent)).toBe("Dana");
    await tapOn("#imp_next .btn2"); expect(await ph.run(() => !!document.querySelector("#imp_go2"))).toBe(true);
  });
  // The details sheet for one imported gig.
  const details = () => ph.run(() => { const g = gigSeq()[3]; g.needsInfo = true; g.title = "Ritz Lobby"; BSKIP = new Set(); BRUN = null; batchFill(); });
  const pick = (id: string, v: string) => ph.run(([i, x]: string[]) => { const s = document.getElementById(i) as HTMLSelectElement; s.value = x; s.dispatchEvent(new Event("change", { bubbles: true })); }, [id, v]);
  const focus = () => ph.run(() => { const a = document.activeElement as HTMLInputElement; return [a.id, a.selectionStart, a.value.length]; });
  test("+ New client and + New venue show the suggested name centered in view, without grabbing the cursor or the keyboard", async () => {
    await details(); await ph.wait(400);
    const active = () => ph.run(() => document.activeElement!.id), inView = async (id: string) => { const b = await ph.box(id); expect(b.y).toBeGreaterThan(60); expect(b.y + b.h).toBeLessThan(await ph.run(() => innerHeight)); };
    await pick("b_client", "__new"); await ph.wait(600); expect(await active()).not.toBe("b_newname"); await inView("#b_newname");
    expect(await ph.run(() => (document.querySelector("#b_newname") as HTMLInputElement).value)).toBe("Ritz Lobby");
    await pick("b_venue", "__new"); await ph.wait(600); expect(await active()).not.toBe("b_newvname"); await inView("#b_newvname");
  });
  test("the pencil renames the gig, and the suggested new client name follows", async () => {
    await details(); await ph.wait(400); await pick("b_client", "__new"); await ph.wait(600);
    await tapOn("#b_pen"); expect((await focus())[0]).toBe("b_title");
    await ph.run(() => { const i = document.querySelector("#b_title") as HTMLInputElement; i.value = "ritz-carlton lobby bar"; }); await tapOn("#b_ren .btn");   // Done
    expect(await ph.run(() => [document.querySelector("#b_titlet")!.textContent, BG[0].title, (document.querySelector("#b_newname") as HTMLInputElement).value])).toEqual(["Ritz-Carlton Lobby Bar", "Ritz-Carlton Lobby Bar", "Ritz-Carlton Lobby Bar"]);
  });
  test("+ New band puts the cursor in the name; leaving it any way puts Who played back, so it can be picked again", async () => {
    await details(); await ph.wait(400);
    const sheets = () => ph.run(() => document.querySelectorAll("#sheet .ov").length), who = () => ph.run(() => (document.querySelector("#b_act") as HTMLSelectElement).value);
    const was = await who();
    await pick("b_act", "__new"); await ph.wait(400); expect(await sheets()).toBe(2);
    const b = await ph.box("#sheet .ov:last-child .shtop"); await ph.swipe(b.cx, b.y + 12, b.cx, b.y + 280, 8, 12); await ph.wait(SETTLE);   // drag it down
    expect(await sheets()).toBe(1); expect(await who()).toBe(was);
    await pick("b_act", "__new"); await ph.wait(400); expect(await sheets()).toBe(2);                                                           // opens again
    await tapOn("#sheet .ov:last-child .shtop .back"); await ph.wait(300); expect(await sheets()).toBe(1); expect(await who()).toBe(was); await fine();
  });
});
describe("Needs you: one row per need, in order; money lives in Money", () => {
  const rows = () => ph.run(() => [...document.querySelectorAll("#app .card .row .t1")].map(e => e.textContent!).filter(x => /gigs? needs? /.test(x) && !/needs a (start|venue)|and a venue/.test(x) || /hasn't paid|^Invoice /.test(x)));
  test("Home previews the top 3 needs in order, the Needs you page has them all, money too, in four areas", async () => {
    await ph.run(() => { D.gigs.filter((g: any) => g.date < "2026-12-22" && g.status !== "cancelled").slice(0, 5).forEach((g: any, i: number) => { g.needsInfo = true; g.clientId = ""; delete g.skip; if (i < 2) g.venueId = ""; }); tab("home"); }); await ph.wait(300);
    const r = await rows(); expect(r.filter(x => /hasn't paid|^Invoice /.test(x))).toEqual([]);
    expect(r.map(x => x.replace(/^\d+ gigs? needs? /, ""))).toEqual(["a client", "who played", "paid or not"]);
    expect(await ph.run(() => [...document.querySelectorAll("#app .more")].some(e => /^\d+ more · Go to Needs you ›$/.test(e.textContent!)))).toBe(true);
    await ph.run(() => tab("admin")); await ph.wait(300);
    const all = await rows(); expect(all.some(x => /hasn't paid|^Invoice /.test(x))).toBe(true);
    expect(await ph.run(() => [...document.querySelectorAll("#app section > .sec")].map(e => e.firstChild!.textContent))).toEqual(["Gigs", "People", "Money", "Loose ends"]); await fine();
    expect(all.filter(x => !/hasn't paid|^Invoice /.test(x)).map(x => x.replace(/^\d+ gigs? needs? /, ""))).toEqual(["a client", "who played", "paid or not", "a venue"]);
    await ph.run(() => tab("money")); await ph.wait(300);
    expect((await rows()).some(x => /hasn't paid|^Invoice /.test(x))).toBe(true); await fine();
  });
  test("stop asking: gigs you'd filled in drop off the row, and they're listed under People › Clients › No client", async () => {
    const n = await ph.run(() => { const gs = D.gigs.filter((g: any) => g.date < "2026-12-22" && g.status !== "cancelled").slice(0, 3); gs.forEach((g: any) => { g.clientId = ""; delete g.skip; delete g.needsInfo; }); tab("home"); return needRows(VG()).find((x: any) => x.k === "client").n; });
    expect(n).toBeGreaterThanOrEqual(3);
    await ph.run(() => { needStop("client"); }); await ph.wait(200); await ph.run(() => (document.querySelector("#ask_yes") as HTMLElement).click()); await ph.wait(300);
    expect(await ph.run(() => needRows(VG()).some((x: any) => x.k === "client"))).toBe(false);
    await ph.run(() => { ui.people = "clients"; tab("people"); }); await ph.wait(300);
    expect(await ph.run(() => [...document.querySelectorAll("#app .row .t1")].some(e => e.textContent === "No client / not applicable"))).toBe(true); await fine();
  });
});

describe("v0.38: the app asks its own questions, needed fields, unpaid in one go, past gigs as a filter", () => {
  const tapOn = async (sel: string) => { await ph.done(sel); const b = await ph.box(sel); await ph.down([b.cx, b.cy]); await ph.wait(30); await ph.up(); await ph.wait(300); };
  const show = async (sel: string) => { await ph.run((q: string) => document.querySelector(q)!.scrollIntoView({ block: "center" }), sel); await ph.wait(200); };
  const type = (id: string, v: string) => ph.run(([i, x]: string[]) => { const e = document.getElementById(i) as HTMLInputElement; e.value = x; e.dispatchEvent(new Event(e.tagName === "SELECT" ? "change" : "input", { bubbles: true })); }, [id, v]);
  const bad = () => ph.run(() => [...document.querySelectorAll("#sheet .f.req.bad")].map(f => f.querySelector("input,select")!.id));
  const n = () => ph.run(() => D.gigs.length);
  // Plenty of played gigs, so the lists are long.
  const many = () => ph.run(() => { const g0 = D.gigs.find((g: any) => g.status === "paid"); for (let i = 0; i < 30; i++) D.gigs.push({ ...JSON.parse(JSON.stringify(g0)), id: "m" + i, no: 900 + i, date: "2025-" + String(1 + i % 12).padStart(2, "0") + "-1" + i % 10 }); });

  test("deleting asks in the app: outside or Cancel keeps the gig, Delete deletes it, and the page behind doesn't scroll", async () => {
    await ph.run(() => { const g = D.gigs.find((g: any) => !g.seriesId && g.date > "2026-12-22"); openGig(g.id); }); const was = await n();
    await ph.run(() => { delGig(nav.stack[0].id); }); await ph.wait(200);
    expect(await ph.run(() => document.querySelector("#ask_t")!.textContent)).toBe("Delete this gig?");
    const y = await ph.run(() => scrollY); await ph.swipe(195, 600, 195, 300, 6, 10); await ph.wait(200); expect(await ph.run(() => scrollY)).toBe(y);
    await ph.down([20, 60]); await ph.wait(30); await ph.up(); await ph.wait(300); expect(await ph.run(() => !!document.querySelector("#ask"))).toBe(false); expect(await n()).toBe(was);
    await ph.run(() => { delGig(nav.stack[0].id); }); await ph.wait(200); await tapOn("#ask_yes"); expect(await n()).toBe(was - 1); await fine();
  });
  test("two questions at once wait their turn; one that must be answered ignores a tap outside", async () => {
    await ph.run(() => { (window as any).got = []; ask("One", "", { must: true }).then((v: any) => (window as any).got.push(v)); ask("Two").then((v: any) => (window as any).got.push(v)); }); await ph.wait(200);
    expect(await ph.run(() => [...document.querySelectorAll(".askbox h2")].map(e => e.textContent))).toEqual(["One"]);
    await ph.down([20, 60]); await ph.wait(30); await ph.up(); await ph.wait(200); expect(await ph.run(() => document.querySelector(".askbox h2")!.textContent)).toBe("One");
    await tapOn("#ask_yes"); expect(await ph.run(() => document.querySelector(".askbox h2")!.textContent)).toBe("Two"); await tapOn("#ask_no");
    expect(await ph.run(() => (window as any).got)).toEqual([true, false]);
  });
  test("a new gig needs a name, client, pay and take-home: empty ones turn red, clear as you fill them, and then it saves", async () => {
    await ph.run(() => gigForm()); await ph.wait(400); const was = await n();
    expect(await bad()).toEqual([]);
    await tapOn("#sheet .sbtn"); expect(await bad()).toEqual(["g_title", "g_client", "g_pay", "g_cut"]); expect(await n()).toBe(was);
    await type("g_title", "Test Night"); await type("g_client", "__none"); await type("g_pay", "400"); expect(await bad()).toEqual([]);
    expect(await ph.run(() => (document.querySelector("#g_cut") as HTMLInputElement).value)).toBe("200");   // the duo's even split
    await type("g_cut", "999"); await tapOn("#sheet .sbtn"); expect(await bad()).toEqual(["g_cut"]); expect(await n()).toBe(was);   // more than it pays
    await type("g_cut", "250"); await tapOn("#sheet .sbtn"); expect(await n()).toBe(was + 1);
    expect(await ph.run(() => { const g = D.gigs.find((g: any) => g.title === "Test Night"); return [g.pay, g.payouts.map((p: any) => [p.name, p.amount]), g.skip.client, g.clientId]; })).toEqual([400, [["Everyone else", 150]], true, ""]); await fine();
  });
  test("solo gigs don't ask for a take-home; a free gig is 0; a cleared start time is asked for", async () => {
    await ph.run(() => gigForm()); await ph.wait(400);
    await type("g_act", "solo"); await type("g_title", "Free One"); await type("g_client", "__none"); await type("g_pay", "0"); await type("g_start", "");
    expect(await ph.run(() => (document.querySelector("#g_cutw") as HTMLElement).style.display)).toBe("none");
    await tapOn("#sheet .sbtn"); expect(await bad()).toEqual(["g_start"]); await type("g_start", "18:00"); await tapOn("#sheet .sbtn");
    expect(await ph.run(() => { const g = D.gigs.find((g: any) => g.title === "Free One"); return [g.pay, g.skip.pay]; })).toEqual([0, true]);
  });
  test("nothing in the New gig pickers is cut off", async () => {
    await ph.run(() => gigForm()); await ph.wait(400);
    const cut = await ph.run(() => { const c = document.createElement("canvas").getContext("2d")!; return ["g_status", "g_terms"].flatMap(id => { const s = document.getElementById(id) as HTMLSelectElement, cs = getComputedStyle(s); c.font = `${cs.fontWeight} ${cs.fontSize} ${cs.fontFamily}`; const room = s.clientWidth - parseFloat(cs.paddingLeft) - parseFloat(cs.paddingRight); return [...s.options].filter(o => c.measureText(o.text).width > room).map(o => o.text); }); });
    expect(cut).toEqual([]);
  });
  test("Go to unpaid: every unpaid gig ticked, the total follows what's ticked, Mark paid asks and pays them all", async () => {
    const want = await ph.run(() => { const l = D.gigs.filter((g: any) => owed(g) > 0); return { n: l.length, sum: l.reduce((a: number, g: any) => a + owed(g), 0), first: 0 }; }); expect(want.n).toBeGreaterThan(1);
    await ph.run(() => tab("money")); await ph.wait(200); await ph.run(() => { const b = [...document.querySelectorAll("#app .gomore")].find(e => /unpaid/.test(e.textContent!))!; b.id = "t_up"; }); await show("#t_up"); await tapOn("#t_up");
    const state = () => ph.run(() => ({ tab: nav.tab, ticked: document.querySelectorAll("input.gsel:checked").length, all: document.querySelectorAll("input.gsel").length, total: +document.querySelector("#selP .num")!.textContent!.replace(/\D/g, "") }));
    expect(await state()).toEqual({ tab: "gigs", ticked: want.n, all: want.n, total: want.sum });
    const one = await ph.run(() => { const i = document.querySelector("input.gsel") as HTMLInputElement; i.click(); return owed(gig(i.value)); }); expect((await state()).total).toBe(want.sum - one);
    await ph.run(() => (document.querySelector("input.gsel") as HTMLInputElement).click());
    await tapOn("#selP"); expect(await ph.run(() => document.querySelector("#ask_t")!.textContent)).toBe(`Mark ${want.n} gigs paid?`); await tapOn("#ask_yes");
    expect(await ph.run(() => D.gigs.filter((g: any) => owed(g) > 0).length)).toBe(0); await fine();
  });
  test("long lists stop at 15: Show more adds 15; Show past gigs is a filter that starts at the top", async () => {
    await many(); await ph.run(() => tab("gigs")); await ph.wait(200);
    const cards = () => ph.run(() => [...document.querySelectorAll("#glist .tl-i")].map(e => (e as HTMLElement).dataset.d!));
    await show("#g_past"); await tapOn("#g_past");
    let c = await cards(); expect(c.length).toBe(15); expect(c.every(d => d < "2026-12-22")).toBe(true); expect(await ph.run(() => scrollY)).toBe(0);
    await show("#g_more"); const y = await ph.run(() => scrollY); await tapOn("#g_more"); c = await cards(); expect(c.length).toBe(30); expect(Math.abs(await ph.run(() => scrollY) - y)).toBeLessThan(5);
    await ph.run(() => scrollTo(0, 0)); await tapOn("#c_past"); expect((await cards()).every(d => d >= "2026-12-22")).toBe(true); await fine();
  });
  test("coming back from a gig past the first 15 still lands on it", async () => {
    await many(); await ph.run(() => { tab("gigs"); gigsWhen("past"); const id = gigSeq()[3].id; openGig(id); (window as any).t = id; }); await ph.wait(200);
    await ph.run(() => history.back()); await ph.wait(400);
    const at = await ph.run(() => { const e = document.querySelector(`[data-id="${(window as any).t}"]`); return e ? e.getBoundingClientRect().top : -1; }); expect(at).toBeGreaterThan(0); expect(at).toBeLessThan(700);
  });
  test("the sort sits above the list once used: a tap flips it, ✕ puts it back", async () => {
    await ph.run(() => tab("gigs")); await ph.wait(200); expect(await ph.run(() => !!document.querySelector("#c_sort"))).toBe(false);
    const dates = () => ph.run(() => [...document.querySelectorAll("#glist .tl-i")].map(e => (e as HTMLElement).dataset.d!)); const d0 = await dates();
    await ph.run(() => { filterForm(); (document.querySelector("#sheet [data-k=pay]") as HTMLElement).click(); (document.querySelector("#sheet .seg [data-k=date]") as HTMLElement).click(); closeSheet(); }); await ph.wait(200);
    await tapOn("#c_sort"); expect(await dates()).toEqual(d0.slice().reverse()); await tapOn("#c_sort"); expect(await dates()).toEqual(d0);
    expect(await ph.run(() => !!document.querySelector("#c_sort"))).toBe(true); await tapOn(".chip.two button:last-child"); expect(await ph.run(() => !!document.querySelector("#c_sort"))).toBe(false);
  });
  test("Home: Needs you, then Money; check-ins live in Marketing and only reach Home when nothing else needs you", async () => {
    await ph.run(() => tab("home")); await ph.wait(200);
    expect(await ph.run(() => [...document.querySelectorAll("#app > .sec, #needs > .sec, #hsw > .ngig h2")].map(e => e.firstChild!.textContent!.split(":")[0]))).toEqual(["Next gig", "Needs you", "Money", "Coming up"]);
    const has = () => ph.run(() => /Check in with/.test(document.querySelector("#app")!.textContent!));
    expect(await ph.run(() => marketingNeeds().length)).toBeGreaterThan(0); expect(await has()).toBe(false);
    await ph.run(() => tab("marketing")); expect(await has()).toBe(true);
    await ph.run(() => { D.gigs = D.gigs.filter((g: any) => g.status === "paid"); D.gigs.forEach((g: any, i: number) => { g.title = "Only " + "abcdefghijklmnopqrstuvwxyz"[i % 26] + "xyz"[i % 3] + i; g.tips = 0; g.skip = { client: true, venue: true, pay: true }; }); tab("home"); }); await ph.wait(200);
    expect(await ph.run(() => needsYou().length)).toBe(0); expect(await has()).toBe(true);
  });
  test("importer: cancel one date in a set; it's kept as Cancelled, the rest are filled in", async () => {
    const ids = await ph.run(() => { const gs = D.gigs.filter((g: any) => g.status === "paid").slice(0, 4); gs.forEach((g: any) => { Object.assign(g, { needsInfo: true, title: "Patio Set", venueId: "", clientId: "", status: "booked", payments: [], linkId: "" }); }); BSKIP = new Set(); BRUN = null; batchFill(); return BG.map((g: any) => g.id); }); await ph.wait(400);
    expect(await ph.run(() => document.querySelectorAll("#b_dates .dli").length)).toBe(4);
    await show("#b_dates [data-i='1']"); await tapOn("#b_dates [data-i='1']"); await tapOn("#b_dates [data-i='2']"); await tapOn("#b_dates [data-i='2']");   // cancel two, undo one
    expect(await ph.run(() => document.querySelector("#b_save")!.textContent)).toBe("Save 3 gigs"); await ph.run(() => (document.querySelector("#b_save") as HTMLElement).click()); await ph.wait(300);
    const st = await ph.run((l: string[]) => l.map(i => gig(i).status), ids); expect(st[1]).toBe("cancelled"); expect(st.filter(x => x === "cancelled").length).toBe(1);
    expect(await ph.run((l: string[]) => l.some(i => gig(i).needsInfo), ids)).toBe(false);
  });
});

describe("More tabs: Flyers, Follow-up, Needs you, Profile, Settings", () => {
  const tapOn = async (sel: string) => { await ph.done(sel); const b = await ph.box(sel); await ph.down([b.cx, b.cy]); await ph.wait(30); await ph.up(); await ph.wait(300); };
  const lit = () => ph.run(() => (document.querySelector("#tabs .on") as HTMLElement).dataset.t), title = () => ph.run(() => document.querySelector("#app h1")!.textContent);
  test("More opens on its tabs; each one opens like a tab, keeps More lit, and the More button goes back", async () => {
    await ph.run(() => tab("more")); await ph.wait(200);
    expect(await ph.run(() => [...document.querySelectorAll(".mtab .t1")].map(e => e.textContent))).toEqual(["Coach", "Flyers", "Follow-up", "Needs you", "Profile", "Options", "Settings"]);
    for (const [i, name] of [[".wide", "Coach"], [".mt-flyers", "Flyers"], [".mt-marketing", "Follow-up"], [".mt-admin", "Needs you"], [".mt-profile", "Profile"], [".mt-options", "Options"], [".mt-settings", "Settings"]] as const) {
      await ph.run(() => tab("more")); await ph.wait(150); await ph.run((s: string) => document.querySelector(s)!.scrollIntoView({ block: "center" }), ".mtab" + i); await ph.wait(80); await tapOn(".mtab" + i);
      expect(await title()).toBe(name); expect(await lit()).toBe("more"); await fine();
    }
    await tapOn('#tabs [data-t="more"]'); expect(await title()).toBe("More");
  });
  test("Home's See all opens the Needs you page with a ↩ Home pill; its count, More's badge and the area tiles agree", async () => {
    await ph.run(() => { D.gigs.filter((g: any) => g.date < "2026-12-22" && g.status !== "cancelled").slice(0, 4).forEach((g: any) => { g.needsInfo = true; g.clientId = ""; delete g.skip; }); tab("more"); }); await ph.wait(200);
    const badge = await ph.run(() => +document.querySelector(".mt-admin .cnt")!.textContent!); await ph.run(() => tab("home")); await ph.wait(100);
    expect(await ph.run(() => document.querySelector("#needs .seeall")!.textContent)).toBe(`See all ${badge} ›`);
    await ph.run(() => document.querySelector("#needs")!.scrollIntoView({ block: "center" })); await ph.wait(200); await tapOn("#needs .seeall");
    expect(await title()).toBe("Needs you"); expect(await ph.run(() => document.querySelector(".opill")!.textContent)).toBe("↩ Home");
    expect(await ph.run(() => [...document.querySelectorAll(".ntiles b")].reduce((a, e) => a + +e.textContent!, 0))).toBe(badge);
    const rows = await ph.run(() => [...document.querySelectorAll("#ny_gigs .row .t1")].map(e => e.textContent!)); expect(rows.some(x => /need a client/.test(x))).toBe(true); expect(rows[0]).toMatch(/^Lock in/);
    await tapOn(".ntiles button:nth-child(4)"); await ph.wait(700); const y = await ph.run(() => { const r = document.querySelector("#ny_loose")!.getBoundingClientRect(); return r.top < innerHeight - 120; }); expect(y).toBe(true); await fine();
    await ph.run(() => scrollTo(0, 0)); await ph.wait(100); await tapOn(".opill"); expect(await title()).toMatch(/^Hey/);
  });
  test("Picky's Home card sits under what it explains and opens that page, where his card shows even after he's been closed there", async () => {
    await ph.run(() => { D.settings.pickyBtn = false; D.settings.plays = "leader"; localStorage.setItem("gig-app-tips", '{"g-ends-1":1}'); tab("home"); }); await ph.wait(150);
    expect(await ph.run(() => document.querySelector(".gtip")!.previousElementSibling!.id)).toBe("needs");
    await ph.run(() => document.querySelector(".gtip")!.scrollIntoView({ block: "center" })); await ph.wait(150); await tapOn(".gtip .tipgo");
    expect(await title()).toBe("Needs you"); expect(await ph.run(() => document.querySelector(".gtip")!.textContent)).toMatch(/four piles/); await fine();
    await tapOn(".gtip .lnk:last-child"); await ph.run(() => tab("home")); await ph.run(() => tab("admin")); expect(await ph.run(() => document.querySelectorAll(".gtip").length)).toBe(0);
  });
  test("every card of Picky's finds the thing it explains, and every button of his goes somewhere; five a page at most", async () => {
    const out = await ph.run(() => {
      const W = window as any, bad: string[] = [], G = W.eval("GUIDE"); D.settings.pickyBtn = false; D.settings.travel = "drive";
      const past = D.gigs.find((g: any) => g.act !== "solo" && g.date < "2026-12-01").id, page: any = { gig: `openGig("${past}")`, client: `openPeople("client",D.clients[0].id)`, venue: `openPeople("venue",D.venues[0].id)`, band: `openPeople("band",D.bands[0].id)`, gigexp: `openMoney("gigexp","${past}")`, car: `openMoney("car","")`, invoices: `openMoney("invoices","")` };
      for (const t of new Set(G.map((g: any) => g.tab))) for (const n of [0, 1, 2, 3]) if (G.filter((g: any) => t && g.tab === t && !g.more && n >= (g.from || 0) && (g.to == null || n <= g.to)).length > 5) bad.push(`${t}: too many at level ${n}`);
      for (const g of G) {
        W.eval("closeSheet();SEL.for='';SEL.ids.clear();D.settings.pickyBtn=false"); D.settings.plays = ["hired", "solo", "leader", "manager"][g.from || 0]; ui.people = "clients"; ui.clientSort = "az";
        localStorage.setItem("gig-app-tips", JSON.stringify(Object.fromEntries(G.filter((x: any) => x.k !== g.k).map((x: any) => [x.k, 1])))); W.eval(g.view ? page[g.view] : `tab("${g.tab === "*" ? "home" : g.tab}")`); if (g.seg === "exp") { ui.moneySide = "exp"; W.eval("render()"); }
        if (!g.more) { const e = document.querySelector("#app .gtip"); if (!e) { bad.push(g.k + ": not shown"); continue; } const up = e.previousElementSibling as any; if (g.at && !up.matches(g.at) && !(up.matches(".nh") && up.querySelector(g.at))) bad.push(g.k + ": not under " + g.at); }
        if (!g.go) continue; const was = document.body.innerHTML; try { W.eval(g.go); if (document.body.innerHTML === was && !g.go.startsWith("spot(")) bad.push(g.k + ": nothing happened"); const m = g.go.match(/spot\('([^']+)'/); if (m && !document.querySelector(m[1])) bad.push(g.k + ": no " + m[1]); } catch (e) { bad.push(g.k + ": " + e); }
      } return bad;
    }); expect(out).toEqual([]);
  });
  test("Picky's 'Everyone's share' button opens that gig's pay split itself; the band tip opens a backup, the status one the status row", async () => {
    await ph.run(() => { D.settings.pickyBtn = false; D.settings.plays = "leader"; localStorage.setItem("gig-app-tips", '{"g-gigs-0":1,"g-gigs-st":1}'); tab("gigs"); }); await ph.wait(150);
    expect(await ph.run(() => document.querySelector(".gtip .tipgo")!.textContent)).toBe("Open in your next gig"); await tapOn(".gtip .tipgo"); await ph.wait(200);
    expect(await ph.run(() => nav.stack.at(-1).view)).toBe("gig"); expect(await ph.run(() => document.querySelector("#sheet h2")!.textContent)).toMatch(/split|gets what|pay/i); await fine();
  });
  test("a pointer to a setting lands on that exact box, lit up and on screen", async () => {
    const at = async (code: string, sel: string) => { await ph.run((c: string) => (window as any).eval(c), code); await ph.wait(500); expect(await ph.run((s: string) => { const e = document.querySelector(s)!, r = e.getBoundingClientRect(); return [!!document.querySelector(".spot"), r.top >= 0 && r.bottom <= innerHeight - 80]; }, sel), code).toEqual([true, true]); };
    await at(`goSpot("profile","#s_travel")`, "#s_travel"); expect(await title()).toBe("Profile"); await at(`tab("home");goSpot("profile","#s_home")`, "#s_home"); await at(`goSpot("options","#o_look")`, "#o_look"); await at(`goSpot("settings","#s_online")`, "#s_online"); await at(`goMoneySpot("invset","","#iv_business")`, "#iv_business");
    await ph.run(() => { tab("money"); ui.moneySide = "exp"; delete D.settings.travel; render(); }); const b = await ph.run(() => { const e = [...document.querySelectorAll("#app button")].find(e => /I drive/.test(e.textContent!)) as HTMLElement; e?.click(); return !!e; }); if (b) { await ph.wait(400); expect(await ph.run(() => { const r = document.querySelector("#s_travel")!.getBoundingClientRect(); return r.top >= 0 && r.bottom < innerHeight; })).toBe(true); }
  });
  test("light or dark: the tap changes it at once, it's still there after closing the app, and white never shows behind white words", async () => {
    await ph.run(() => tab("options")); await ph.wait(150);
    if (await ph.run(() => !!document.querySelector("#o_look + .card .seg"))) await tapOn("#o_look + .card .seg button:nth-child(3)");   // a look that's always dark has no switch to tap: the rest still holds
    const dark = () => ph.run(() => document.documentElement.classList.contains("dark")); expect(await dark()).toBe(true); await ph.page.reload(); await ph.wait(300); expect(await dark()).toBe(true); const bad: string[] = [];
    for (const go of [...["home", "gigs", "people", "money", "more", "admin", "flyers", "marketing", "coach", "profile", "options", "settings"].map(t => `tab("${t}")`), `openGig(D.gigs[0].id)`, `openPeople("client","c_drift")`, `openPeople("band",D.bands[0].id)`, `openPeople("venue",D.venues[0].id)`, `openPeople("musician",D.musicians[1].id)`, `gigForm()`, `payoutForm(D.gigs.find(g=>g.act!=="solo").id)`, `filterForm()`, `campForm()`, `leadSheet()`, `searchSheet()`, `openPeople("band",D.bands[0].id);ruleForm(D.bands[0].id);rfAdd("oth");rfAdd("sp")`, `tab("flyers");flyNew("dates")`, `tab("money");monthTap("2026-11")`, `openMoney("gear","")`, `openMoney("car","")`, `calJump()`, `D.setup={at:"plays"};setupOpen()`]) {
      await ph.run((c: string) => (window as any).eval(`closeSheet();${c}`), go); await ph.wait(250);
      bad.push(...(await ph.run(() => {   // words too close in brightness to the flat color right behind them
        const px = (s: string) => (s.match(/[\d.]+/g) || []).map(Number).map((v, i) => s.startsWith("color(") && i < 3 ? v * 255 : v), lum = (c: number[]) => { const f = c.slice(0, 3).map(v => (v /= 255) <= .03928 ? v / 12.92 : ((v + .055) / 1.055) ** 2.4); return .2126 * f[0] + .7152 * f[1] + .0722 * f[2]; }, out: string[] = [], W = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT);
        while (W.nextNode()) { const e = W.currentNode.parentElement!, t = W.currentNode.textContent!.trim(); if (!t || !e.getClientRects().length || e.closest("nav,.nh,script,style,option,svg,:disabled")) continue; const cs = getComputedStyle(e), c = px(cs.color); if (c.length === 4 && c[3] < .2) continue; if (cs.webkitBackgroundClip === "text") continue;
          let b: Element | null = e, bg: number[] | null = null; for (; b; b = b.parentElement) { const s = getComputedStyle(b); if (s.backgroundImage !== "none") break; const k = px(s.backgroundColor); if (k.length === 3 || k[3] > .9) { bg = k; break; } } if (!bg || b === document.body || b === document.documentElement) bg = b && getComputedStyle(b).backgroundImage !== "none" ? null : [15, 19, 29]; if (!bg) continue;
          const x = lum(c), y = lum(bg), r = (Math.max(x, y) + .05) / (Math.min(x, y) + .05); if (r < 3) out.push(`${t.slice(0, 30)} ${r.toFixed(1)} .${e.className}`); }
        return [...new Set(out)].slice(0, 6); })).map(x => go + ": " + x));
    } expect(bad).toEqual([]);
    await ph.run(() => { (window as any).wizClose(); (window as any).themeSet("light"); }); expect(await dark()).toBe(await ph.run(() => typeof lookNow === "function" && !!lookNow() && lookNow().dark === "always"));   // back to light, unless the look is always dark
  });
  test("a campaign of their own beats the default: make one from a premium client, silence a patio's winter, delete it and the default is back", async () => {
    const W = (c: string) => ph.run((c: string) => (window as any).eval(c), c), need = () => W(`marketingNeeds().map(x=>x.key.split(":")[1]).join()`); expect(await need()).toBe("c_corner");
    await W(`tab("marketing")`); await ph.wait(150); expect(await ph.run(() => [...document.querySelectorAll("#mk_best + .card .row .t1")].length)).toBeGreaterThan(2); await fine();
    await ph.run(() => document.querySelector("#mk_best")!.scrollIntoView()); await ph.wait(150); await tapOn("#mk_best + .card .row:nth-child(2) .mk-camp"); expect(await ph.run(() => document.querySelector("#sheet h2")!.textContent)).toBe("New campaign"); expect(await W(`[val("cp_name"),PC.ids.size]`)).toEqual([await W(`premium()[1].c.name`), 1]); await fine();
    await W(`closeSheet();campForm("","c_corner")`); await ph.page.fill("#cp_name", "patio season"); await W(`document.querySelectorAll(".offm .chip")[11].click();campSave()`); expect(await W(`campOf("c_corner").name`)).toBe("Patio Season"); expect(await need()).toBe("");   // December is off
    await W(`void campDel(ownCamp("c_corner").id)`); await ph.wait(200); await ph.run(() => ([...document.querySelectorAll("#ask button")].find(b => b.textContent === "Delete") as HTMLElement).click()); await ph.wait(200); expect(await need()).toBe("c_corner");
    await W(`reachedOut("c_corner")`); expect(await need()).toBe("");
  });
  test("lead sources: one of my own, a client who sends work, and their Referrals on their page", async () => {
    const W = (c: string) => ph.run((c: string) => (window as any).eval(c), c); await W(`tab("marketing");leadSheet()`); await ph.wait(300); await ph.page.fill("#ls_name", "wedding fair"); await W(`document.querySelector('#pc_box input[value="c_blue"]').click();leadSave()`); expect(await W(`leadName(client("c_blue"))`)).toBe("Wedding Fair");
    expect(await ph.run(() => document.querySelector("#leads + .card")!.textContent)).toContain("Wedding Fair"); await W(`leadSheet()`); await ph.wait(300); await tapOn("#ls_seg button:nth-child(2)"); await ph.page.selectOption("#ls_who", "c_corner"); expect(await W(`!!document.querySelector('#pc_box input[value="c_corner"]')`)).toBe(false); await W(`document.querySelector('#pc_box input[value="c_lake"]').click();leadSave()`);
    await W(`openPeople("client","c_corner")`); await ph.wait(150); expect(await ph.run(() => document.querySelector("#c_sent ~ .hint")!.textContent)).toMatch(/They sent you Lakeview Lodge/); await W(`seeGigs("ref","c_corner")`); await ph.wait(150); expect(await ph.run(() => [...document.querySelectorAll("#glist .tl-i")].every(e => /Lodge/.test(e.textContent!)))).toBe(true); await fine();
  });
  test("tiers can be switched off: no tier borders, rings or Tier sorts anywhere, and back on again", async () => {
    const tiered = () => ph.run(() => document.querySelectorAll("#app :is(.r-bronze,.r-silver,.r-gold,.r-diamond,.p-gold,.p-silver,.p-bronze,.c-gold,.c-silver,.c-bronze,.c-diamond)").length);
    await ph.run(() => tab("gigs")); expect(await tiered()).toBeGreaterThan(0);
    await ph.run(() => { D.settings.tiersOff = true; tab("gigs"); }); expect(await tiered()).toBe(0);
    await ph.run(() => { ui.people = "clients"; ui.clientSort = "tier"; tab("people"); }); expect(await tiered()).toBe(0);
    expect(await ph.run(() => [...document.querySelectorAll(".chips .chip")].some(c => c.textContent === "Tier"))).toBe(false); await fine();
    await ph.run(() => { D.settings.tiersOff = false; tab("people"); }); expect(await tiered()).toBeGreaterThan(0);
  });
});

describe("Contacts, who gets emails, invoice settings", () => {
  const tapOn = async (sel: string) => { await ph.done(sel); await ph.run((s: string) => document.querySelector(s)!.scrollIntoView({ block: "center" }), sel); await ph.wait(80); const b = await ph.box(sel); await ph.down([b.cx, b.cy]); await ph.wait(30); await ph.up(); await ph.wait(330); };
  const js = (c: string) => ph.run((c: string) => (window as any).eval(c), c), text = (s: string) => ph.run((s: string) => document.querySelector(s)?.textContent ?? "", s);
  test("clients with no way to reach them: one row under People, add one and you're back on the list, skip stops the asking", async () => {
    await js(`["c_drift","c_corner","c_lake"].forEach(i=>D.clients.find(c=>c.id===i).contacts=[]);tab("admin")`); expect(await text("#ny_people .row .t1")).toBe("3 clients need a contact"); await fine();
    await tapOn("#ny_people .btn2"); expect(await ph.run(() => document.querySelectorAll("#cn_list .row").length)).toBe(3); await fine();
    await tapOn("#cn_list .row:nth-child(1) .btn"); await ph.page.fill("#k_name", "Rob"); await ph.page.fill(".kf_p", "530-555-0199"); await tapOn("#sheet .ov:last-child .sbtn"); await ph.wait(300);
    expect(await ph.run(() => document.querySelectorAll("#cn_list .row").length)).toBe(2); await tapOn("#cn_list .row:nth-child(1) .lnk"); await tapOn("#cn_list .row:nth-child(1) .lnk"); await ph.wait(300);
    expect(await ph.run(() => document.querySelector("#sheet")!.innerHTML)).toBe(""); expect(await js(`contactNeeds().length`)).toBe(0);
  });
  test("who gets which emails: All emails ticks what's above it; invoices and the Email button follow", async () => {
    await js(`D.clients.find(c=>c.id==="c_drift").contacts.forEach((k,i)=>{k.emails=[i?"books@example.com":"jess@example.com"];k.email=k.emails[0]});openPeople("client","c_drift")`); await ph.wait(150); await tapOn("#c_mail"); await fine();
    const on = () => ph.run(() => ["inv0", "oth0", "all0", "inv1", "oth1", "all1"].map(i => (document.querySelector("#ms_" + i) as any).checked)); expect(await on()).toEqual([false, true, false, true, false, false]);
    await tapOn("#ms_all0"); expect(await on()).toEqual([true, true, true, true, false, false]); await tapOn("#ms_inv0"); expect(await on()).toEqual([false, true, false, true, false, false]); await tapOn("#ms_all1"); await tapOn("#sheet .sbtn");
    expect(await js(`invEmailsFor(client("c_drift")).join()`)).toBe("books@example.com"); expect(await js(`mailFor(client("c_drift")).join()`)).toBe("jess@example.com,books@example.com"); expect(await ph.run(() => document.querySelector('#app a[href^="mailto:"]')!.getAttribute("href"))).toBe("mailto:jess%40example.com,books%40example.com");
  });
  test("invoice settings start as the profile, win over it once changed, and the profile says so", async () => {
    await js(`tab("money")`); await tapOn("#m_inv"); expect(await text("#app h1")).toBe("Invoices"); await fine(); await tapOn("#i_cog"); expect(await text("#app h1")).toBe("How your invoices go out"); await fine();
    expect(await ph.run(() => (document.querySelector("#iv_business") as any).value)).toBe(await js(`D.settings.business`)); await ph.page.fill("#iv_business", "Sunny Music LLC"); await tapOn("#app .card .btn"); expect(await js(`JSON.stringify(D.settings.inv)`)).toBe('{"business":"Sunny Music LLC"}');
    await js(`quickInvoice(D.gigs.find(g=>g.act==="solo"&&g.status==="invoiced").id)`); await ph.wait(350); expect(await text("#qi_paper")).toContain("Sunny Music LLC"); await js(`closeSheet();tab("profile")`); expect(await text("#s_invnote")).toContain("Sunny Music LLC");
    await tapOn("#s_invnote .lnk"); expect(await text("#app h1")).toBe("How your invoices go out"); expect(await text(".opill")).toBe("↩ Profile"); await tapOn("#iv_same"); expect(await js(`D.settings.inv`)).toBe(undefined);
  });
});
describe("Home: swipe the Next gig card", () => {
  const cur = () => ph.run(() => { const t = "2026-12-22", l = D.gigs.filter((g: any) => g.status !== "cancelled" && VG().includes(g)).sort((a: any, b: any) => (a.date + (a.start || "")).localeCompare(b.date + (b.start || ""))), id = (document.querySelector("#hsw .ngig") as HTMLElement).dataset.id; return l.findIndex((g: any) => g.id === id) - l.findIndex((g: any) => g.date >= t && ["booked", "invoiced", "paid"].includes(g.status)); });
  const still = () => ph.run(() => getComputedStyle(document.querySelector("#hsw")!).transform);
  test("left is later, right is earlier; four fast ones all count; it never opens a gig or widens the page", async () => {
    for (const device of ["iPhone 14", "iPhone SE"]) {
      await ph.close(); ph = await Phone.open(device); await ph.wait(100); const y = (await ph.box("#hsw")).y + 70, R = device === "iPhone SE" ? 290 : 330; expect(await cur()).toBe(0);
      for (let i = 0; i < 3; i++) { await ph.swipe(R, y, 60, y); await ph.wait(40); } await ph.wait(SETTLE); expect(await cur()).toBe(3); expect(await still()).toBe("none"); await fine();
      for (let i = 0; i < 5; i++) { await ph.swipe(60, y, R, y); await ph.wait(40); } await ph.wait(SETTLE); expect(await cur()).toBe(-2); await fine();
      expect(await ph.run(() => [nav.tab, nav.stack.length, scrollY])).toEqual(["home", 0, 0]);
      await ph.run(() => (document.querySelector(".ng-back") as HTMLElement).click()); expect(await cur()).toBe(0); expect(await ph.run(() => document.querySelector(".ngig h2")!.textContent)).toMatch(/^Next gig:/);
    }
  });
  test("a swipe that starts on a button doesn't press it; out and back stays; up and down scrolls the page; Home reopens on the next gig", async () => {
    const b = await ph.box("#hsw .btns .btn"), y = (await ph.box("#hsw")).cy; await ph.swipe(b.cx + 40, b.cy, 40, b.cy); await ph.wait(SETTLE); expect(await cur()).toBe(1); expect(await ph.run(() => nav.stack.length)).toBe(0);
    await ph.down([300, y]); for (const x of [240, 160, 240, 296]) { await ph.move([x, y]); await ph.wait(12); } await ph.up(); await ph.wait(SETTLE); expect(await cur()).toBe(1); expect(await still()).toBe("none");
    await ph.swipe(200, y + 120, 206, y - 120, 8, 10); await ph.wait(SETTLE); expect(await cur()).toBe(1); expect(await ph.run(() => scrollY)).toBeGreaterThan(50);
    await ph.run(() => { tab("gigs"); tab("home"); }); expect(await cur()).toBe(0); await fine();
  });
  test("a drive time that arrives mid-swipe waits for the finger", async () => {
    const y = (await ph.box("#hsw")).cy; await ph.run(() => { (window as any).__c = document.querySelector("#hsw"); }); await ph.down([300, y]); await ph.move([240, y]); await ph.run(() => (window as any).eval("renderSoon()")); await ph.wait(400);
    expect(await ph.run(() => document.querySelector("#hsw") === (window as any).__c)).toBe(true); await ph.move([40, y]); await ph.up(); await ph.wait(SETTLE); expect(await cur()).toBe(1);
  });
});
describe("Money: Income and Expenses", () => {
  const tapOn = async (sel: string) => { await ph.done(sel); await ph.run((s: string) => document.querySelector(s)!.scrollIntoView({ block: "center" }), sel); await ph.wait(80); const b = await ph.box(sel); await ph.down([b.cx, b.cy]); await ph.wait(30); await ph.up(); await ph.wait(320); };
  const h1 = () => ph.run(() => document.querySelector("#app h1")!.textContent), js = (c: string) => ph.run((c: string) => (window as any).eval(c), c), text = (s: string) => ph.run((s: string) => document.querySelector(s)!.textContent, s);
  const drives = `D.settings.home="1 Home";D.settings.travel="drive";D.settings.car={mpg:20,gas:4};D.drive={};D.venues.forEach(v=>{v.address=v.address||"9 "+v.name;D.drive["1 Home|"+v.address]={min:20,mi:10}});`;
  test("Everything comes first, then Solo; a month's bar opens that month, and its numbers match the bar", async () => {
    await js(`tab("money")`); expect(await ph.run(() => [...document.querySelectorAll("#w-money button")].slice(0, 2).map(b => b.textContent))).toEqual(["Everything", "Solo"]);
    const label = await ph.run(() => document.querySelector(".bars button:nth-child(11)")!.getAttribute("aria-label")!); await tapOn(".bars button:nth-child(11)");
    expect(await h1()).toBe("Money"); expect(await text(".mpeek")).toMatch(/^November 2026/); expect(label).toContain(await text(".mpeek .stat .v")); await fine(); await tapOn(".bars button:nth-child(11)");
    expect(await h1()).toBe("Nov 2026"); expect(label).toContain(await text(".tiles .tile .v")); await fine();
    await tapOn("#app .btns .btn2:nth-child(2)"); expect(await h1()).toBe("Dec 2026"); expect(await ph.run(() => (document.querySelector("#app .btns .btn2:nth-child(2)") as any).disabled)).toBe(true); await fine();
    await tapOn(".back"); expect(await h1()).toBe("Money");
  });
  test("a driver's gig fills itself in; the switch, your own miles and a quick cost all count, and the ↩ pill goes back to the gig", async () => {
    await js(drives + `openGig(D.gigs.find(g=>g.date<"2026-12-22"&&g.act==="solo").id)`); await ph.wait(200); await tapOn("#g_exp"); expect(await h1()).toBe("Expenses"); expect(await ph.run(() => nav.tab)).toBe("money");
    const v = (s: string) => ph.run((s: string) => (document.querySelector(s) as any).value, s), left = () => ph.run(() => [...document.querySelectorAll("#app .card:last-of-type .row b")].slice(-1)[0].textContent), g = `gig(nav.stack[0].id)`;
    expect(await ph.run(() => (document.querySelector("#x_drove") as any).checked)).toBe(true); expect(await v("#x_miles")).toBe("20"); expect(await js(`gigCost(${g})`)).toBe(4); expect(await js(`${g}.trip`)).toBe(undefined); await fine();
    await tapOn("#x_drove"); expect(await js(`JSON.stringify(${g}.trip)`)).toBe('{"drove":false}'); await tapOn("#x_drove"); expect(await js(`${g}.trip`)).toBe(undefined);
    await tapOn(".ichips .chip:nth-child(1)"); expect(await v("#x_name")).toBe("Parking"); await ph.page.fill("#x_amt", "12.50"); await tapOn("#sheet .sbtn"); expect(await js(`gigCost(${g})`)).toBe(16.5); expect(await left()).toBe(await js(`money(takeHome(${g})-16.5)`)); await fine();
    await tapOn(".opill"); expect(await ph.run(() => nav.tab)).toBe("gigs"); expect(await text("#g_exp")).toContain("−$16.50");
  });
  test("nobody said how they travel: it asks once, right there, and then every gig knows", async () => {
    await js(`delete D.settings.travel;openMoney("gigexp",D.gigs.find(g=>g.date<"2026-12-22").id)`); await ph.wait(150); await ph.page.selectOption("#x_travel", "drive"); await ph.wait(150);
    expect(await ph.run(() => [(document.querySelector("#x_drove") as any).checked, !!document.querySelector("#x_travel"), D.settings.travel])).toEqual([true, false, "drive"]);
  });
  test("gear: add it with a new bag, see it by type and by bag; an expense marked Gear lands on the gear list", async () => {
    await js(`tab("money")`); await tapOn("#w-side button:nth-child(3)"); expect(await text("#x_where")).toMatch(/Where it goes/); await fine();
    await js(`expForm()`); await ph.wait(350); await ph.page.fill("#x_name", "Bass Amp"); await ph.page.fill("#x_amt", "400"); await ph.page.selectOption("#x_cat", "gear"); await ph.wait(400);
    expect(await ph.run(() => [(document.querySelector("#gr_name") as any).value, (document.querySelector("#gr_price") as any).value])).toEqual(["Bass Amp", "400"]); await ph.page.selectOption("#gr_kind", "sound"); await ph.page.selectOption("#gr_bag", "__new"); await ph.page.fill("#gr_bagname", "Big suitcase"); await tapOn("#sheet .sbtn");
    expect(await ph.run(() => D.gear.slice(-1)[0])).toMatchObject({ name: "Bass Amp", kind: "sound", price: 400, bag: "Big Suitcase" });
    await js(`go("gear")`); await ph.wait(100); await fine(); await tapOn("#w-gear button:nth-child(3)"); expect(await ph.run(() => [...document.querySelectorAll("#app .sec")].map(e => e.firstChild!.textContent))).toEqual(["Big Suitcase", "Cable bucket", "Guitar case", "Pedal bag", "Not in a bag"]); await fine();
  });
  test("every Money page fits the smallest phone, full or empty, and none has a window", async () => {
    await ph.close(); ph = await Phone.open("iPhone SE");
    for (const empty of [false, true]) { await js(empty ? `D.gear=[];D.expenses=[];D.settings.travel="";D.settings.home="";D.settings.car=null` : drives);
      for (const p of [`tab("money");ui.moneySide="exp";render()`, `tab("money");go("month","2026-12")`, `tab("money");go("month","2025-01")`, `tab("money");go("gear")`, `tab("money");go("car")`, `tab("money");go("expcat","mkt")`, `tab("money");go("expcat","other")`, `openMoney("gigexp",D.gigs.find(g=>g.act!=="solo").id)`]) { await js(p); await ph.wait(70); await fine(); } }
  });
});
describe("tab bar and page width", () => {
  test("every page starts with the dark top, edge to edge; Next gig's times stay on one line, call time included", async () => {
    for (const device of ["iPhone SE", "iPhone 14"]) {
      ph = await Phone.open(device); const bad: string[] = [];
      for (const go of [...["home", "gigs", "people", "money", "more", "admin", "flyers", "marketing", "coach", "profile", "options", "settings"].map(t => `tab("${t}")`), `openGig(D.gigs[0].id)`, `openPeople("client",D.clients[0].id)`, `openPeople("band",D.bands[0].id)`]) {
        await ph.run((c: string) => { (window as any).eval(c); }, go); await ph.wait(60);
        const r = await ph.run(() => { const e = document.querySelectorAll("#app .nh"), b = e[0]?.getBoundingClientRect(); return { n: e.length, top: b && Math.round(b.top + scrollY), left: b && Math.round(b.left), right: b && Math.round(innerWidth - b.right) }; });
        if (JSON.stringify(r) !== JSON.stringify({ n: 1, top: 0, left: 0, right: 0 })) bad.push(go + JSON.stringify(r));
      }
      expect(bad).toEqual([]); expect(await ph.sideways()).toEqual({ wider: 0, scrolledX: 0, canPan: 0 });
      await ph.run(() => { D.gigs.forEach((g: any) => { g.call = "10:30"; g.loadIn = "10:15"; g.start = "11:30"; }); tab("home"); }); await ph.wait(60);
      expect(await ph.run(() => [...document.querySelectorAll(".ng-s .v.num")].filter(e => { const t = e.closest(".stat")!; return t.scrollWidth > t.clientWidth + 1 || e.clientHeight > 30; }).map(e => e.textContent))).toEqual([]);
      if (device === "iPhone SE") { expect(ph.errors).toEqual([]); await ph.close(); }
    }
  });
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

describe("v0.51: pick lists, the snake, split rules, flyers, Saved", () => {
  const js = (c: string) => ph.run((c: string) => (window as any).eval(c), c), text = (s: string) => ph.run((s: string) => document.querySelector(s)?.textContent || "", s);
  const tapOn = async (sel: string) => { await ph.done(sel); await ph.run((s: string) => document.querySelector(s)!.scrollIntoView({ block: "center" }), sel); await ph.wait(80); const b = await ph.box(sel); await ph.down([b.cx, b.cy]); await ph.wait(30); await ph.up(); await ph.wait(380); };
  test("a drop-down opens the app's own list on top, with what's picked ticked; a pick lands in the box, Cancel changes nothing", async () => {
    await js(`tab("profile")`); await tapOn("#s_terms"); expect(await text("#sheet .ov:last-child h2")).toBe("Usually due"); expect(await js(`document.querySelectorAll('.pk-o[aria-pressed="true"]').length`)).toBe(1); await fine();
    const was = await js(`val("s_terms")`); await tapOn("#sheet .shead .back"); expect(await js(`val("s_terms")`)).toBe(was); expect(await js(`layers().length`)).toBe(0);
    await tapOn("#s_terms"); await tapOn(".pk-o:last-of-type"); expect(await js(`val("s_terms")`)).not.toBe(was); expect(await js(`layers().length`)).toBe(0);
  });
  test("with the keyboard up in a pop-up, the list still opens at the bottom of the screen, over the pop-up", async () => {
    await js(`campForm()`); await ph.wait(350); await ph.run(() => (document.querySelector("#cp_name") as any).focus()); await ph.keyboard(true, "home"); await ph.wait(500);
    await ph.run(() => { const e = document.querySelector("#cp_kind")!; e.scrollIntoView({ block: "center" }); (e as any).click(); }); await ph.keyboard(false, "home"); await ph.wait(500);
    const r = await ph.run(() => { const b = document.querySelector(".pkov .sheet")!.getBoundingClientRect(); return [Math.round(innerHeight - b.bottom), document.activeElement!.id]; }); expect(r).toEqual([0, ""]);
    await tapOn(".pk-o:nth-child(4)"); expect(await js(`val("cp_kind")`)).toBe("never"); expect(await js(`$("#cp_quiet").hidden`)).toBe(true);
  });
  test("a long list has a Find box and shows 15 at a time", async () => {
    await js(`for(let i=0;i<30;i++)D.clients.push({id:"cz"+i,name:"Zed "+i,kind:"",contacts:[],notes:""});leadSheet();lsSeg(1)`); await ph.wait(350); await js(`pickOpen($("#ls_who"))`); await ph.wait(350);
    expect(await js(`document.querySelectorAll(".pk-o").length`)).toBe(15); await ph.page.fill("#pk_q", "zed 27"); expect(await js(`[...document.querySelectorAll(".pk-o")].map(e=>e.textContent).join()`)).toBe("Zed 27"); await tapOn(".pk-o"); expect(await js(`val("ls_who")`)).toBe("cz27");
  });
  test("a deep link runs a line around the card, then the box, and cleans up after itself or on the next redraw", async () => {
    await js(`goSpot("profile","#s_home")`); await ph.wait(200); expect(await js(`document.querySelectorAll(".snake").length`)).toBe(1); await ph.wait(1100); expect(await js(`document.querySelectorAll(".snake").length`)).toBe(2); await fine();
    const off = await ph.run(() => { const a = document.querySelector(".snake.last")!.getBoundingClientRect(), b = document.querySelector("#s_home")!.closest("label")!.getBoundingClientRect(); return Math.abs(a.top + 5 - b.top) + Math.abs(a.left + 5 - b.left); }); expect(off).toBeLessThan(2);
    await js(`render()`); expect(await js(`document.querySelectorAll(".snake,.spot").length`)).toBe(0); await js(`goSpot("profile","#s_home")`); await ph.wait(6600); expect(await js(`document.querySelectorAll(".snake,.spot").length`)).toBe(0);
  });
  test("a split rule: $100 or more to one of a duo is their pay (100 / 0), under it's a fee; typing one percent evens out the others", async () => {
    await js(`D.bands[0].lineups=[{id:"l1",name:"Duo",members:D.musicians.slice(0,2).map(m=>m.id)}];D.bands[0].rules=[];openPeople("band",D.bands[0].id);ruleForm(D.bands[0].id)`); await ph.wait(350); await tapOn("#rf_addsp");
    const type = async (v: string) => { await ph.page.fill("#rf_sp_a0", v); await ph.wait(60); }, pct = () => js(`[...document.querySelectorAll(".rf_p")].map(e=>e.value).join()`);
    await type("50"); expect(await js(`RF.rest`)).toBe("even"); expect(await text(".rf-n")).toMatch(/plus a share/); await type("500"); expect(await pct()).toBe("0,100"); expect(await text(".rf-n")).toMatch(/that's it/); await fine();
    await type("99"); expect(await js(`RF.rest`)).toBe("even"); await tapOn("#rf_seg button:nth-child(2)"); expect(await pct()).toBe("50,50"); await ph.page.fill(".rf_p", "70"); expect(await pct()).toBe("70,30");
    await js(`rfAdd("oth")`); await ph.wait(100); await tapOn("#rf_oth_w0"); await tapOn(".pk-o:last-of-type"); await ph.page.fill("#rf_oth_n0", "House Sound"); await ph.page.fill("#rf_oth_a0", "75"); expect(await text("#rf_sum")).toMatch(/\$75 to House Sound and \$99 to .* first, then the rest: .* 70%, .* 30%/i); await fine();
    await js(`rfSave()`); expect(await js(`JSON.stringify(Object.values(splitBy(D.bands[0],1174,D.bands[0].lineups[0].members)))`)).toBe("[75,799,300]"); expect(await js(`JSON.stringify(cleanData(JSON.parse(JSON.stringify(D))).bands[0].rules[0].top)`)).toContain("House Sound");
  });
  test("going back with a pick list open: the next one still opens", async () => {
    await js(`openGig(D.gigs[0].id)`); await ph.wait(300); await js(`campForm()`); await ph.wait(300); await js(`pickOpen($("#cp_kind"))`); await ph.wait(200); expect(await js(`layers().length`)).toBe(2); await js(`history.back()`); await ph.wait(400); expect(await js(`layers().length`)).toBe(0);
    await js(`tab("profile")`); await ph.wait(200); await tapOn("#s_terms"); expect(await js(`layers().length`)).toBe(1);
  });
  test("a saved percent rule: the ones you chose stay put, the evened-out ones move; a duo always balances", async () => {
    const edit = async (rest: number[], v: string) => { await js(`closeSheet();{const m=D.musicians.slice(0,${rest.length}).map(x=>x.id);D.bands[0].lineups=[{id:"l1",name:"All",members:m}];D.bands[0].rules=[{id:"r1",min:"",max:"",top:[],rest:Object.fromEntries(m.map((x,i)=>[x,${JSON.stringify(rest)}[i]]))}]}ruleForm(D.bands[0].id,"r1")`); await ph.wait(250); await ph.page.fill(".rf_p", v); return js(`[...document.querySelectorAll(".rf_p")].map(e=>e.value).join()`); };
    expect(await edit([50, 30, 20], "40")).toBe("40,30,20"); expect(await edit([34, 33, 33], "50")).toBe("50,25,25"); expect(await edit([70, 30], "60")).toBe("60,40");
  });
  test("a cancelled gig drops off a dates flyer; a Save that's turned down leaves Picky's tip alone", async () => {
    await js(`{const g=flyComing()[0];["2026-12-29","2026-12-30"].forEach((date,i)=>D.gigs.push({...g,id:"fx"+i,no:900+i,seriesId:"",calKey:"",date}))};flyNew("dates")`); await ph.wait(200); const f = `D.flyers.at(-1)`, n = await js(`flyDates(${f}).length`); expect(n).toBeGreaterThan(1); await js(`gig(flyDates(${f})[0].id).status="cancelled";render()`); expect(await js(`flyDates(${f}).length`)).toBe(n - 1); await fine();
    await js(`localStorage.setItem(TIPS_KEY,"{}");campForm()`); await ph.wait(200); await js(`campSave()`); expect(await js(`!!tipsOff()["g-mk-camp"]`)).toBe(false);
  });
  test("sound people first; Show musicians too adds the rest; the number never touches its $ or %", async () => {
    await js(`openPeople("band",D.bands[0].id);ruleForm(D.bands[0].id);rfAdd("oth")`); await ph.wait(350); const n = await js(`$("#rf_oth_w0").options.length`); await tapOn("#rf_all"); expect(await js(`$("#rf_oth_w0").options.length`)).toBeGreaterThan(n);
    const gap = () => ph.run(() => { const m = document.querySelector("#rf_oth .mi")!, i = m.querySelector("input")!, b = m.querySelector("b")!.getBoundingClientRect(), r = i.getBoundingClientRect(), c = getComputedStyle(i); return m.classList.contains("pc") ? b.left - (r.right - parseFloat(c.paddingRight)) : r.left + parseFloat(c.paddingLeft) - b.right; });
    expect(await gap()).toBeGreaterThan(5); await tapOn("#rf_oth .unit button:nth-child(2)"); expect(await gap()).toBeGreaterThan(5);
  });
  test("a flyer from a gig: drawn, kept, first on the page; every look and color fits; the gig stops asking for one", async () => {
    await js(`tab("flyers")`); const n = await js(`flyWant().length`); expect(n).toBeGreaterThan(0); await tapOn("#fl_need + .card .row"); await ph.wait(200); expect(await js(`flyWant().length`)).toBe(n - 1);
    const seen = () => ph.run(() => { const c = document.querySelector(".fl-big canvas") as HTMLCanvasElement, d = c.getContext("2d")!.getImageData(0, 0, 1080, 1350).data, s = new Set(); for (let i = 0; i < d.length; i += 4004) s.add(d[i] >> 4 << 8 | d[i + 1] >> 4 << 4 | d[i + 2] >> 4); return s.size; });
    for (const l of ["marquee", "stripes", "print", "plain"]) { await js(`flySet(D.flyers[0].id,"look","${l}",1)`); await ph.wait(120); expect(await seen()).toBeGreaterThan(2); } await fine();
    await ph.page.fill("#fl_act", "the long named seven piece brass band of willow creek"); await ph.wait(700); expect(await js(`JSON.parse(localStorage.getItem(KEY)).flyers[0].act`)).toMatch(/^The Long Named/);
    await js(`flyNew("dates")`); await ph.wait(200); expect(await js(`D.flyers[1].ids.length`)).toBeGreaterThan(0); await js(`tab("flyers")`); await ph.wait(200); expect(await text(".fl-last .t1")).toMatch(/next dates/); await fine();
  });
  test("Save leaves a Saved mark; a tap on it gives the exact time", async () => {
    await js(`tab("money");go("car")`); expect(await js(`document.querySelectorAll(".svd").length`)).toBe(0); await js(`carSave()`); await tapOn(".svd"); expect(await text(".svp")).toMatch(/^Last saved Tuesday, December 22, 2026 at /); await fine(); await tapOn(".svd"); expect(await js(`document.querySelectorAll(".svp").length`)).toBe(0);
  });
  test("doing what Picky's card says puts it away for good: a swipe each way for Next gig, opening Search for Search", async () => {
    await js(`D.settings.pickyBtn=false;D.settings.plays="leader";localStorage.setItem(TIPS_KEY,'{"g-home-1":1}');tab("home")`); await ph.wait(150); const at = () => js(`(document.querySelector(".gtip .tip")||{dataset:{}}).dataset.tip||""`); expect(await at()).toBe("g-home-next"); expect(await text(".gtip .tr-n")).toBe("1 more");
    await js(`homeStep(1)`); await ph.wait(400); expect(await at()).toBe("g-home-next"); await js(`homeStep(-1)`); await ph.wait(400); expect(await at()).toBe("g-home-find"); await js(`searchSheet()`); expect(await at()).toBe(""); await js(`closeSheet();tab("home")`); expect(await at()).toBe("");
  });
  test("the default campaign fits on the smallest phone with nothing under Save", async () => {
    await ph.close(); ph = await Phone.open("iPhone SE"); await js(`tab("marketing");campDefForm()`); await ph.wait(450);
    expect(await ph.run(() => { const s = document.querySelector("#sheet .sheet")!, m = document.querySelector(".offm")!.getBoundingClientRect(), b = document.querySelector("#sheet .sbtn")!.getBoundingClientRect(); return [s.scrollHeight - s.clientHeight < 2, b.top - m.bottom > 8]; })).toEqual([true, true]);
  });
});
