// The startup wizard, the empty app, and Coach, tapped through with real touch events at iPhone size.
import { afterAll, afterEach, beforeAll, describe, expect, test } from "vitest";
import { Phone, startAll, stopAll } from "./phone";
declare const sample: any, D: any, tab: any, nav: any, go: any, setupOpen: any, coachQuiz: any, coachTool: any, calStart: any, addCalGig: any, batchFill: any, WZ: any, startFresh: any; declare let SYNC: any;
let ph: Phone;
beforeAll(startAll); afterAll(stopAll);
afterEach(async () => { expect(ph.errors).toEqual([]); await ph.close(); });
const tapOn = async (sel: string) => { await ph.run((s: string) => document.querySelector(s)!.scrollIntoView({ block: "center" }), sel); await ph.wait(40); const b = await ph.box(sel); await ph.down([b.cx, b.cy]); await ph.wait(30); await ph.up(); await ph.wait(330); };
const next = () => tapOn("#wz_next"), pick = (v: string) => tapOn(`#wiz input[value="${v}"]`), type = (s: string, v: string) => ph.page.fill(s, v);
const q = () => ph.run(() => document.querySelector("#wz_t")?.textContent), say = () => ph.run(() => document.querySelector("#wz_say .pkb")!.textContent), btn = () => ph.run(() => document.querySelector("#wz_next")!.textContent);
const fine = async () => { expect(await ph.sideways()).toEqual({ wider: 0, scrolledX: 0, canPan: 0 }); expect(await ph.run(() => { const e = document.querySelector("#wz_body"); return e ? e.scrollWidth - e.clientWidth : 0; })).toBe(0); };

test("a brand-new phone: questions, you, band, clients, venues, then an empty Gigs tab with a way in", async () => {
  ph = await Phone.open("iPhone SE", true); expect(await q()).toMatch(/^First, a few questions/); await fine(); await next();
  await next(); expect(await q()).toMatch(/usually play/); expect(await say()).toMatch(/closest/);   // nothing picked: Picky says so, it stays put
  const y = (await ph.box('input[value="mix"]')).y; await pick("band"); expect(Math.abs((await ph.box('input[value="mix"]')).y - y)).toBeLessThan(1);   // a new line from Picky never moves the choices
  await next(); await pick("advanced"); await next(); await pick("apple"); await next();
  await next(); expect(await say()).toMatch(/first name/i); await type("#su_name", "chris"); await pick("Guitar"); await fine(); await next();
  expect(await btn()).toBe("Skip for now"); await type("#su_band", "lupine friday"); expect(await btn()).toBe("Next"); await type("#su_person", "ainsley"); await fine(); await next();   // the name left in the box counts too
  await type("#su_client", "corner tap, harbor lights"); await tapOn(".qadd .btn"); await type("#su_client", "one more"); await next();
  await ph.run(() => { const c = D.clients[0]; (document.querySelector(`#wiz input[value="${c.id}"]`) as HTMLElement).id = "t_same"; }); await tapOn("#t_same"); await type("#su_venue", "lakeside inn"); await tapOn(".qadd .btn");
  await ph.run(() => { const s = document.querySelector("#su_venues select") as HTMLSelectElement; s.value = D.clients[1].id; s.dispatchEvent(new Event("change", { bubbles: true })); }); await fine(); await next();
  expect(await q()).toMatch(/important stuff/); await fine(); await next();
  const d = await ph.run(() => ({ name: D.settings.name, me: [D.musicians[0].name, D.musicians[0].inst], band: [D.bands[0].name, D.bands[0].lineups[0].members.length], cl: D.clients.map((c: any) => [c.name, (c.venueIds || []).map((i: string) => D.venues.find((v: any) => v.id === i).name)]), plays: D.settings.plays, level: D.settings.level, done: !!D.setup.done, tab: nav.tab, wiz: !!document.querySelector("#wiz"), inert: document.querySelector<HTMLElement>("#app")!.inert }));
  expect(d).toEqual({ name: "Chris", me: ["Chris", ["Guitar"]], band: ["Lupine Friday", 2], cl: [["Corner Tap", ["Corner Tap"]], ["Harbor Lights", ["Lakeside Inn"]], ["One More", []]], plays: "band", level: "advanced", done: true, tab: "gigs", wiz: false, inert: false });
  expect(await ph.run(() => document.querySelector(".fgig h2")!.textContent)).toBe("Nothing here yet"); await fine();
  await tapOn(".fgig .btn2"); expect(await ph.run(() => document.querySelector("#sheet h2")!.textContent)).toMatch(/gig/i);
});
test("solo in Drummer Mode skips bands and venues; closing half way keeps the place, and Home offers to pick it up", async () => {
  ph = await Phone.open("iPhone 14", true); await next(); await pick("solo"); await next(); await pick("simple"); await next(); await pick("paper"); await next(); await type("#su_name", "Sam"); await next();
  expect(await q()).toMatch(/books you/); await type("#su_client", "joes"); await tapOn(".wz-top .back:last-child");
  expect(await ph.run(() => [nav.tab, D.clients.length, !!document.querySelector("#wiz")])).toEqual(["home", 1, false]);
  await ph.page.reload(); await ph.wait(300); expect(await ph.run(() => !!document.querySelector("#wiz"))).toBe(false);   // it doesn't nag on every open
  await tapOn("#app .btn.sm"); expect(await q()).toMatch(/books you/); await next(); expect(await q()).toMatch(/important stuff/); await tapOn(".wz-top .back"); expect(await q()).toMatch(/books you/);
});
test("closing the app mid-setup reopens on the same question; running it again on real data removes nothing", async () => {
  ph = await Phone.open("iPhone 14", true); await next(); await pick("mix"); await next(); await ph.page.reload(); await ph.wait(300); expect(await q()).toMatch(/keep track/); await ph.close();
  ph = await Phone.open(); const n = () => ph.run(() => [D.gigs.length, D.clients.length, D.venues.length, D.bands.length, D.musicians.length]); const was = await n();
  await ph.run(() => { D.settings.sample = false; setupOpen(true); }); await ph.wait(200); await next(); await pick("mix"); await next(); await pick("advanced"); await next(); await pick("other"); await next(); await next(); await next(); await next(); await next(); await next();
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
  test("Coach can be switched off", async () => { ph = await Phone.open(); await ph.run(() => { D.settings.coachOff = true; tab("more"); }); expect(await ph.run(() => document.querySelectorAll(".mtab").length)).toBe(4); });
});
