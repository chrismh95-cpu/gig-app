// The app as it ships since v0.58, at the plain address with nothing picked: the Frankenstein's pages with Your call's Home.
// rival-f.test.ts and rival-b.test.ts go through each version's own pages. This file is about the two together, about someone
// arriving from v0.57 with their own data, and about what must never show outside a locked preview.
// Real touches on the pretend phone. Every test also checks: no page errors, nothing wider than the screen, no box that scrolls on its own.
import { afterAll, afterEach, beforeAll, expect, test } from "vitest";
import { Phone, startAll, stopAll } from "./phone";
Phone.picks = null;   // nothing picked: exactly what a phone gets
declare const tab: any, nav: any, VG: any; declare let D: any;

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
const text = (sel = "#app") => ph.run((s: string) => (document.querySelector(s) as HTMLElement)?.innerText || "", sel);
async function sound(where: string) {
  expect(ph.errors, where).toEqual([]);
  expect(await ph.sideways(), where + ": sideways").toEqual({ canPan: 0, scrolledX: 0, wider: 0 });
  expect(await ph.run(() => [...document.querySelectorAll("#app *")].filter(e => /auto|scroll/.test(getComputedStyle(e).overflowY) && e.scrollHeight > e.clientHeight + 1).length), where + ": a box that scrolls").toBe(0);
}
// One of the four made-up people as the phone's own data, the way someone's real gigs would be there.
async function as(who: string, device = "iPhone 14") {
  ph = await Phone.open(device);
  await js(`localStorage.setItem("gig-app-data", JSON.stringify(PERSONAS.find(p => p.id === "${who}").make()))`);
  await ph.page.reload(); await ph.page.waitForFunction(() => !!document.querySelector("#app")?.innerHTML); await ph.wait(250);
}
const PAGES = [...["home", "gigs", "people", "money", "more", "admin", "track", "options", "settings", "profile", "coach", "marketing", "flyers"].map(t => `tab("${t}")`),
  `openGig((D.gigs.find(g => g.date >= today()) || D.gigs[0]).id)`, `openGig([...D.gigs].reverse().find(g => g.date < today()).id)`, `openPeople("client", D.clients[0].id)`,
  `openPeople("venue", D.venues[0].id)`, `tab("gigs"); gigForm()`, `closeSheet(); tab("money"); go("month", today().slice(0, 7))`];
// Anything that belongs to a preview; and Picky: his card or his pick on the page (`his`), a walkthrough that's running (`tour`).
const strays = () => ph.run(() => ({
  preview: [...document.querySelectorAll(".vbar,#dv_door,.dv-as,.dv-o")].length,
  his: [...document.querySelectorAll("#app .gtip,#app .pkbtn")].filter(e => e.getClientRects().length).length,
  tour: [...document.querySelectorAll("#tour,.tring")].filter(e => e.getClientRects().length).length,
}));

// Words too close in brightness to the flat color right behind them (3 to 1; 2.5 for bold words). Behind a picture or a gradient it can't be told.
const hard = () => ph.run(() => {
  const px = (s: string) => (s.match(/[\d.]+/g) || []).map(Number).map((v, i) => s.startsWith("color(") && i < 3 ? v * 255 : v), lum = (c: number[]) => { const f = c.slice(0, 3).map(v => (v /= 255) <= .03928 ? v / 12.92 : ((v + .055) / 1.055) ** 2.4); return .2126 * f[0] + .7152 * f[1] + .0722 * f[2]; };
  const probe = document.createElement("i"); probe.style.cssText = "position:fixed;background:var(--bg)"; document.body.appendChild(probe); const page = px(getComputedStyle(probe).backgroundColor); probe.remove();
  const out: string[] = [], T = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT);
  while (T.nextNode()) { const e = T.currentNode.parentElement!, t = T.currentNode.textContent!.trim(); if (!t || !e.getClientRects().length || e.closest("nav,.nh,script,style,option,svg,:disabled,.paper,.setl,#print")) continue; const cs = getComputedStyle(e), c = px(cs.color); if (c.length === 4 && c[3] < .2) continue; if (cs.webkitBackgroundClip === "text" || cs.visibility === "hidden" || +cs.opacity < .2) continue;
    let b: Element | null = e, bg: number[] | null = null, pic = false; for (; b; b = b.parentElement) { const s = getComputedStyle(b); if (s.backgroundImage !== "none") { pic = true; break; } const k = px(s.backgroundColor); if (k.length === 3 || k[3] > .9) { bg = k; break; } } if (pic) continue; if (!bg || b === document.body || b === document.documentElement) bg = page;
    const x = lum(c), y = lum(bg), r = (Math.max(x, y) + .05) / (Math.min(x, y) + .05); if (r < (+cs.fontWeight >= 600 ? 2.5 : 3)) out.push(`"${t.slice(0, 28)}" ${r.toFixed(1)} .${String(e.className).slice(0, 30)}`); }
  return [...new Set(out)].slice(0, 5);
});

test("the real app is called Gig App on the Home Screen (only a locked preview says Gig Preview)", async () => {
  ph = await Phone.open(); expect(await js(`document.querySelector('meta[name="apple-mobile-web-app-title"]').content`)).toBe("Gig App");
  const m = await js<any>(`fetch(document.querySelector('link[rel="manifest"]').href).then(r => r.json())`); expect([m.name, m.short_name]).toEqual(["Gig App", "Gig App"]);
});

test("what ships: the Frankenstein everywhere but Home, which is Your call's, on its own plain storage; nothing from the previews anywhere", async () => {
  for (const who of ["D", "B", "C"]) {
    await ph?.close(); await as(who);
    expect(await js(`[PREVIEW, SLOT, DV_ON, !!VIEWS.dev, vBarsOn(), mc_may(), mc_btn(), ownKey("gig-app-data"), lookNow(), document.documentElement.dataset.look || "", vWorld(), Object.keys(VAREAS).map(a => a + ":" + vPick(a)).join(" ")]`))
      .toEqual(["", "", false, false, false, false, "", "gig-app-data", null, "", "f", "setup:f nav:f home:b gigs:f gig:f add:f import:f needs:f people:f money:f more:f"]);
    for (const p of PAGES) {
      if (await js(`(() => { try { ${p}; return 0 } catch (e) { return String(e) } })()`)) continue;   // this person has no such gig or place
      await ph.wait(160); expect([who, p, await strays()]).toEqual([who, p, { preview: 0, his: 1, tour: 0 }]);   // Picky's there on every page: one card, or the pick at the top
      expect([who, p, (await text("#app")).trim().length > 20]).toEqual([who, p, true]); await sound(`${who}: ${p}`);
    }
    await js(`closeSheet(); tab("more")`); await ph.wait(150); expect(await text("#app")).toMatch(new RegExp(`Gig App · draft ${await js("VERSION")}$`));
    expect(await js(`Object.keys(localStorage).filter(k => k.startsWith("preview-")).length`)).toBe(0);
  }
}, 240000);

test("Picky is back: a card or the pick on every page, his menu, his card in Options, his switch in What I track; off means nothing of his is left", async () => {
  ph = await Phone.open(); await js(`D.settings.pickyBtn = false; D.settings.pickyOff = false; D.settings.plays = "leader"; save(); render()`); await ph.wait(150);
  const card = () => js(`(document.querySelector("#app .gtip .tip") || { dataset: {} }).dataset.tip || ""`), picks = () => js(`[...document.querySelectorAll("#app .pkbtn")].filter(e => e.getClientRects().length).length`);
  // Home: one of the basics, right under the Next gig card. No Dismiss on it. Doing it by hand (a swipe on the card) puts it away.
  expect([await card(), await picks()]).toEqual(["h-next", 0]); expect(await js(`[...document.querySelectorAll("#app .gtip button")].map(b => b.textContent)`)).toEqual(["Show me", "Not now"]);
  expect(await js(`document.querySelector("#app .gtip").previousElementSibling.matches(".nclip")`)).toBe(true); await sound("Home with his card");
  // The next card doesn't pop in on the spot (it would land above the card under your finger): the pick shows, and the card you're swiping stays where it was.
  const top = () => js(`Math.round(document.querySelector("#hsw").getBoundingClientRect().top + scrollY)`), was = await top();
  const y = (await ph.box("#hsw")).y + 60; await ph.swipe(330, y, 60, y); await ph.wait(500); await ph.swipe(60, y, 330, y); await ph.wait(500); expect([await card(), await picks(), await top()]).toEqual(["", 1, was]); expect(await js(`!!JSON.parse(localStorage.getItem(TIPS_KEY))["h-next"]`)).toBe(true);
  await js(`tab("gigs");tab("home")`); await ph.wait(200); expect(await card()).toBe("h-find");   // back on Home: the next one
  // Money: who owes you. Got paid, then how they paid, by hand: that card is done, and so is Home's "Just played" one. (His card sits between the heading and the list.)
  await js(`tab("money")`); await ph.wait(200); expect(await card()).toBe("m-owes"); await tap("#owes~.card .ow-go"); expect(await js(`!!document.querySelector("#sheet .rb-how")`)).toBe(true); await tap("#sheet .rb-how button", "Cash"); await ph.wait(300);
  expect([await card(), await picks()]).toEqual(["", 1]); expect(await js(`(o => [!!o["m-owes"], !!o["h-just"]])(JSON.parse(localStorage.getItem(TIPS_KEY)))`)).toEqual([true, true]);
  // Just the pick: on every page, and his menu behind it.
  await js(`D.settings.pickyBtn = true; save(); tab("gigs")`); await ph.wait(200); expect([await card(), await picks()]).toEqual(["", 1]); await tap("#app .pkbtn");
  expect(await text("#sheet")).toMatch(/Show me around this page[\s\S]*Or just one thing[\s\S]*Tour the whole app[\s\S]*Picky's options/i); await tap("#sheet .lnk", "Picky's options"); await ph.wait(700);
  expect(await js(`nav.tab`)).toBe("options"); expect(await js(`[!!document.querySelector("#o_picky+.card").getClientRects().length, !!document.querySelector("#o_picky+.card #s_plays")]`)).toEqual([true, true]);
  expect(await text("#o_picky+.card")).toMatch(/Show me around[\s\S]*Just the button[\s\S]*Off[\s\S]*Tour the whole app[\s\S]*Quick look[\s\S]*You play/i); await sound("Options");
  await js(`tab("more")`); await ph.wait(150); expect(await text(".mt-options")).toMatch(/Picky/);
  // His switch in What I track: off, and there's no card, no pick and no walkthrough anywhere. On, and he's back.
  await js(`tab("track")`); await ph.wait(200); expect(await picks()).toBe(1); await js(`document.querySelector("#tr_picky").scrollIntoView({ block: "center" })`); await tap("#tr_picky .switch"); expect(await js(`D.settings.pickyOff`)).toBe(true);
  for (const p of PAGES) { await js(`closeSheet(); ${p}`); await ph.wait(120); expect([p, await strays()]).toEqual([p, { preview: 0, his: 0, tour: 0 }]); }
  await js(`closeSheet(); tab("track")`); await ph.wait(200); await js(`document.querySelector("#tr_picky").scrollIntoView({ block: "center" })`); await tap("#tr_picky .switch"); expect(await js(`D.settings.pickyOff`)).toBe(false); await js(`tab("gigs")`); await ph.wait(150); expect(await picks()).toBe(1); await sound("Picky");
}, 90000);

test("Home's parts lead to the Frankenstein's pages, and every way back works", async () => {
  await as("D"); const at = () => js(`[nav.tab, nav.stack.map(s => s.view).join()].join("|")`), home = async () => { await tap('#tabs button[data-t="home"]'); expect(await at()).toBe("home|"); };
  expect(await js(`[...document.querySelectorAll("#app .rb-s")].map(e => e.dataset.s).join()`)).toBe("just,owed,up,needs,quiet,month"); expect(await text(".rb-ng")).toMatch(/^Tonight/);
  // Who owes you: the rest are in Money, where the same people lead the page.
  const owed = await text('.rb-s[data-s="owed"]'); await tap(".rb-s .row.more", "Go to Money"); expect(await at()).toBe("money|");
  const m = await text("#app"); for (const name of owed.split("\n").filter((l, i, a) => /late|ago/.test(a[i + 1] || "")).slice(0, 2)) expect(m).toContain(name);
  expect(await ph.run(() => { const r = document.querySelector("#owes")!.getBoundingClientRect(); return r.top >= 0 && r.bottom <= innerHeight; })).toBe(true); await sound("money from Home");
  await home();
  // Coming up: the cards open the gig's own page in Gigs, the button goes to Gigs.
  await tap('.rb-s[data-s="up"] .tl-i'); expect(await at()).toBe("gigs|gig"); expect(await js(`!!document.querySelector("#hsw")`)).toBe(true); await sound("a gig from Home");
  await home(); await tap(".gomore", "Go to Gigs"); expect(await at()).toBe("gigs|"); await home();
  // Needs you: Go to opens the gig it's about.
  await tap('.rb-s[data-s="needs"] .btn', "Go to"); expect(await at()).toBe("gigs|gig"); await home();
  // Been a while: a name opens that client, the rest are in People.
  await tap('.rb-s[data-s="quiet"] .row-in'); expect(await at()).toBe("people|client"); await sound("a client from Home"); await home();
  await tap('.rb-s[data-s="quiet"] .row.more'); expect(await at()).toBe("people|"); expect(await js(`ui.people`)).toBe("clients"); await home();
  // Say hi and Nudge hand the words to the phone and send nothing themselves.
  await js(`window.__went = []; window.handOff = (kind, to, text) => { __went.push([kind, !!text]); }`); const paid = () => js(`JSON.stringify(D.gigs.map(g => [g.status, g.payments, g.invoice]))`), before = await paid();   // a nudge is remembered on the gig; nothing about being paid moves
  await tap('.rb-s[data-s="quiet"] .btn', "Say hi"); await ph.wait(200); await tap('.rb-s[data-s="owed"] .btn2', "Nudge"); await ph.wait(200);
  expect(await js(`__went`)).toEqual([["sms", true], ["sms", true]]); expect(await paid()).toBe(before);
  // The Next gig card: its button and its top both go to the gig.
  await home(); await tap(".rb-ng .btn", "Go to gig"); expect(await at()).toBe("gigs|gig"); await home(); await tap(".rb-ng .mq"); expect(await at()).toBe("gigs|gig"); await sound("next gig");
}, 120000);

test("Home's Next gig card swipes with the Frankenstein underneath: four fast ones, back again, a swipe from a button, and it never opens a gig", async () => {
  for (const device of ["iPhone 14", "iPhone SE"]) {
    await ph?.close(); await as("D", device); await ph.wait(100);
    const cur = () => ph.run(() => { const t = "2026-12-22", l = D.gigs.filter((g: any) => g.status !== "cancelled" && VG().includes(g)).sort((a: any, b: any) => (a.date + (a.start || "")).localeCompare(b.date + (b.start || ""))), id = (document.querySelector("#hsw .ngig") as HTMLElement).dataset.id; return l.findIndex((g: any) => g.id === id) - l.findIndex((g: any) => g.date >= t && ["booked", "invoiced", "paid"].includes(g.status)); });
    const y = (await ph.box("#hsw")).y + 60, R = device === "iPhone SE" ? 290 : 330; expect(await cur()).toBe(0);
    for (let i = 0; i < 4; i++) { await ph.swipe(R, y, 60, y); await ph.wait(40); } await ph.wait(700); expect(await cur()).toBe(4); expect(await ph.run(() => getComputedStyle(document.querySelector("#hsw")!).transform)).toBe("none"); await sound(device + " later");
    for (let i = 0; i < 6; i++) { await ph.swipe(60, y, R, y); await ph.wait(40); } await ph.wait(700); expect(await cur()).toBe(-2); await sound(device + " earlier");
    expect(await ph.run(() => [nav.tab, nav.stack.length, scrollY])).toEqual(["home", 0, 0]);
    await ph.run(() => { tab("gigs"); tab("home"); }); await ph.wait(200); expect(await cur()).toBe(0);
    await ph.run(() => document.querySelector("#hsw .btns .btn")!.scrollIntoView({ block: "center" })); await ph.wait(150);   // on a small phone the card's buttons start out behind the taskbar
    const b = await ph.box("#hsw .btns .btn"); await ph.swipe(b.cx + 30, b.cy, 30, b.cy); await ph.wait(700); expect(await cur()).toBe(1); expect(await ph.run(() => nav.stack.length)).toBe(0); await sound(device + " from a button");
  }
}, 120000);

test("last night's gig is paid in two taps from Home, the gig's own page agrees, and Undo takes back only that", async () => {
  await as("D"); const id = await js<string>(`(document.querySelector(".rb-just button").getAttribute("onclick").match(/'([^']+)'/) || [])[1]`);
  const g = () => js(`(g => [g.status, paidTotal(g), (g.payments || []).map(p => p.method).join()])(gig("${id}"))`), was = await js<number>(`gig("${id}").pay`), others = () => js(`JSON.stringify(D.gigs.filter(g => g.id !== "${id}"))`), rest = await others();
  expect(await g()).toEqual(["booked", 0, ""]);
  await tap(".rb-just .btn", "Got paid"); await tap(".rb-how button", "Cash"); expect(await g()).toEqual(["paid", was, "Cash"]); await sound("paid from Home");
  await tap(".rb-undo .btn2"); expect(await g()).toEqual(["booked", 0, ""]); expect(await others()).toBe(rest);
  await tap(".rb-just .btn", "Got paid"); await tap(".rb-how button", "Venmo"); expect(await g()).toEqual(["paid", was, "Venmo"]);
  await js(`openGig("${id}")`); await ph.wait(250); expect(await js(`[...document.querySelectorAll(".stbar button")].filter(b => b.classList.contains("on") || b.getAttribute("aria-pressed") === "true").map(b => b.textContent.trim()).join()`)).toMatch(/Paid/); await sound("the gig's page");
  await tap('#tabs button[data-t="home"]'); expect(await js(`!!document.querySelector(".rb-just")`)).toBe(false); expect(await others()).toBe(rest); await sound("Home after");
}, 90000);

test("Who owes you, on Money and on Home: swipe a row left and Got paid grows over it; a short one springs back, far enough asks how they paid, and the page never switches acts or moves sideways", async () => {
  ph = await Phone.open(); const owing = () => js<number>(`VG().filter(g => owed(g) > 0).length`), pops = () => js<number>(`layers().length`), was = await owing();
  for (const where of ["money", "home"]) {
    await js(`closeSheet();tab("${where}")`); await ph.wait(250); const ids = await js<string[]>(`[...document.querySelectorAll("#owes + .card .ow")].map(e => e.dataset.id)`); expect(ids.length, where).toBeGreaterThan(1);
    const row = async (id: string) => { await js(`document.querySelector('#owes + .card [data-id="${id}"]').scrollIntoView({ block: "center" })`); await ph.wait(150); return ph.box(`#owes + .card [data-id="${id}"]`); };
    const strip = (id: string) => js<[number, string, string]>(`(x => [x.offsetWidth, x.textContent.trim(), [...x.parentElement.classList].filter(c => c === "go" || c === "sure").join(" ")])(document.querySelector('#owes + .card [data-id="${id}"] .ow-x'))`);
    let b = await row(ids[0]); expect(await strip(ids[0])).toEqual([0, "Got paid", ""]);
    // A short one: the strip follows the finger, says what it is, and springs back. Nothing opens.
    await ph.down([330, b.cy]); for (const x of [320, 300, 280]) { await ph.move([x, b.cy]); await ph.wait(16); } expect(await strip(ids[0])).toEqual([50, "Got paid", "go"]); await ph.up(); await ph.wait(350); expect(await strip(ids[0])).toEqual([0, "Got paid", ""]); expect(await pops()).toBe(0);
    // Far enough it says so; the phone taking the touch away (a call coming in) does nothing.
    await ph.down([330, b.cy]); for (const x of [300, 250, 200]) { await ph.move([x, b.cy]); await ph.wait(16); } expect(await strip(ids[0])).toEqual([130, "Let go: got paid", "go sure"]); await ph.cancel(); await ph.wait(350); expect(await strip(ids[0])).toEqual([0, "Got paid", ""]); expect(await pops()).toBe(0);
    // Let go far enough: the same question the button asks, once. Leaving it writes nothing down.
    await ph.swipe(330, b.cy, 120, b.cy, 6, 8); await ph.wait(450); expect([await pops(), await js(`!!document.querySelector(".rb-how")`), await text("#sheet")], where).toEqual([1, true, expect.stringMatching(/How did they pay\?/)]); expect((await strip(ids[0]))[0]).toBe(0);
    expect(await js(`ui.moneyAct || "all"`)).toBe("all"); await tap("#sheet .shtop .back"); expect(await pops()).toBe(0); expect(await owing()).toBe(was); await sound(where + ", after the question");
    // Starting on the Got paid button itself is still a swipe, never also a tap: one question, not two.
    b = await row(ids[1]); const g = await ph.box(`#owes + .card [data-id="${ids[1]}"] .ow-go`); await ph.swipe(g.cx, g.cy, g.cx - 220, g.cy, 6, 8); await ph.wait(450); expect(await pops()).toBe(1);
    // One tap on Cash and it's written down, with the Undo it always has.
    await tap(".rb-how button", "Cash"); expect(await owing()).toBe(was - 1); expect(await js(`gig("${ids[1]}").status`)).toBe("paid"); await tap(".rb-undo .btn2"); expect(await owing()).toBe(was); expect(await js(`gig("${ids[1]}").status`)).not.toBe("paid");
    // Up and down on a row is ordinary scrolling.
    b = await row(ids[0]); const y0 = await js<number>(`scrollY`); await ph.swipe(200, b.cy, 204, b.cy - 140, 6, 10); await ph.wait(300); expect(await js<number>(`scrollY`), where).toBeGreaterThan(y0); expect(await pops()).toBe(0); await sound(where + ", scrolled");
  }
  // Money with more than one act: a swipe on a row never switches the act; the buttons do, and so does a swipe anywhere else on the page.
  await js(`tab("money")`); await ph.wait(250); expect(await js(`document.querySelectorAll("#w-money button").length`)).toBeGreaterThan(2); expect(await js(`ui.moneyAct`)).toBe("all");
  await js(`document.querySelector(".rb-first").scrollIntoView({ block: "center" })`); await ph.wait(150); const m = await ph.box(".rb-first"); await ph.swipe(300, m.cy, 80, m.cy, 6, 8); await ph.wait(500); expect(await js(`ui.moneyAct`)).not.toBe("all"); await sound("Money, the next act");
}, 120000);

test("a brand-new phone: setup offers signing in, three questions later the first gig lands on Home's card", async () => {
  ph = await Phone.open("iPhone 14", true);
  expect(await text("#wiz")).toContain("What do you do?"); expect(await text("#wiz")).toContain("I already have an account"); expect(await strays()).toMatchObject({ preview: 0, tour: 0 });
  await tap("#wiz .opt", "I play on my own"); await ph.wait(300);
  expect(await text("#wiz")).toContain("What should we call you?"); await tap("#su_name"); await ph.page.keyboard.type("wren"); await ph.page.keyboard.press("Enter"); await ph.wait(400);
  expect(await text("#wiz")).toContain("Where are your gigs now?"); await tap("#wiz .opt", "In my texts"); await ph.wait(300);
  expect(await text("#wiz")).toContain("Want me to show you around?"); expect(await text("#wiz")).toMatch(/tap the little pick at the top/); await tap("#wiz .opt", "I'll find my own way"); await ph.wait(300);   // Picky's offer: the tours have their own test below
  await ph.wait(400); expect(await js(`[D.settings.name, D.setup.done, nav.tab, layers().length, D.gigs.length]`)).toEqual(["Wren", "2026-12-22", "home", 1, 0]);
  await tap("#fk_say_note"); await ph.page.keyboard.type("Blue Heron this Saturday 7 to 10, 250"); await ph.wait(300); await ph.done("#sheet .sbtn"); await tap("#sheet .sbtn"); await ph.wait(400);
  expect(await js(`nav.tab + ":" + nav.stack.length + ":" + D.gigs.length`)).toBe("home:0:1"); expect(await text(".rb-ng")).toMatch(/Blue Heron/); expect(await text(".rb-ng")).toMatch(/\$250/);
  expect(await strays()).toEqual({ preview: 0, his: 1, tour: 0 }); await sound("first gig");   // and Picky's there from the first gig on
}, 90000);

test("the startup's last question: the whole tour or the quick look starts on Home; switched off in What I track, it isn't asked", async () => {
  for (const [pick, kind] of [["Tour the whole app", "full"], ["A quick look", "quick"]]) {
    await ph?.close(); ph = await Phone.open("iPhone SE", true); await tap("#wiz .opt", "I play on my own"); await ph.wait(300); await tap("#su_name"); await ph.page.keyboard.type("wren"); await ph.page.keyboard.press("Enter"); await ph.wait(400);
    await tap("#wiz .opt", "In my texts"); await ph.wait(300); await tap("#wiz .opt", pick); await ph.wait(700);
    expect(await js(`[!!document.querySelector("#wiz"), nav.tab, TOUR && TOUR.kind, layers().length, !!D.setup.done]`)).toEqual([false, "home", kind, 0, true]); expect(await text("#tour")).toMatch(/taskbar/); expect((await strays()).tour).toBeGreaterThan(0); await sound("the tour after setup");
  }
  await ph.close(); ph = await Phone.open("iPhone SE", true); await js(`D.settings.pickyOff = true`); await tap("#wiz .opt", "I play on my own"); await ph.wait(300); await tap("#su_name"); await ph.page.keyboard.type("wren"); await ph.page.keyboard.press("Enter"); await ph.wait(400);
  await tap("#wiz .opt", "In my texts"); await ph.wait(700); expect(await js(`[!!document.querySelector("#wiz"), nav.tab, !!TOUR, !!D.setup.done]`)).toEqual([false, "home", false, true]);
}, 90000);

test("a new version arrives: it starts over on the page you were on, and waits while you're in the middle of something", async () => {
  await as("D"); const id = await js<string>(`D.gigs.find(g => g.date >= today()).id`);
  // Every kind of page there is, the Frankenstein's included: after the update you're where you were.
  for (const [go, want] of [[`openGig("${id}")`, "gigs|gig"], [`tab("money")`, "money|"], [`tab("track")`, "track|"], [`tab("admin")`, "admin|"], [`openPeople("client", D.clients[0].id)`, "people|client"]] as [string, string][]) {
    await js(`tab("home"); ${go}`); await ph.wait(200); await Promise.all([ph.page.waitForNavigation(), js(`void setTimeout(() => updReady(true), 0)`)]); await ph.page.waitForFunction(() => !!document.querySelector("#app")?.innerHTML); await ph.wait(300);
    expect([go, await js(`nav.tab + "|" + nav.stack.map(s => s.view).join()`), await js(`!!document.querySelector("#upd")`)]).toEqual([go, want, false]); await sound("after an update on " + want);
  }
  // In the middle of something: the say-it box with words in it, the how-were-you-paid buttons, an Undo that's still offered. It waits with a button instead.
  const waits = async (what: string, open: string) => {
    await js(`tab("home")`); await ph.wait(150); await js(open); await ph.wait(400); await js(`window.__mine = 1; updReady(true)`); await ph.wait(400);
    expect([what, await js(`window.__mine`), await js(`!!document.querySelector("#upd")`)]).toEqual([what, 1, true]); await js(`closeSheet(); document.querySelector("#upd")?.remove(); UPD = false`); await ph.wait(100);
  };
  await waits("a gig being said", `gigForm(); document.querySelector("#fk_say_note").value = "Blue Heron Saturday"`);
  await waits("how were you paid", `document.querySelector(".rb-just .btn").click()`);
  await waits("an Undo that's still on offer", `document.querySelector(".rb-just .btn").click(); [...document.querySelectorAll(".rb-how button")].find(b => b.textContent === "Cash").click()`);
  expect(await js(`!!document.querySelector(".rb-undo")`)).toBe(true); await js(`rb_undoDo()`); await ph.wait(200);
  await waits("the tidy-up", `D.gigs.slice(0, 3).forEach(g => { g.needsInfo = true; delete g.clientId; }); save(); batchFill()`);
}, 180000);

test("someone who picked Drummer Mode back when both modes showed everything keeps everything; picking it now makes the app simpler, and one tap brings it all back", async () => {
  // A phone from v0.57: the pick is saved, and so far it changed nothing.
  ph = await Phone.open(); await js(`D.settings.level = "simple"; delete D.settings.modeV; delete D.settings.tiersOff; delete D.settings.off; delete D.settings.on; D.settings.sample = false; store(JSON.stringify(D)); location.reload()`);
  await ph.page.waitForFunction(() => !!document.querySelector("#app")?.innerHTML); await ph.wait(300);
  const count = `[D.gigs.length, D.clients.length, D.bands.length, D.venues.length, (D.expenses || []).length]`, n = await js<number[]>(count);
  expect(await js(`[D.settings.level, D.settings.modeV, !!D.settings.tiersOff]`)).toEqual(["advanced", 1, false]);
  await js(`tab("people")`); await ph.wait(200); expect(await text("#app")).toMatch(/Venues[\s\S]*Bands/); await js(`tab("money")`); await ph.wait(200); expect(await text("#app")).toMatch(/Expenses/);
  // Picked now, in What I track, it's the simpler app, and it stays picked.
  await js(`tab("track")`); await ph.wait(200); await tap("#app button", "Drummer Mode"); await ph.wait(300); expect(await js(`D.settings.level`)).toBe("simple");
  await ph.page.reload(); await ph.page.waitForFunction(() => !!document.querySelector("#app")?.innerHTML); await ph.wait(300); expect(await js(`[D.settings.level, !!D.settings.tiersOff]`)).toEqual(["simple", true]);
  await js(`tab("people")`); await ph.wait(200); expect(await text("#app")).not.toMatch(/Bands/);
  for (const p of PAGES) { if (await js(`(() => { try { ${p}; return 0 } catch (e) { return String(e) } })()`)) continue; await ph.wait(140); await sound("Drummer Mode: " + p); }
  await js(`closeSheet(); tab("track")`); await ph.wait(200); await tap("#app button", "Manager Mode"); await ph.wait(300);
  expect(await js(`D.settings.level`)).toBe("advanced"); expect(await js(count)).toEqual(n);
  await js(`tab("people")`); await ph.wait(200); expect(await text("#app")).toMatch(/Bands/); await sound("back to everything");
}, 120000);

test("gigs from a calendar: one paid on Home isn't paid a second time by the tidy-up, a weekly gig's new date starts from the last one, and a question that's switched off changes nothing", async () => {
  await as("D"); const gigOf = (id: string) => js<any>(`(g => g && ({ pays: (g.payments || []).length, got: paidTotal(g), pay: +g.pay || 0, st: g.status, wait: !!g.needsInfo, v: g.venueId, c: g.clientId, act: g.act }))(gig("${id}"))`);
  const fresh = (id: string, title: string, day: number, x = "") => `D.gigs.push({ id: "${id}", title: "${title}", date: addD(today(), ${day}), start: "19:00", end: "22:00", clientId: "", venueId: "", roomId: "", loadIn: "", act: "solo", lineupId: "", status: "booked", notes: "", payments: [], payouts: [], invoice: null, needsInfo: true, calKey: "${id}"${x} });`;
  const line = (title: string) => js<number>(`FK_P.gr.findIndex(l => l[0].title === "${title}")`), put = (sel: string, v: string) => js(`(e => { e.value = "${v}"; e.dispatchEvent(new Event("input", { bubbles: true })); })(document.querySelector("${sel}"))`);
  // 1. Last night's gig came in from the calendar and still waits to be tidied up. Got paid on Home, then the tidy-up.
  await js(fresh("g_t1", "Harbor House", -1) + "save()"); await js(`rb_paid("g_t1")`); await ph.wait(350); await put("#rb_amt", "300"); await tap(".rb-how button", "Cash");
  expect(await gigOf("g_t1")).toMatchObject({ pays: 1, got: 300, st: "paid", wait: true });
  await js(`rb_undoEnd(); batchFill()`); await ph.wait(400); let i = await line("Harbor House"); expect(await js(`document.querySelector("#fk_pp_${i}").value`)).toBe("300");
  await tap("#sheet .sbtn"); await ph.wait(300); if (await js(`!!document.querySelector("#ask")`)) { await tap("#ask button", "All paid"); await ph.wait(400); }
  expect(await gigOf("g_t1")).toMatchObject({ pays: 1, got: 300, pay: 300, st: "paid", wait: false }); await sound("paid once");
  // 2. A weekly gig you filled in before: its next date opens with that client and that pay, not an empty box that saves as $0.
  await js(`closeSheet(); D.gigs.push({ id: "g_w0", title: "Tidewater Tuesdays", date: addD(today(), -7), start: "18:00", end: "21:00", clientId: D.clients[0].id, venueId: "", roomId: "", loadIn: "", act: "solo", lineupId: "", status: "booked", notes: "", pay: 175, payments: [], payouts: [], invoice: null }); ` + fresh("g_w1", "Tidewater Tuesdays", 7) + "save(); batchFill()"); await ph.wait(400);
  i = await line("Tidewater Tuesdays"); expect(await js(`[document.querySelector("#fk_pp_${i}").value, document.querySelector("#fk_pc_${i}").value === D.clients[0].id]`)).toEqual(["175", true]);
  await tap("#sheet .sbtn"); await ph.wait(300); if (await js(`!!document.querySelector("#ask")`)) { await tap("#ask button", "Some still owe me"); await ph.wait(400); }
  expect(await gigOf("g_w1")).toMatchObject({ pay: 175, wait: false }); expect((await gigOf("g_w1")).c).toBe(await js(`D.clients[0].id`));
  // 3. Venues switched off: the details pop-up doesn't ask where, so Save leaves each gig's own place alone.
  const [v1, v2] = await js<string[]>(`D.venues.slice(0, 2).map(v => v.id)`); expect(v1 && v2 && v1 !== v2).toBeTruthy();
  await js(`closeSheet(); rb_put("venues", false); ` + fresh("g_h1", "Lakeside Sessions", -10, `, venueId: "${v1}"`).replace(`venueId: "", roomId`, `roomId`) + fresh("g_h2", "Lakeside Sessions", -17, `, venueId: "${v2}"`).replace(`venueId: "", roomId`, `roomId`) + "save(); batchFill()"); await ph.wait(400);
  i = await line("Lakeside Sessions"); expect(i).toBeGreaterThanOrEqual(0); const both = await js<number>(`FK_P.gr[${i}].length`);
  await js(`fk_pileOdd(${i})`); await ph.wait(400); expect(await js(`getComputedStyle(document.querySelector("#b_venue").closest(".f")).display`)).toBe("none");
  await put("#b_pay", "120"); await tap("#b_save"); await ph.wait(500); if (await js(`!!document.querySelector("#ask")`)) { await tap("#ask button"); await ph.wait(300); }
  expect([(await gigOf("g_h1")).v, both === 2 ? (await gigOf("g_h2")).v : v2]).toEqual([v1, v2]); expect(await gigOf("g_h1")).toMatchObject({ pay: 120, wait: false });
  await js(`closeSheet(); rb_put("venues", true)`); await sound("a hidden question");
}, 120000);

test("a backup saved by v0.57 (its frozen copy) restores here: the same gigs, people and paid gigs, every page opens, and a Drummer Mode pick in it doesn't shrink the app", async () => {
  // The app as it was, at /preview/v0.57/: its sample data, in the shape its own Save a backup button writes.
  ph = await Phone.open("iPhone 14", false, "preview/v0.57/"); const count = `[D.gigs.length, D.clients.length, D.venues.length, D.bands.length, D.musicians.length, D.gigs.filter(g => g.status === "paid").length]`;
  const made = await js<any>(`(() => { D.settings.level = "simple"; return { v: VERSION, file: JSON.stringify({ app: "gig-app", version: 1, exported: Date.now(), data: D }), n: ${count} }; })()`);
  expect(made.v).toBe("0.57"); expect(made.n[0]).toBeGreaterThan(20); await ph.close();
  ph = await Phone.open(); await js(`closeSheet(); tab("settings")`); await ph.wait(250);
  await ph.page.setInputFiles('input[type=file][onchange*="importBackup"]', { name: "backup.json", mimeType: "application/json", buffer: Buffer.from(made.file) }); await ph.wait(450);
  expect(await text("#ask")).toMatch(/Restore this backup/); await tap("#ask_yes"); await ph.wait(800); await ph.page.waitForFunction(() => !!document.querySelector("#app")?.innerHTML); await ph.wait(300);
  expect(await js(count)).toEqual(made.n); expect(await js(`[D.settings.level, D.settings.modeV]`)).toEqual(["advanced", 1]);
  for (const p of PAGES) { await js(`closeSheet(); ${p}`); await ph.wait(150); await sound("a v0.57 backup: " + p); expect((await text("#app")).match(/undefined|NaN|\[object/g) || [], p).toEqual([]); }
}, 120000);

test("light and dark: every page that ships has words you can read, on three phone sizes, and nothing is wider than the screen", async () => {
  for (const device of ["iPhone 14", "iPhone SE", "iPhone 14 Pro Max"]) {
    await ph?.close(); await as("D", device); const bad: string[] = [];
    for (const mode of ["light", "dark"]) {
      await js(`closeSheet(); themeSet("${mode}")`); await ph.wait(150); expect(await js(`document.documentElement.classList.contains("dark")`)).toBe(mode === "dark");
      for (const p of PAGES) {
        await js(`closeSheet(); ${p}`); await ph.wait(180); (await hard()).forEach(x => bad.push(`${device} ${mode} ${p}: ${x}`));
        const s = await ph.sideways(); if (s.wider || s.scrolledX || s.canPan) bad.push(`${device} ${mode} ${p}: sideways ${JSON.stringify(s)}`);
      }
    }
    expect(bad).toEqual([]); expect(ph.errors).toEqual([]);
  }
}, 300000);

// ---- v0.60 ----
test("Home and Money say the same two numbers: who owes you, and the month", async () => {
  for (const who of ["D", "B"]) {
    await as(who); const home = await js<any>(`(tab("home"),{owes:(document.querySelector("#owes b.num")||{}).textContent,month:(document.querySelector(".rb-vs-t")||{}).textContent,rows:document.querySelectorAll("#owes+.card .ow").length,just:document.querySelectorAll(".rb-just").length,more:(document.querySelector("#owes+.card .more")||{textContent:"0"}).textContent})`);
    await js(`tab("money")`); const m = await js<any>(`({owes:(document.querySelector("#owes b.num")||{}).textContent,month:(document.querySelector(".fk-mon-t")||{}).textContent,n:rb_owing().length})`);
    expect([who, home.month]).toEqual([who, m.month]); expect(m.owes, who).toMatch(/\$/);
    if (who === "D") expect([home.owes, home.rows + parseInt(home.more)]).toEqual([m.owes, m.n]); else expect([home.owes, home.just]).toEqual([undefined, m.n]);   // everyone who owes is already up there, under Last night
    // Last night's gig counts in the total but isn't listed twice.
    await js(`tab("home")`); expect(await js(`(l=>new Set(l).size===l.length)([...document.querySelectorAll(".rb-just [onclick*=openGig],#owes+.card .ow")].map(e=>e.dataset.id||e.getAttribute("onclick").match(/'(.+?)'/)[1]))`), who).toBe(true); await sound(who); await ph.close();
  }
});
test("Go to Money and Go to People from Home leave a way back, and the tab's own button doesn't", async () => {
  await as("D"); await tap("#owes+.card .more"); expect(await js("nav.tab")).toBe("money"); expect(await text("#app .nh .opill")).toMatch(/Home/); await js("scrollTo(0,0)"); await tap("#w-side button", "Expenses"); expect(await text("#app .nh .opill")).toMatch(/Home/); await tap("#app .nh .opill"); expect(await js("nav.tab")).toBe("home");
  await tap(".rb-vs"); expect(await js("nav.tab")).toBe("money"); await ph.wait(200); expect(await js(`(r=>r.top>0&&r.top<innerHeight)(document.querySelector("#m_year").getBoundingClientRect())`)).toBe(true);
  await js(`tab("home");rb_goPeople()`); await ph.wait(100); expect(await text("#app .nh .opill")).toMatch(/Home/); await sound("people with a pill"); await tap("nav.tabs button", "People"); expect(await js(`document.querySelector("#app .nh h1").textContent+document.querySelectorAll(".opill").length`)).toBe("People0");
});
test("another phone switches Money off: the taskbar here follows as soon as the change arrives", async () => {
  await as("D"); const tabs = () => js(`[...document.querySelectorAll("#tabs button")].map(b=>b.dataset.t).join()`); expect(await tabs()).toBe("home,gigs,people,money,more");
  await js(`(()=>{const d=JSON.parse(JSON.stringify(D));d.settings.off={pay:true,expenses:true};D=d;render()})()`); expect(await tabs()).toBe("home,gigs,people,more");
  await js(`(()=>{const d=JSON.parse(JSON.stringify(D));d.settings.off={};D=d;render()})()`); expect(await tabs()).toBe("home,gigs,people,money,more");
});
test("setup again with another answer: the switches follow it, Undo puts yours back; the same answer changes nothing", async () => {
  await as("D"); await js(`D.setup={done:"2026-01-01"};rb_put("flyers",false);D.settings.plays="leader";save()`); const was = await js(`JSON.stringify([D.settings.off,D.settings.on,D.settings.level,D.settings.plays])`), run = async (pick: string) => {
    await js(`setupOpen(true)`); await ph.wait(200); await tap("#wiz button,#wiz label", pick); for (let i = 0; i < 6 && await js(`!!document.querySelector("#wiz")`); i++) { await js(`(()=>{const b=[...document.querySelectorAll("#wiz label")].find(e=>/my own way|Nothing booked/.test(e.textContent));if(b)b.click()})()`); await ph.wait(300); if (await js(`!!document.querySelector("#wiz")`)) await js(`wizNext()`); await ph.wait(300); } await ph.wait(700); };
  await run("I run a band"); expect(await js(`JSON.stringify([D.settings.off,D.settings.on,D.settings.level,D.settings.plays])`)).toBe(was); expect(await js(`!!document.querySelector(".rb-undo")`)).toBe(false);
  await run("other people's bands"); expect(await js(`D.settings.level`)).toBe("simple"); expect(await text(".rb-undo")).toMatch(/matches your answer/); await tap(".rb-undo .btn2", "Undo"); expect(await js(`JSON.stringify([D.settings.off,D.settings.on,D.settings.level,D.settings.plays])`)).toBe(was); await sound("after Undo");
});
test("a look: picked in Options, there at once on the same page, and gone again; its own words are a switch", async () => {
  for (const dev of ["iPhone 14", "iPhone SE"]) {
    ph = await Phone.open(dev); await js(`tab("options")`); const pick = async (n: string) => { await tap(".lk-pick button", n); await ph.page.waitForFunction(() => !!document.querySelector("#app .lk-pick")); await ph.wait(300); };
    expect(await js(`document.querySelectorAll(".lk-pick button").length`)).toBe(4); await pick("Front Office"); expect(await js(`[document.documentElement.dataset.look,nav.tab,document.querySelector(".lk-pick .on").textContent].join()`)).toBe("office,options,Front Office"); await sound("office"); expect(await hard()).toEqual([]);
    await js(`tab("more")`); await ph.wait(80); expect(await text()).toContain("rebooked"); await js(`tab("options")`); await tap("#o_looks+.card .seg button", "The usual words"); await ph.page.waitForFunction(() => !!document.querySelector("#app .lk-pick")); await js(`tab("more")`); await ph.wait(80); expect(await text()).not.toContain("rebooked");
    await js(`tab("options")`); await pick("Road Case"); expect(await text()).toMatch(/Road Case is always dark/); await pick("Standard"); expect(await js(`[document.documentElement.dataset.look||"",document.documentElement.classList.contains("dark")].join()`)).toBe(",false"); await sound("standard"); await ph.close();
  }
});
test("the startup's last screen offers the looks: a tap changes it right there, and the answers so far are kept", async () => {
  ph = await Phone.open("iPhone SE", true); await tap("#wiz label,#wiz button", "I run a band"); await ph.wait(300); await js(`document.querySelector("#su_name").value="Sam";wizNext()`); await ph.wait(300); await tap("#wiz label,#wiz button", "Nothing booked"); await ph.wait(400);
  expect(await text("#wiz")).toMatch(/Want me to show you around/); await tap("#wiz .lk-pick button", "Jukebox"); await ph.page.waitForFunction(() => !!document.querySelector("#wiz .lk-pick")); await ph.wait(300);
  expect(await js(`[document.documentElement.dataset.look,D.settings.name,D.settings.plays,!!D.setup.done].join()`)).toBe("jukebox,Sam,leader,false"); expect(await text("#wiz")).toMatch(/Want me to show you around/); await sound("startup in a look");
});
test("Drummer Mode's line is back, and nothing it leaves out shows in a contact, the sorts or the filters", async () => {
  await as("B"); await js(`tab("track")`); expect(await text()).toContain("for those who need things a little more… simple");
  await js(`contactForm(D.clients[0].id,null)`); await ph.wait(100); expect(await text("#sheet")).not.toMatch(/invoic/i); await js(`closeSheet();ui.clientSort="earned";rb_put("pay",false);ui.people="clients";tab("people")`); expect(await js(`[ui.clientSort,/Earned/.test(document.querySelector("#app").textContent)].join()`)).toBe("az,false");
  await js(`tab("gigs");filterForm()`); await ph.wait(100); expect(await text("#sheet")).not.toMatch(/venue|band or solo/i); await js(`closeSheet()`);
  // A tag from before invoices were switched off is kept.
  await js(`D.clients[0].contacts=[{id:"k1",name:"Pat Lee",tags:["Invoicing"],phones:["530-555-0100"],emails:[]}];contactForm(D.clients[0].id,"k1");$("#k_role").value="Owner";saveContact(D.clients[0].id,"k1","c")`); expect(await js(`[D.clients[0].contacts[0].role,D.clients[0].contacts[0].tags].join()`)).toBe("Owner,Invoicing");
});
test("practicing with Picky on a contact: a tap outside or a drag down saves nothing; without him it still does", async () => {
  ph = await Phone.open(); const was = await js(`JSON.stringify(D.clients)`), id = `D.clients.find(c=>c.contacts.length).id`;
  for (const how of ["outside", "drag"]) {
    await js(`tourEnd(1);openPeople("client",${id});tourStart("page","p-contacts")`); if (!(await js(`!!TOUR`))) await js(`(()=>{const l=pageWalk(pageBase()).find(l=>l.steps.some(s=>s.p.pop&&s.p.pop.practice));tourStart("page",l.k)})()`);
    await js(`tourTo(TOUR.steps.findIndex(s=>s.p.pop&&s.p.pop.practice))`); await ph.wait(600); await tap("#k_tags label", "Primary"); await ph.wait(200);
    if (how === "outside") { await ph.down([195, 14]); await ph.wait(30); await ph.up(); } else await ph.swipe(195, 60, 195, 460, 8, 12); await ph.wait(500);
    expect([how, await js(`layers().length`), await js(`JSON.stringify(D.clients)`) === was]).toEqual([how, 0, true]);
  }
  await js(`tourEnd(1);openPeople("client",${id});contactForm(${id},client(${id}).contacts[0].id)`); await ph.wait(300); await tap("#k_tags label", "Primary"); await ph.down([195, 14]); await ph.wait(30); await ph.up(); await ph.wait(500); expect(await js(`JSON.stringify(D.clients)`) === was).toBe(false);
});
test("Profile saves as you leave a box, and that puts Picky's card about it away too", async () => {
  ph = await Phone.open(); await js(`D.settings.pickyBtn=false;D.settings.plays="leader";tab("profile")`); const card = () => js(`!!document.querySelector('.gtip [data-tip="p-you"]')`); expect(await card()).toBe(true);
  await tap("#s_name"); await js(`$("#s_name").value="Sam Rivers"`); const y = await js(`$("#s_email").getBoundingClientRect().top`); await js(`$("#s_name").blur()`); await ph.wait(300); expect(await js("D.settings.name")).toBe("Sam Rivers"); expect(Math.abs(await js(`$("#s_email").getBoundingClientRect().top`) - y)).toBeLessThan(.6);   // nothing moves under you
  await js(`tab("more");tab("profile")`); expect(await card()).toBe(false);
});

// ---- v0.61 ----
test("the taskbar takes the first tap while the page is still gliding, however the phone reports it, and draws the page once", async () => {
  await as("D"); await js(`window.__n=0;{const r=render;render=function(){__n++;return r()}}1`); const at = (t: string) => js(`(r=>[r.x+r.width/2,r.y+r.height/2])(document.querySelector('#tabs [data-t="${t}"]').getBoundingClientRect())`);
  for (const [from, to] of [["gigs", "money"], ["money", "people"], ["people", "home"], ["home", "gigs"], ["gigs", "more"], ["more", "money"]]) {
    await js(`tab("${from}")`); await ph.wait(100); const c = await at(to); await ph.down([195, 500]); for (let y = 460; y > 200; y -= 60) { await ph.move([195, y]); await ph.wait(8); } await ph.up(); await js("__n=0");
    await ph.down(c); await ph.wait(20); expect([from, to, await js("nav.tab")]).toEqual([from, to, to]); await ph.up(); await ph.wait(450); expect([from, to, await js("nav.tab"), await js("scrollY"), await js("__n")]).toEqual([from, to, to, 0, 1]);
  }
  // Only one of the two reports arrives: either is enough.
  for (const type of ["pointerdown", "touchstart"]) { await js(`tab("home")`); await ph.wait(200); await js(`(b=>b.dispatchEvent(${type === "pointerdown" ? `new PointerEvent("pointerdown",{bubbles:true,pointerType:"touch",isPrimary:true})` : `new TouchEvent("touchstart",{bubbles:true,cancelable:true,touches:[new Touch({identifier:1,target:b})]})`}))(document.querySelector('#tabs [data-t="gigs"]'))`); expect([type, await js("nav.tab")]).toEqual([type, "gigs"]); }
  // Fast hops between tabs all count, and a drag that starts on the taskbar never scrolls the page.
  for (const t of ["home", "money", "home", "people", "gigs"]) { await ph.down(await at(t)); await ph.wait(10); await ph.up(); await ph.wait(30); expect(await js("nav.tab")).toBe(t); }
  const c = await at("gigs"); await ph.swipe(c[0], c[1], c[0], c[1] - 300, 8, 10); await ph.wait(200); expect(await js("scrollY")).toBe(0);
});
test("small text buttons listen to a finger's worth of room, and nothing on the page moved for it", async () => {
  ph = await Phone.open("iPhone SE"); const tall = (sel: string) => js(`(e=>{e.scrollIntoView({block:"center"});const r=e.getBoundingClientRect(),x=r.x+r.width/2,y=r.y+r.height/2,own=y=>{const h=document.elementFromPoint(x,y);return h&&(h===e||e.contains(h))};let u=0,d=0;while(u<40&&own(y-u-1))u++;while(d<40&&own(y+d+1))d++;return u+d+1})(document.querySelector(${JSON.stringify(sel)}))`);
  await js(`openPeople("client",D.clients[0].id);document.querySelectorAll("#app details").forEach(d=>d.open=true)`); expect(await tall("#c_ctadd")).toBeGreaterThanOrEqual(30);
  await js(`openGig(D.gigs.find(g=>g.date>=today()).id)`); expect(await tall("#hsw .stbar button")).toBeGreaterThanOrEqual(43); await js(`tab("marketing")`); expect(await tall("#app .sec .back")).toBeGreaterThanOrEqual(30); await sound("tap room");
});
test("light until you pick something else, on a phone that is dark too; Match phone still follows it", async () => {
  ph = await Phone.open(); const dark = () => js(`document.documentElement.classList.contains("dark")`), again = async () => { await ph.page.reload(); await ph.page.waitForFunction(() => !!document.querySelector("#app")?.innerHTML); await ph.wait(150); };
  await js(`localStorage.removeItem("gig-app-theme")`); await ph.page.emulateMedia({ colorScheme: "dark" }); await again(); expect(await dark()).toBe(false); await js(`tab("options")`); expect(await text("#o_look+.card .seg .on")).toBe("Light");
  await tap("#o_look+.card .seg button", "Match phone"); expect(await dark()).toBe(true); await again(); expect(await dark()).toBe(true); await ph.page.emulateMedia({ colorScheme: "light" }); await ph.wait(100); expect(await dark()).toBe(false);
});
test("a quick tap on one of Picky's words shows its picture for a moment", async () => {
  ph = await Phone.open(); await js(`tab("home");tourStart("full")`); await ph.wait(300); expect(await text("#tour")).toContain("Tap it for a picture"); const b = await ph.box("#tour .dw"); await ph.down([b.cx, b.cy]); await ph.wait(40); await ph.up(); await ph.wait(250); expect(await js(`!!document.querySelector("#dwb")`)).toBe(true); await ph.wait(1800); expect(await js(`!!document.querySelector("#dwb")`)).toBe(false);
});
