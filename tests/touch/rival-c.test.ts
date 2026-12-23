// Version C, "One thing at a time": real touches through what it changed. The sixteen jobs people are asked to do are in here.
import { afterAll, afterEach, beforeAll, describe, expect, test } from "vitest";
import { Phone, startAll, stopAll } from "./phone";
Phone.picks = { all: "c" };   // this file runs on rival C as a whole
declare let D: any; declare const _d: any, tab: any, importICS: any, CALQ: any, RCQ: any, OUTBOX: any, openGig: any, nav: any, save: any, render: any, rc_cards: any, trackOff: any, go: any, openPeople: any, vPick: any, VAREAS: any;
let ph: Phone;
beforeAll(startAll); afterAll(stopAll);
afterEach(async () => { expect(ph.errors).toEqual([]); await ph.close(); });
const LAYER = `(document.querySelector("#ask:not(:empty)")||document.querySelector("#sheet .ov:last-child")||document.querySelector("#wiz")||document)`;
// Finds the button (or row) that starts with these words on the top layer, brings it into view the way a scroll would, and taps it.
async function tapText(t: string | RegExp) {
  const src = t instanceof RegExp ? t.source : "^" + t.replace(/[.*+?^${}()|[\]\\]/g, "\\$&"); await ph.wait(270);
  const ok = await ph.run(({ src, LAYER }: any) => { const top = (window as any).eval(LAYER), re = new RegExp(src), b = [...top.querySelectorAll("button,a,label")].find((e: any) => e.getClientRects().length && re.test(e.textContent.trim())) as HTMLElement; if (!b) return top.textContent!.slice(0, 260) || "nothing"; document.querySelectorAll("[data-tt]").forEach(e => e.removeAttribute("data-tt")); b.setAttribute("data-tt", "1"); b.scrollIntoView({ block: "center" }); return ""; }, { src, LAYER });
  expect(ok, `a button starting “${src}”`).toBe(""); await tapOn("[data-tt]");
}
async function tapOn(sel: string) { await ph.done(sel); await ph.run((s: string) => document.querySelector(s)!.scrollIntoView({ block: "center" }), sel); await ph.wait(60); const b = await ph.box(sel); expect(b.h, sel).toBeGreaterThan(0); await ph.down([b.cx, b.cy]); await ph.wait(25); await ph.up(); await ph.wait(330); }
const tapTab = async (t: string) => { await tapOn(`#tabs button:nth-of-type(${["home", "gigs", "people", "money", "more"].indexOf(t) + 1})`); expect(await ph.run(() => nav.tab)).toBe(t); };
const q = () => ph.run(() => document.querySelector("#rc_q")?.textContent || "");
const fits = async (where: string) => {
  expect(await ph.sideways(), where).toEqual({ wider: 0, scrolledX: 0, canPan: 0 });
  expect(await ph.run(() => [...document.querySelectorAll("#app *")].filter(e => /auto|scroll/.test(getComputedStyle(e).overflowY) && e.scrollHeight > e.clientHeight + 1).length), where + ": a box that scrolls on its own").toBe(0);
  // Nothing sticks out of the card, no words are cut off in a button.
  expect(await ph.run(() => [...document.querySelectorAll(".rc-card *, .rc-door *, .rc-month *")].filter((e: any) => { const c = e.closest(".rc-card,.rc-door,.rc-month").getBoundingClientRect(), r = e.getBoundingClientRect(); return r.width && (r.right > c.right + 1 || r.left < c.left - 1) || /BUTTON/.test(e.tagName) && e.scrollWidth > e.clientWidth + 1; }).map((e: any) => e.className + ": " + e.textContent.slice(0, 40))), where).toEqual([]);
};
const ev = (uid: string, name: string, d: string, loc = "") => `BEGIN:VEVENT\r\nUID:${uid}@example.com\r\nSUMMARY:${name}\r\n${loc ? `LOCATION:${loc}\r\n` : ""}DTSTART:${d}T190000\r\nDTEND:${d}T220000\r\nEND:VEVENT\r\n`;
const day = (back: number) => { const d = new Date(2026, 11, 22 - back); return `${d.getFullYear()}${String(d.getMonth() + 1).padStart(2, "0")}${String(d.getDate()).padStart(2, "0")}`; };
const PILE = "BEGIN:VCALENDAR\r\n" + Array.from({ length: 12 }, (_, i) => ev("a" + i, "Salty Dog", day(5 + i * 14), "Salty Dog, 5 Pier Rd")).join("") + Array.from({ length: 6 }, (_, i) => ev("b" + i, "Sunday brunch", day(9 + i * 21), "The Copper Pan")).join("") + ["Reyes wedding", "Kim birthday", "Fall fair"].map((n, i) => ev("c" + i, n, day(20 + i * 9))).join("") + ev("d1", "New year set", day(-9), "Hotel Alder") + "END:VCALENDAR";
async function pile() {
  ph = await Phone.open("iPhone 14", true); await ph.run(() => { (window as any).eval("RCQ=null"); (window as any).wizClose(); D.setup = { done: "2026-12-22" }; D.settings.name = "Sam"; D.settings.level = "advanced"; D.settings.pickyBtn = true; save(); tab("home"); });
  await ph.run((t: string) => importICS(new File([t], "a.ics")), PILE); await ph.wait(500); await tapOn("#imp_go");
}

test("every area this version changed is running it", async () => {
  ph = await Phone.open(); const on = await ph.run(() => Object.fromEntries(Object.keys(VAREAS).map(a => [a, vPick(a)])));
  expect(on).toEqual({ setup: "c", nav: "0", home: "c", gigs: "0", gig: "0", add: "c", import: "c", needs: "c", people: "c", money: "c", more: "c" });
});

describe("a brand-new phone", () => {
  test("four questions, a gig at the end of them, and it's on Home", async () => {
    ph = await Phone.open("iPhone 14", true); expect(await q()).toBe("How do you play?"); await fits("setup 1"); await tapText("In other people's bands");
    expect(await q()).toBe("What's your first name?"); await tapOn("#rc_myname"); await ph.page.keyboard.type("sam"); await tapText("Next");
    await tapText("In my head"); expect(await q()).toBe("When do you play next?"); await fits("setup 4");
    await tapOn("#rc_aplace"); await ph.page.keyboard.type("blue heron pub"); await tapText("Tomorrow"); await ph.page.fill("#rc_astart", "20:00"); await tapOn("#rc_apay"); await ph.page.keyboard.type("150"); await tapText("Save it");
    expect(await ph.run(() => [nav.tab, D.settings.name, D.settings.level, !!D.setup.done, D.gigs.map((g: any) => [g.title, g.date, g.start, g.pay, g.status])])).toEqual(["home", "Sam", "simple", true, [["Blue Heron Pub", "2026-12-23", "20:00", 150, "booked"]]]);
    const home = await ph.run(() => document.querySelector("#app")!.textContent!); expect(home).toContain("Blue Heron Pub"); expect(home).toContain("8 PM"); expect(home).toContain("$150"); expect(home).toContain("Nothing is waiting on you");
    for (const t of ["gigs", "people", "money", "more", "home"]) { await tapTab(t); await fits("drummer " + t); }
  });
  test("every question can be skipped, Back goes back, Later comes back to the same question", async () => {
    ph = await Phone.open("iPhone 14", true); await tapText("Skip"); await tapText("Skip"); expect(await q()).toBe("Where do you keep your gigs now?"); await tapOn("#rc_back"); expect(await q()).toBe("What's your first name?");
    await tapOn("#rc_later"); expect(await ph.run(() => [nav.tab, !!document.querySelector("#wiz")])).toEqual(["home", false]); await tapText("Continue"); expect(await q()).toBe("What's your first name?");
    await tapText("Skip"); await tapText("In Google Calendar"); expect(await q()).toBe("Bring your gigs in from it?"); await tapText("Not now"); expect(await ph.run(() => !!D.setup.done)).toBe(true); expect(await ph.run(() => document.querySelector("#app")!.textContent!)).toContain("No gigs in here yet"); await fits("empty home");
  });
  test("just looking opens the made-up gigs", async () => { ph = await Phone.open("iPhone 14", true); await tapText("Just looking"); expect(await ph.run(() => [D.settings.sample, D.gigs.length > 5, nav.tab])).toEqual([true, true, "home"]); });
});

describe("the queue", () => {
  test("from Home: paid in cash is one tap, Back takes it back, the next card comes by itself", async () => {
    ph = await Phone.open(); const id = await ph.run(() => D.gigs.find((g: any) => g.status === "booked" && g.date < "2026-12-22").id); await tapOn("#needs"); expect(await q()).toMatch(/^Did .* pay you\?$/); await fits("card");
    await tapText("Yes, in cash"); expect(await ph.run((id: string) => { const g = D.gigs.find((g: any) => g.id === id); return [g.status, g.payments.map((p: any) => [p.amount, p.method, p.date])]; }, id)).toEqual(["paid", [[300, "Cash", "2026-12-22"]]]);
    expect(await q()).toBe("They asked. Is it on?"); await tapOn("#rc_back"); expect(await ph.run((id: string) => { const g = D.gigs.find((g: any) => g.id === id); return [g.status, g.payments.length]; }, id)).toEqual(["booked", 0]); expect(await q()).toMatch(/pay you/);
  });
  test("a double tap answers one card, not two", async () => {
    ph = await Phone.open(); await tapOn("#needs"); await ph.wait(300); const b = await ph.run(() => { const r = document.querySelector(".rc-a")!.getBoundingClientRect(); return { x: r.x + r.width / 2, y: r.y + r.height / 2 }; });
    for (let i = 0; i < 2; i++) { await ph.down([b.x, b.y]); await ph.wait(20); await ph.up(); await ph.wait(60); } await ph.wait(300); expect(await ph.run(() => RCQ.did)).toBe(1);
  });
  test("reminding someone hands over the text and goes quiet about it", async () => {
    ph = await Phone.open(); await tapTab("money"); await fits("money"); await tapText("Bluebird Café"); expect(await q()).toBe("Bluebird Café owes you $300"); await tapText("Text them");
    const out = await ph.run(() => OUTBOX.map((o: any) => o.kind)); expect(out).toEqual(["sms"]); await tapTab("home"); expect(await ph.run(() => rc_cards("money").some((c: any) => /Bluebird/.test(c.q)))).toBe(false); expect(await ph.run(() => D.gigs.some((g: any) => g.nudged))).toBe(true);
  });
  test("going through all of it ends on a clean finish", async () => {
    ph = await Phone.open(); await tapOn("#needs"); for (let i = 0; i < 20 && await q() !== "That's everything"; i++) { const s = await q(); await tapText(/pay you/.test(s) ? "Not yet" : /happen now/.test(s) ? "Ask me again" : /asked/.test(s) ? "Still talking" : /owes/.test(s) ? "Ask me again" : /Where|What time/.test(s) ? "Don't know yet" : /^Say hi|played|quiet/i.test(s) ? "Ask me again" : /.*/); }
    expect(await q()).toBe("That's everything"); await tapText("Done"); expect(await ph.run(() => document.querySelector("#needs")!.textContent)).toContain("Nothing is waiting on you");
    await tapTab("more"); await tapText("Needs you"); await tapText("Ask me again now"); expect(await ph.run(() => !!document.querySelector("#rc_q"))).toBe(true);
  });
});

describe("a pile of imported gigs", () => {
  test("goes straight from the calendar to the cards; done in a dozen taps", async () => {
    await pile(); expect(await q()).toBe("Who played most of them?"); await fits("pile 1"); let taps = 0; const seen: string[] = [];
    for (; taps < 40; taps++) { const s = await q(); seen.push(s); if (s === "That's everything") break; const main = await ph.run(() => (document.querySelector(".rc-a.btn") as HTMLElement)?.textContent || "");
      await tapText(/played/.test(s) ? "Just me" : /paid for/.test(s) ? "Yes, all of them" : /these pay/.test(s) ? "They all paid" : /pay/.test(s) ? /^\$/ : main); await fits(s); }
    expect(seen.at(-1)).toBe("That's everything"); expect(taps).toBeLessThan(13);
    expect(await ph.run(() => D.gigs.filter((g: any) => g.needsInfo || !g.clientId || !g.pay).length)).toBe(0); expect(await ph.run(() => D.gigs.filter((g: any) => g.date < "2026-12-22" && g.status !== "paid").length)).toBe(0);
  });
  test("Drummer Mode only asks about money: not who the client is, not who played", async () => {
    await pile(); await tapOn("#rc_later"); await ph.run(() => { D.settings.level = "simple"; save(); }); await tapOn("#needs"); const seen: string[] = [];
    for (let i = 0; i < 20 && await q() !== "That's everything"; i++) { const s = await q(); seen.push(s); await tapText(/paid for/.test(s) ? "Yes, all of them" : /these pay/.test(s) ? "They all paid" : /pay/.test(s) ? /^\$/ : "Don't know yet"); }
    expect(seen.join(" | ")).not.toMatch(/client|played|hired/i); expect(await ph.run(() => D.gigs.filter((g: any) => !g.pay).length)).toBe(0); expect(await ph.run(() => rc_cards("all").length)).toBe(0);
  });
  test("calendar events nobody could call: gig or not, on a card each", async () => {
    ph = await Phone.open("iPhone 14", true); await ph.run(() => { const W = window as any; W.eval("RCQ=null;wizClose()"); D.setup = { done: "2026-12-22" }; D.settings.pickyBtn = true; save(); W.eval(`CALQ=[["k1","Jam at Pete's","2026-12-26"],["k2","Jam at Pete's","2027-01-09"],["k3","Dentist","2026-12-28"]].map(([k,t,d])=>({key:k,uid:k,title:t,date:d,start:"19:00",end:"21:00",location:"",desc:"",pay:0}));tab("home")`); }); await ph.wait(200);
    await tapText("Sort my calendar"); expect(await q()).toMatch(/gig/i); await fits("calendar card"); const first = await ph.run(() => document.querySelector(".rc-top b")!.textContent!); expect(first).toBe("Jam at Pete's"); await tapOn(".rc-ans .rc-a:nth-child(1)"); expect(await ph.run(() => [D.gigs.map((g: any) => g.date).sort(), CALQ.length])).toEqual([["2026-12-26", "2027-01-09"], 1]);
    for (let i = 0; i < 6 && await ph.run(() => document.querySelector(".rc-top b")?.textContent) !== "Dentist"; i++) await tapText("Don't know yet"); expect(await ph.run(() => document.querySelector(".rc-top b")!.textContent)).toBe("Dentist"); await tapText(/^(No|Not a gig)/); expect(await ph.run(() => [D.gigs.length, CALQ.length])).toEqual([2, 0]);
  });
  test("Later leaves cleanly, Home says where to pick up, and it does", async () => {
    await pile(); await tapText("Just me"); await tapOn("#rc_later"); await tapTab("money"); expect(await ph.run(() => document.querySelector("#m_ask")!.textContent)).toContain("gigs you've played"); await fits("money, not sorted"); await tapOn("#m_ask"); expect(await q()).toBe("Were you paid for them?"); await tapText("Yes, all"); const s = await q(); await tapOn("#rc_later"); expect(await ph.run(() => [nav.tab, !!document.querySelector("#wiz")])).toEqual(["money", false]); await tapTab("home");
    expect(await ph.run(() => document.querySelector("#needs")!.textContent)).toContain(`${await ph.run(() => D.gigs.length)} gigs need a few details`); await fits("home, half done"); await tapOn("#needs"); expect(await q()).toBe(s);
  });
  test("the odd ones out: tick them, they're asked on their own", async () => {
    await pile(); await tapText("Just me"); await tapText("Someone still"); await tapOn("#rc_ticks label:nth-child(1)"); await fits("ticks"); await tapOn(".rc-ans .btn"); expect(await ph.run(() => D.gigs.filter((g: any) => g.date < "2026-12-22" && !(g.got || {}).paid).length)).toBeLessThan(2);
    await tapText("Salty Dog"); await tapText("Some were different"); await tapOn(".rc-odd label"); await fits("odd ones");
  });
  test("Doesn't matter stops the question, and Options brings it back in one tap", async () => {
    await pile(); await tapText("Just me"); await tapText("Yes, all"); await tapText("Salty Dog"); await tapText("Doesn't matter"); if (await ph.run(() => !!document.querySelector(".rc-a") && /matter|ask/i.test(document.querySelector("#rc_q")!.textContent!))) await tapOn(".rc-a");
    expect(await ph.run(() => D.gigs.filter((g: any) => (g.skip || {}).pay).length)).toBe(12); await tapOn("#rc_later"); await tapTab("more"); await tapText("Options"); expect(await ph.run(() => document.querySelector("#o_off")!.textContent)).toContain("Salty Dog: the pay");
    await tapText("Turn back on"); expect(await ph.run(() => D.gigs.filter((g: any) => (g.skip || {}).pay).length)).toBe(0);
  });
});

describe("the rest of it", () => {
  test("a texted gig goes in on one card", async () => {
    ph = await Phone.open(); await tapOn(".plus.big"); expect(await q()).toBe("Where and when?"); await tapText("Add it"); expect(await ph.run(() => !!RCQ)).toBe(true);
    await tapOn("#rc_aplace"); await ph.page.keyboard.type("the lantern room"); await tapText("Sat"); await ph.page.fill("#rc_astart", "19:00"); await tapOn("#rc_apay"); await ph.page.keyboard.type("275"); await tapText("Add it");
    expect(await ph.run(() => { const g = D.gigs.at(-1); return [nav.stack.length, g.date, g.start, g.pay, g.status, D.venues.find((v: any) => v.id === g.venueId).name]; })).toEqual([1, "2026-12-26", "19:00", 275, "booked", "The Lantern Room"]);
    await tapTab("home"); await tapOn(".plus.big"); await tapText("More to fill in"); expect(await ph.run(() => !!document.querySelector("#sheet #g_title"))).toBe(true);
  });
  test("a gig's own Paid asks how, and cash is cash", async () => {
    ph = await Phone.open(); const id = await ph.run(() => { const g = D.gigs.find((g: any) => g.status === "booked" && g.date < "2026-12-22"); openGig(g.id); return g.id; }); await ph.wait(300); await tapText(/^Paid$/); expect(await q()).toBe("How did they pay?"); await tapText("Cash");
    expect(await ph.run((id: string) => { const g = D.gigs.find((g: any) => g.id === id); return [g.status, g.payments[0].method, nav.stack.at(-1).id === id]; }, id)).toEqual(["paid", "Cash", true]);
  });
  test("turn something off, it's gone everywhere; one list brings it back", async () => {
    ph = await Phone.open(); await tapTab("more"); await tapText("Options"); await tapOn('[aria-label="Turn off Expenses"]'); await tapTab("money"); expect(await ph.run(() => !!document.querySelector("#w-side"))).toBe(false); await tapTab("more"); await tapText("Options"); await tapOn('[aria-label="Turn off Coach"]'); await tapTab("more"); expect(await ph.run(() => document.querySelector("#app")!.textContent!.includes("Coach"))).toBe(false);
    await tapText("Options"); await tapOn('[aria-label="Turn Expenses back on"]'); await tapOn('[aria-label="Turn Coach back on"]'); await tapTab("money"); expect(await ph.run(() => [!!document.querySelector("#w-side"), trackOff("expenses"), !!D.settings.coachOff])).toEqual([true, false, false]);
  });
  test("follow up with a client who's gone quiet", async () => {
    ph = await Phone.open(); await tapTab("more"); await tapText("Follow-up"); await fits("follow-up"); await tapText(/Corner Tap/); await tapText("Text them"); expect(await ph.run(() => [OUTBOX.length, D.clients.find((c: any) => c.name === "Corner Tap").reached])).toEqual([1, "2026-12-22"]);
  });
  test("Drummer Mode hides, never deletes: switching back brings every bit of it back", async () => {
    ph = await Phone.open(); const was = await ph.run(() => JSON.stringify([D.gigs, D.clients, D.bands, D.venues])); await tapTab("more"); await tapText("Options"); await tapText("Drummer Mode");
    for (const t of ["home", "gigs", "people", "money", "more"]) { await tapTab(t); await fits("drummer " + t); } expect(await ph.run(() => document.querySelector("#app")!.textContent!)).not.toMatch(/Flyers|Follow-up/);
    await tapText("Options"); await tapText("Manager Mode"); expect(await ph.run(() => JSON.stringify([D.gigs, D.clients, D.bands, D.venues]))).toBe(was); await tapTab("more"); expect(await ph.run(() => document.querySelector("#app")!.textContent!)).toMatch(/Flyers/);
  });
  test("every page opens and fits, small phone too", async () => {
    ph = await Phone.open("iPhone SE"); for (const t of ["home", "gigs", "people", "money", "more", "admin", "options", "marketing", "profile", "settings", "flyers", "coach"]) { await ph.run((t: string) => tab(t), t); await ph.wait(120); expect(await ph.run(() => document.querySelector("#app")!.firstElementChild!.matches(".nh,.gtop") || !!document.querySelector("#app .nh")), t).toBe(true); await fits(t); }
    await ph.run(() => tab("home")); await tapOn("#needs"); for (let i = 0; i < 4; i++) { await fits("card " + i); await tapOn(".rc-ans .rc-a:nth-child(2)"); }
  });
  test("text from outside is only ever text: no card, page or button runs any of it", async () => {
    ph = await Phone.open(); const ODD = `x');window.__ran=1;('"><img src=x onerror=window.__ran=1>&#39;);window.__ran=1;(&#39;[{`;
    const bad = await ph.run((odd: string) => {
      const W = window as any, out: string[] = []; D.clients.forEach((c: any) => { c.name += odd; }); D.venues.forEach((v: any) => { v.name += odd; }); D.bands.forEach((b: any) => { b.name += odd; });
      D.gigs.forEach((g: any, i: number) => { g.title += odd; if (g.date < "2026-12-01") { g.needsInfo = true; g.status = "booked"; g.payments = []; g.clientId = i % 2 ? g.clientId : ""; g.pay = 0; delete g.skip; } if (i % 5 === 0) { g.skip = { pay: true, client: true }; g.said = { pay: true, client: true }; } }); D.clients[1].noContact = true; save();
      const look = (at: string) => { if (document.querySelector("img[src=x]")) out.push("element: " + at); for (const e of document.querySelectorAll("*")) for (const a of e.attributes) if (/^on/.test(a.name) && /__ran|onerror|<img/.test(a.value)) out.push(at + ": " + a.value.slice(0, 120)); };
      const walk = (scope: string, deep: boolean) => W.eval(`rc_cards("${scope}")`).forEach((c: any) => { W.eval(`rcq_layer()`); W.__c = c; W.eval(`RCQ={scope:"${scope}",subs:[],hist:[],done:0,total:1,did:0};rcq_draw(window.__c)`); look(c.k.slice(0, 5)); if (deep) for (let i = 0; i < c.opts.length; i++) { if (/Text|Email|page|Go to/.test(c.opts[i].l)) continue; const was = JSON.stringify(D); W.eval(`RCQ.subs=[];rcq_draw(window.__c)`); let r: any; try { r = c.opts[i].go(); } catch (e) { out.push("stopped: " + c.q.slice(0, 40) + " / " + c.opts[i].l.slice(0, 30) + ": " + e); } if (r && r.q) { W.__r = r; W.eval("rcq_draw(window.__r)"); look("sub " + c.k.slice(0, 5)); } D = JSON.parse(was); } });
      walk("all", false); walk("gigs", true); walk("money", true); W.eval("RCQ=null;wizClose()");
      for (const t of ["home", "money", "more", "admin", "options", "marketing", "people"]) { tab(t); look(t); } return [...new Set(out)].slice(0, 8);
    }, ODD); expect(bad).toEqual([]); await ph.wait(200); expect(await ph.run(() => (window as any).__ran)).toBeUndefined();
  });
  test("the keyboard: the card's top row steps aside and the box stays in view", async () => {
    ph = await Phone.open(); await tapOn(".plus.big"); for (const how of ["tab", "home"] as const) { await tapOn("#rc_apay"); await ph.keyboard(true, how); await ph.wait(500); const b = await ph.box("#rc_apay"), h = await ph.run(() => visualViewport!.height); expect(b.y).toBeGreaterThan(0); expect(b.y + b.h).toBeLessThan(h); expect(await ph.run(() => document.querySelector("#rc_later")!.getClientRects().length)).toBe(0); await ph.run(() => (document.activeElement as HTMLElement).blur()); await ph.keyboard(false, how); await ph.wait(300); }
  });
});
