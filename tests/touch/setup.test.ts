// The startup wizard, the empty app, and Coach, tapped through with real touch events at iPhone size.
import { afterAll, afterEach, beforeAll, describe, expect, test } from "vitest";
import { Phone, startAll, stopAll } from "./phone";
declare const sample: any, D: any, tab: any, nav: any, go: any, setupOpen: any, coachQuiz: any, coachTool: any, calStart: any, addCalGig: any, batchFill: any, WZ: any, startFresh: any, tourStart: any, filterForm: any; declare let SYNC: any;
let ph: Phone;
beforeAll(startAll); afterAll(stopAll);
afterEach(async () => { expect(ph.errors).toEqual([]); await ph.close(); });
const tapOn = async (sel: string) => { await ph.done(sel); await ph.run((s: string) => document.querySelector(s)!.scrollIntoView({ block: "center" }), sel); await ph.wait(40); const b = await ph.box(sel); await ph.down([b.cx, b.cy]); await ph.wait(30); await ph.up(); await ph.wait(330); };
const next = () => tapOn("#wz_next"), pick = (v: string) => tapOn(`#wiz input[value="${v}"]`), type = (s: string, v: string) => ph.page.fill(s, v);
const q = () => ph.run(() => document.querySelector("#wz_t")?.textContent), say = () => ph.run(() => document.querySelector("#wz_say .pkb")!.textContent), btn = () => ph.run(() => document.querySelector("#wz_next")!.textContent);
// The levels that show as picked: the one you tapped and everything above it.
const filled = () => ph.run(() => [...document.querySelectorAll(".pyr .opt")].filter(o => getComputedStyle(o).color === "rgb(255, 255, 255)").map(o => o.querySelector("input")!.value));
const fine = async () => { expect(await ph.sideways()).toEqual({ wider: 0, scrolledX: 0, canPan: 0 }); expect(await ph.run(() => { const e = document.querySelector("#wz_body"); return e ? e.scrollWidth - e.clientWidth : 0; })).toBe(0); };

test("a brand-new phone: questions, you, band, clients, venues, then an empty Gigs tab with a way in", async () => {
  ph = await Phone.open("iPhone SE", true); expect(await q()).toMatch(/^First, a few questions/); await fine(); await next();
  await next(); expect(await q()).toMatch(/usually play/); expect(await say()).toMatch(/closest/);   // nothing picked: Picky says so, it stays put
  const y = (await ph.box('input[value="manager"]')).y; await pick("leader"); expect(await filled()).toEqual(["hired", "solo", "leader"]); expect(Math.abs((await ph.box('input[value="manager"]')).y - y)).toBeLessThan(1);   // a new line from Picky never moves the choices
  await next(); await pick("advanced"); await next(); expect(await q()).toMatch(/want my help/); expect(await ph.run(() => document.querySelector("#wiz")!.textContent)).toMatch(/Strongly recommended/); await fine(); await next(); await pick("apple"); await next();
  await next(); expect(await say()).toMatch(/first name/i); await type("#su_name", "chris"); await pick("Guitar"); await fine(); await next();
  expect(await btn()).toBe("Skip for now"); await type("#su_band", "lupine friday"); expect(await btn()).toBe("Next"); await type("#su_person", "ainsley"); await fine(); await next();   // the name left in the box counts too
  expect(await btn()).toBe("Skip for now"); await tapOn("#qb_0"); await ph.page.keyboard.type("corner tap"); await ph.page.keyboard.press("Enter"); await ph.page.keyboard.type("harbor lights agency, dana cole, 555 0101"); await ph.page.keyboard.press("Enter"); await ph.page.keyboard.type("one more");   // Next goes box to box
  expect(await ph.run(() => document.querySelector("#qbs_1")!.textContent)).toBe("Client: Harbor Lights Agency. Contact: Dana Cole. Plus 1 phoneChange"); expect(await btn()).toBe("Next"); await fine(); await next();
  expect(await q()).toMatch(/book you/); expect(await btn()).toBe("Skip for now"); await fine(); const venues = async (n: number, name: string, how: string) => { await tapOn(`#su_vc .row:nth-child(${n})`); expect(await ph.run(() => document.querySelector("#sv_list")!.textContent)).toBe("No venues yet"); await type("#su_venue", name); await tapOn(how); await ph.wait(200); };
  await venues(1, "corner tap", "#sheet .qadd .btn2"); expect(await ph.run(() => document.querySelector("#sv_list .t1")!.textContent)).toBe("Corner Tap"); await tapOn("#sheet .shead .back"); await venues(2, "lakeside inn", "#sheet .shead .back");   // Done with the name still in the box: it counts
  expect(await ph.run(() => [...document.querySelectorAll("#su_vc .t2")].map(e => e.textContent))).toEqual(["Corner Tap", "Lakeside Inn", "No venues yet"]); await next();
  expect(await q()).toMatch(/important stuff/); await fine(); await next(); expect(await q()).toMatch(/show you around/); await fine(); await pick("no"); await next();
  const d = await ph.run(() => ({ name: D.settings.name, me: [D.musicians[0].name, D.musicians[0].inst], band: [D.bands[0].name, D.bands[0].lineups[0].members.length], cl: D.clients.map((c: any) => [c.name, (c.venueIds || []).map((i: string) => D.venues.find((v: any) => v.id === i).name)]), plays: D.settings.plays, level: D.settings.level, done: !!D.setup.done, tab: nav.tab, wiz: !!document.querySelector("#wiz"), inert: document.querySelector<HTMLElement>("#app")!.inert }));
  expect(d).toEqual({ name: "Chris", me: ["Chris", ["Guitar"]], band: ["Lupine Friday", 2], cl: [["Corner Tap", ["Corner Tap"]], ["Harbor Lights Agency", ["Lakeside Inn"]], ["One More", []]], plays: "leader", level: "advanced", done: true, tab: "gigs", wiz: false, inert: false });
  expect(await ph.run(() => document.querySelector(".fgig h2")!.textContent)).toBe("Nothing here yet"); await fine();
  await tapOn(".fgig .btn2"); expect(await ph.run(() => document.querySelector("#sheet h2")!.textContent)).toMatch(/gig/i);
});
test("Drummer Mode skips venues, bands can be skipped; closing half way keeps the place, and Home offers to pick it up", async () => {
  ph = await Phone.open("iPhone 14", true); await next(); await pick("solo"); await next(); await pick("simple"); await next(); await pick("off"); await next(); expect(await ph.run(() => D.settings.pickyOff)).toBe(true); await pick("paper"); await next(); await type("#su_name", "Sam"); await next(); expect(await btn()).toBe("Skip for now"); await next();
  expect(await q()).toMatch(/books you/); await type("#qb_0", "joes"); await tapOn(".wz-top .back:last-child");
  expect(await ph.run(() => [nav.tab, D.clients.length, !!document.querySelector("#wiz")])).toEqual(["home", 1, false]);
  await ph.page.reload(); await ph.wait(300); expect(await ph.run(() => !!document.querySelector("#wiz"))).toBe(false);   // it doesn't nag on every open
  await tapOn("#app .btn.sm"); expect(await q()).toMatch(/books you/); await next(); expect(await q()).toMatch(/important stuff/); await tapOn(".wz-top .back"); expect(await q()).toMatch(/books you/);
});
test("closing the app mid-setup reopens on the same question; running it again on real data removes nothing", async () => {
  ph = await Phone.open("iPhone 14", true); await next(); await pick("manager"); await next(); await ph.page.reload(); await ph.wait(300); expect(await q()).toMatch(/keep track/); await ph.close();
  ph = await Phone.open(); const n = () => ph.run(() => [D.gigs.length, D.clients.length, D.venues.length, D.bands.length, D.musicians.length]); const was = await n();
  await ph.run(() => { D.settings.sample = false; setupOpen(true); }); await ph.wait(200); await next(); await pick("manager"); await next(); await pick("advanced"); await next(); await next(); await pick("other"); await next(); await next(); await next(); await next(); await next(); await next(); await pick("no"); await next();
  expect(await ph.run(() => nav.tab)).toBe("gigs"); expect(await n()).toEqual(was); expect(await ph.run(() => document.querySelectorAll("#glist .tl-i").length)).toBeGreaterThan(0);
});
test("the wizard scrolls inside itself, never the page behind it", async () => {
  ph = await Phone.open("iPhone SE"); await ph.run(() => { D.setup = { at: "you" }; setupOpen(); }); await ph.wait(300);
  await ph.swipe(160, 420, 160, 200, 8, 12); await ph.wait(300);
  expect(await ph.run(() => document.querySelector("#wz_body")!.scrollTop)).toBeGreaterThan(50); expect(await ph.run(() => scrollY)).toBe(0); await fine();
});
test("an imported event finds the client, venue and band you set up", async () => {
  ph = await Phone.open("iPhone 14", true); await ph.run(() => { (window as any).wizClose(); const base = { start: "19:00", end: "22:00", desc: "", pay: 0 };
    D.clients = [{ id: "c1", name: "Harbor Lights Agency", contacts: [], venueIds: ["v1"] }]; D.venues = [{ id: "v1", name: "Lakeside Inn", rooms: [], contacts: [] }]; D.bands = [{ id: "b1", name: "Lupine Friday", lineups: [{ id: "l", name: "Duo", members: ["me"] }], rules: [], backups: [] }];
    addCalGig({ ...base, key: "a|1", title: "LF dinner", date: "2026-12-01", location: "Lakeside Inn, Lake Tahoe Blvd" }, "solo"); batchFill(); }); await ph.wait(300);
  expect(await ph.run(() => [(document.querySelector("#b_client") as any).value, (document.querySelector("#b_venue") as any).value, (document.querySelector("#b_act") as any).value, D.venues.length])).toEqual(["c1", "v1", "b1", 1]);
  expect(await ph.run(() => document.querySelector("#sheet")!.textContent)).toContain("Matched to yours: Harbor Lights Agency, Lakeside Inn, Lupine Friday");
});
test("two bands with their own people; reopening one keeps the other; taking one out takes its people too", async () => {
  ph = await Phone.open("iPhone SE", true); await ph.run(() => { D.setup.at = "bands"; setupOpen(); }); await ph.wait(300);
  await tapOn("#su_bandmore"); expect(await say()).toMatch(/Name this one first/); await type("#su_band", "night owls"); await type("#su_person", "sam, derek"); await tapOn("#su_bands .qadd .btn2"); expect(await ph.run(() => [...document.querySelectorAll("#su_people .chip")].map(e => e.textContent))).toEqual(["You", "Sam ✕", "Derek ✕"]);
  await tapOn("#su_bandmore"); await type("#su_band", "day jobs"); await type("#su_person", "sam, kim"); await fine(); await tapOn("#su_bands .su-bc");   // back to the first; what was typed in the second is kept
  expect(await ph.run(() => (document.querySelector("#su_band") as any).value)).toBe("Night Owls"); await next();
  const bands = () => ph.run(() => D.bands.map((b: any) => [b.name, b.lineups[0].name, b.lineups[0].members.map((i: string) => D.musicians.find((m: any) => m.id === i).name)]));
  expect(await bands()).toEqual([["Night Owls", "Trio", ["Me", "Sam", "Derek"]], ["Day Jobs", "Trio", ["Me", "Sam", "Kim"]]]); expect(await ph.run(() => D.musicians.length)).toBe(4);
  await tapOn(".wz-top .back"); await type("#su_band", "night owls"); await next(); expect(await say()).toMatch(/already in here/); await tapOn("#su_bands .danger"); await next();
  expect((await bands()).length).toBe(1); expect(await ph.run(() => D.musicians.map((m: any) => m.name))).toEqual(["Me", "Sam", "Derek"]);
});
test("Picky: one card at a time by level, Skip for now, Dismiss for good, then just the pick; the switch turns him off", async () => {
  ph = await Phone.open(); const tip = () => ph.run(() => document.querySelector("#app .gtip p")?.textContent ?? ""), pk = () => ph.run(() => document.querySelectorAll("#app .pkbtn").length);
  await ph.run(() => { D.settings.pickyBtn = false; D.settings.plays = "hired"; tab("gigs"); }); expect(await tip()).toMatch(/always on top/); expect(await pk()).toBe(0); await fine();
  await tapOn("#app .gtip .lnk:last-child"); expect(await tip()).toMatch(/Inquiry, booked/); await ph.run(() => { D.settings.plays = "manager"; tab("gigs"); }); expect(await tip()).toMatch(/Inquiry, booked/);
  await tapOn("#app .gtip .tr-b .lnk"); expect(await tip()).toMatch(/Everyone's share/);   // skipped: the next one, and not back until the app opens again
  await tapOn("#app .gtip .lnk:last-child"); await tapOn("#app .gtip .lnk:last-child"); expect(await tip()).toBe(""); expect(await pk()).toBe(1); await fine();
  await tapOn("#app .pkbtn"); expect(await ph.run(() => document.querySelector("#sheet h2")!.textContent)).toBe("Tips for this page"); expect(await ph.run(() => document.querySelectorAll("#sheet .pk-r").length)).toBeGreaterThan(5); await ph.run(() => (window as any).closeSheet());
  for (const t of ["home", "people", "money", "marketing", "profile"]) { await ph.run((t: string) => tab(t), t); expect(await tip()).not.toBe(""); await fine(); }
  await ph.run(() => { D.settings.pickyOff = true; tab("money"); }); expect([await tip(), await pk()]).toEqual(["", 0]);
  await ph.run(() => { D.settings.pickyOff = false; (window as any).save(); }); await ph.page.reload(); await ph.wait(400); await ph.run(() => tab("gigs")); expect(await tip()).toMatch(/Inquiry, booked/);
});
test("the box you're typing in sits in the middle of the space above the keyboard, in the wizard and in a pop-up", async () => {
  ph = await Phone.open("iPhone 14", true);
  // A pretend keyboard: the visible part of the screen shrinks, the way an iPhone reports it.
  const keyboard = (up: boolean) => ph.run((up: boolean) => { const h = up ? innerHeight - 300 : innerHeight; Object.defineProperty(visualViewport, "height", { value: h, configurable: true }); visualViewport!.dispatchEvent(new Event("resize")); }, up);
  const off = (sel: string, box: string) => ph.run(([s, b]: string[]) => { const e = document.querySelector(s)!.getBoundingClientRect(), r = document.querySelector(b)!.getBoundingClientRect(); return Math.round(Math.abs(e.top + e.height / 2 - (r.top + r.bottom) / 2)); }, [sel, box]);
  for (const [at, id] of [["bands", "#su_band"], ["bands", "#su_person"], ["clients", "#qb_0"]]) { await ph.run((a: string) => { D.setup.at = a; setupOpen(); }, at); await ph.wait(300); await ph.page.focus(id); await keyboard(true); await ph.wait(900); expect({ id, off: await off(id, ".wz-body") }).toEqual({ id, off: expect.toSatisfy((n: number) => n < 12) }); await ph.run(() => (document.activeElement as HTMLElement).blur()); await keyboard(false); await ph.wait(200); }
  await ph.close(); ph = await Phone.open(); await ph.run(() => { const g = D.gigs.find((g: any) => g.date < "2026-12-01"); g.needsInfo = true; batchFill(); const s = document.querySelector("#b_client") as any; s.value = "__new"; s.dispatchEvent(new Event("change", { bubbles: true })); }); await ph.wait(500);
  await ph.page.focus("#b_newname"); await keyboard(true); await ph.wait(900); expect(await off("#b_newname", "#sheet .sheet")).toBeLessThan(12); await fine();
});
test("no gigs yet: the way in stays when the calendar's events arrive, and says what's next", async () => {
  ph = await Phone.open("iPhone 14", true); await ph.run(() => { (window as any).eval(`wizClose();D.setup.done=1;tab("home")`); }); const card = () => ph.run(() => document.querySelector(".fgig")?.textContent ?? ""); expect(await card()).toMatch(/Nothing here yet/);
  await ph.run(() => { (window as any).eval(`CALQ=[1,2].map(i=>({key:"k"+i,title:"Jam "+i,date:"2026-12-2"+i,start:"19:00",end:"",location:"",desc:"",pay:0}));render()`); }); expect(await card()).toMatch(/Nothing here yet.*2 calendar events waiting/); expect(await ph.run(() => document.querySelector("#needs")!.textContent)).toMatch(/Needs you/); await ph.run(() => tab("gigs")); expect(await card()).toMatch(/Sort my calendar/); await fine();
});
test("the sample's banner leads back into the startup", async () => { ph = await Phone.open(); await tapOn("#app .banner .btn"); expect(await q()).toMatch(/^First, a few questions/); expect(await ph.run(() => [D.gigs.length, D.settings.sample])).toEqual([0, false]); });
describe("signing in from the first screen", () => {
  // A pretend server: signs anyone in, with `online` as what the account already holds.
  const server = async (online: any) => { await ph.page.route("https://gig-app-api.chrismh95.workers.dev/**", r => { const u = r.request().url(), put = r.request().method() === "PUT"; r.fulfill({ status: 200, headers: { "access-control-allow-origin": "*", "access-control-allow-headers": "*", "access-control-allow-methods": "*" }, contentType: "application/json", body: JSON.stringify(/login/.test(u) ? { token: "t", email: "a@example.com" } : /api\/data/.test(u) ? (put ? { version: 2 } : { data: online, version: 1 }) : /calendars/.test(u) ? { urls: [] } : { feed: "", ai: false, aiLeft: 0 }) }); }); };
  const signIn = async () => { await type("#a_email", "a@example.com"); await type("#a_pw", "password1"); await tapOn("#a_go"); await ph.wait(400); };
  const online = () => ph.run(() => { const d = sample(); d.settings.sample = false; d.settings.name = "Online"; return d; });
  test("an account with gigs in it: straight in, no setup", async () => {
    ph = await Phone.open("iPhone 14", true); await server(await online()); await tapOn(".btn2.wz-alt"); await signIn();
    expect(await ph.run(() => [!!document.querySelector("#wiz"), D.settings.name, D.gigs.length > 20, nav.tab])).toEqual([false, "Online", true, "home"]);
  });
  test("an empty account: setup carries on", async () => { ph = await Phone.open("iPhone 14", true); await server(null); await tapOn(".btn2.wz-alt"); await signIn(); expect(await q()).toMatch(/^First/); expect(await ph.run(() => document.querySelector("#sheet")!.innerHTML)).toBe(""); });
  test("clients typed in before signing in are never replaced without asking; then back to the calendar steps", async () => {
    ph = await Phone.open("iPhone 14", true); await server(await online()); await ph.run(() => { (window as any).wizClose(); D.setup.done = 1; D.clients = [{ id: "c1", name: "Mine", contacts: [] }]; tab("gigs"); calStart(); }); await ph.wait(400);
    await tapOn("#calstart .btn2"); await signIn(); expect(await ph.run(() => document.querySelector("#ask_t")!.textContent)).toBe("Use your online gigs?"); await tapOn("#ask_no"); await ph.wait(400);
    expect(await ph.run(() => D.clients.map((c: any) => c.name))).toEqual(["Mine"]); expect(await ph.run(() => document.querySelector(".csteps .now .t1")!.textContent)).toBe("Link your calendar");
  });
});
test("bringing in a calendar shows only the step that's left", async () => {
  ph = await Phone.open(); await ph.run(() => calStart()); await ph.wait(400); const now = () => ph.run(() => document.querySelector(".csteps .now .t1")!.textContent);
  expect(await now()).toBe("Make an account"); await ph.run(() => { localStorage.setItem("gig-app-token", "x"); calStart(); }); expect(await now()).toBe("Link your calendar");
  await ph.run(() => { SYNC.calUrls = ["https://x.test/a.ics"]; calStart(); }); expect(await now()).toBe("Sort the gigs from the rest"); expect(await ph.run(() => document.querySelectorAll("#calstart").length)).toBe(1); await fine();
});
describe("Coach", () => {
  test("a beginner's questions lead to step 1; ticks count, stick, and don't move the list", async () => {
    ph = await Phone.open("iPhone SE", true); await ph.run(() => { (window as any).wizClose(); D.setup.done = 1; tab("coach"); }); await ph.wait(200); await fine(); await tapOn("#app .card .btn");
    await pick("none"); await next(); expect(await q()).toMatch(/own sound/); await pick("yes"); await next(); await next(); expect(await btn()).toBe("Show me my plan"); await next();
    expect(await ph.run(() => document.querySelector(".cnext .t2")!.textContent)).toMatch(/^Step 1/); await fine(); await tapOn(".cnext .btn");
    const y = (await ph.box(".ci:nth-child(2)")).y; const n = await ph.run(() => document.querySelectorAll(".ci").length);
    await tapOn(".ci:nth-child(1) input"); expect(await ph.run(() => (document.querySelector("#cm_p") as any).value)).toBe(1); expect(y).toBeGreaterThan(0);
    for (let i = 2; i <= n; i++) await tapOn(`.ci:nth-child(${i}) input`); expect(await ph.run(() => document.querySelector("#cm_end .btn")!.textContent)).toMatch(/^Next:/); await fine();
    await ph.page.reload(); await ph.wait(300); expect(await ph.run(() => Object.keys(D.coach.done).length)).toBe(n);
  });
  test("a player who has done dozens skips to the encore, and every page and tool fits the phone", async () => {
    ph = await Phone.open("iPhone SE"); await ph.run(() => { D.coach = { quiz: { gigs: "lots", how: [], kinds: [], sound: "yes", have: [], goal: "more" }, done: {}, lvl: "pro" }; tab("coach"); }); await ph.wait(200);
    expect(await ph.run(() => document.querySelectorAll(".sl.off").length)).toBe(3); await fine();
    for (const [v, i] of [["coachstep", "s1"], ["coachstep", "t1"], ["coachtopic", "gear"], ["coachmod", "ask"], ["coachmod", "upmarket"]]) { await ph.run(([v, i]: string[]) => { tab("coach"); go(v, i); }, [v, i]); await ph.wait(80); await fine(); }
    for (const k of ["say", "songs", "rate", "pack"]) { await ph.run((k: string) => { (window as any).closeSheet(); coachTool(k); }, k); await ph.wait(380); await fine(); expect(await ph.run(() => { const s = document.querySelector("#sheet .sheet")!; return s.scrollWidth - s.clientWidth; })).toBe(0); }
    await tapOn(".ci.pk:nth-child(1) input"); expect(await ph.run(() => document.querySelector("#pk_n")!.textContent)).toBe("11 still to pack");
  });
  test("go at your own pace: Skip for now moves on and stops suggesting it, Later goes back to Coach, ticks stay", async () => {
    ph = await Phone.open("iPhone SE"); await ph.run(() => { D.coach = { quiz: { gigs: "none", how: [], kinds: [], sound: "yes", have: [], goal: "first" }, done: {}, lvl: "new" }; tab("coach"); }); await ph.wait(100); await fine();
    expect(await ph.run(() => document.querySelector(".sl.now .here")!.textContent)).toMatch(/You're here/); const title = () => ph.run(() => document.querySelector("#app h1, .cnext h2")!.textContent), next = () => ph.run(() => document.querySelector(".cnext h2")!.textContent), first = await next();
    await tapOn(".cnext .btn"); expect(await title()).toBe(first); await tapOn(".ci:nth-child(1) input"); await tapOn("#cm_end .cskip"); expect(await title()).not.toBe(first); await fine();
    await tapOn(".backrow .bkr button"); expect(await title()).toBe("Coach"); expect(await next()).not.toBe(first); expect(await ph.run(() => Object.keys(D.coach.done).length)).toBe(1); await fine();
    await ph.run(() => go("coachmod", Object.keys(D.coach.skip)[0])); await tapOn(".ci:nth-child(2) input"); await tapOn(".backrow .bkr button"); expect(await next()).toBe(first);   // working on it again brings it back
  });
  test("Coach can be switched off", async () => { ph = await Phone.open(); await ph.run(() => { D.settings.coachOff = true; tab("more"); }); expect(await ph.run(() => document.querySelectorAll(".mtab").length)).toBe(6); });
});
// ---- Picky's tours ----
const tour = () => ph.run(() => { const p = document.querySelector("#tour") as any; return p && !p.hidden ? p.querySelector("p").textContent as string : ""; });
const ring = () => ph.run(() => document.querySelectorAll(".tring").length), at = () => ph.run(() => [nav.tab, (nav.stack.at(-1) || {}).view || ""].join(" ").trim());
const clear = () => ph.run(() => { const p = document.querySelector("#tour")!.getBoundingClientRect(), r = document.querySelector(".tring")?.getBoundingClientRect(); return !r || Math.min(r.bottom, r.top + 60) <= p.top + 1 || r.top >= p.bottom - 1; });
test.each(["iPhone 14", "iPhone SE"])("the full tour on an %s: he waits for the tap, he never covers what he points at, and every step can be done by hand", async dev => {
  ph = await Phone.open(dev as any); await ph.run(() => tourStart("full")); await ph.wait(200); const go = async (re: RegExp, sel?: string) => { expect(await tour()).toMatch(re); expect(await clear(), String(re)).toBe(true); expect(await ring()).toBe(1); await fine(); await tapOn(sel || "#tour .btn"); await ph.wait(150); }, bar = (t: string) => `#tabs [data-t="${t}"]`;
  await go(/This is Home/); await go(/Tap Gigs/, bar("gigs")); await go(/Tap that first one/, ".glist .tl-i"); expect(await at()).toBe("gigs gig"); await go(/that gig's page/); await go(/Tap the client/, ".ghero [data-r=client]"); expect(await at()).toBe("people client");
  await go(/back button/, ".opill"); expect(await at()).toBe("gigs gig"); await go(/Next up, Money/, bar("money")); await go(/What came in/); await go(/under More/, bar("more")); await go(/Try Needs you/, ".mt-admin"); await go(/to-do list/, ".moretop .back"); await go(/Tap Home/, bar("home")); await go(/adds a gig/); await go(/Go play/);
  expect(await tour()).toBe(""); expect(await ring()).toBe(0); expect(await at()).toBe("home");
});
test("a wrong tap on the tour is fine: he says what it was and takes you back; doing the right thing from there counts; a pop-up hides him; Quit quits", async () => {
  ph = await Phone.open(); await ph.run(() => tourStart("full")); await tapOn("#tour .btn"); await tapOn('#tabs [data-t="money"]'); expect(await tour()).toMatch(/Oops, you accidentally tapped Money on the taskbar/); expect(await ring()).toBe(0);
  await tapOn("#tour .btn"); expect(await at()).toBe("home"); expect(await tour()).toMatch(/Tap Gigs/); await tapOn('#tabs [data-t="people"]'); await tapOn('#tabs [data-t="gigs"]'); expect(await tour()).toMatch(/first one/);
  await ph.run(() => filterForm()); await ph.wait(100); expect(await tour()).toBe(""); await ph.run(() => (window as any).closeSheet()); await ph.wait(100); expect(await tour()).toMatch(/first one/);
  for (let i = 0; i < 4; i++) { await ph.run(() => { const b = [...document.querySelectorAll("#tour .tour-b button")].at(-1) as any; b.click(); }); await ph.wait(150); } expect(await at()).toBe("gigs gig"); expect(await tour()).toMatch(/Money/);   // "Do it for me" all the way
  await tapOn("#tour .lnk"); expect(await tour()).toBe(""); expect(await ring()).toBe(0);
});
test("press and hold a word: the real taskbar, small, right above it; gone after you let go", async () => {
  ph = await Phone.open("iPhone SE"); await ph.run(() => tourStart("full")); await ph.wait(200); const b = await ph.box("#tour .dw"); await ph.down([b.cx, b.cy]); await ph.wait(1700);
  const r = await ph.run(() => { const o = document.querySelector("#dwb")!, q = o.getBoundingClientRect(); return { n: o.querySelectorAll("nav button").length, bottom: q.bottom, l: q.left, r: innerWidth - q.right, tabs: document.querySelectorAll("#tabs").length }; });
  expect(r.n).toBe(5); expect(r.tabs).toBe(1); expect(r.bottom).toBeLessThanOrEqual(b.y + 1); expect(Math.min(r.l, r.r)).toBeGreaterThanOrEqual(11); await ph.up(); await ph.wait(100); expect(await ph.run(() => !!document.querySelector("#dwb"))).toBe(false); expect(await at()).toBe("home");
});
test("with no gigs yet the tour still works, and ends where you add the first one", async () => {
  ph = await Phone.open("iPhone 14", true); await ph.run(() => { D.setup.at = "tour"; setupOpen(); }); await ph.wait(250); await fine(); await pick("full"); await next(); expect(await tour()).toMatch(/This is Home/);
  for (let i = 0; i < 20 && await tour(); i++) { expect(await clear()).toBe(true); await ph.run(() => { const b = [...document.querySelectorAll("#tour .tour-b button")].at(-1) as any; b.click(); }); await ph.wait(120); } expect(await tour()).toBe(""); expect(await at()).toBe("gigs"); expect(await ph.run(() => !!document.querySelector(".fgig"))).toBe(true);
});
test("tapping Picky on any page offers a tour of that page; it comes back from a detour, and every page's tour finishes", async () => {
  ph = await Phone.open(); await ph.run(() => { D.settings.plays = "leader"; tab("money"); }); await tapOn(".pkbtn"); await tapOn("#sheet .btn"); expect(await tour()).toMatch(/unpaid/); await ph.run(() => tab("home")); await ph.wait(80); expect(await tour()).toMatch(/^Oops/); await tapOn("#tour .btn"); expect(await at()).toBe("money");
  for (const open of ["home", "gigs", "people", "money", "more", "admin", "flyers", "marketing", "profile", "options", "settings"].map(t => `tab("${t}")`).concat(`openGig(D.gigs[3].id)`, `openPeople("client",D.clients[0].id)`, `openMoney("car","")`)) {
    await ph.run((c: string) => (window as any).eval(`tourEnd(1);${c};tourStart("page")`), open); await ph.wait(60); let n = 0; while (await tour()) { expect(await clear(), open).toBe(true); expect(await tour()).not.toMatch(/^Oops/); if (++n > 12) throw new Error(open); await ph.run(() => (window as any).tourNext()); await ph.wait(50); } expect(n, open).toBeGreaterThan(0);
  }
});
test("a quick look: he does the tapping", async () => {
  ph = await Phone.open("iPhone SE"); await ph.run(() => tourStart("quick")); await ph.wait(150); const seen: string[] = []; while (await tour()) { seen.push(await at()); expect(await clear()).toBe(true); await fine(); await tapOn("#tour .btn"); } expect(seen).toEqual(["home", "gigs", "people", "money", "more", "home"]);
});
