// The made-up calendar in a locked preview: in by touch on a brand-new phone, through the app's own sorter, and out as person C.
import { readFileSync } from "node:fs";
import { afterAll, afterEach, beforeAll, beforeEach, expect, test } from "vitest";
import { LOCKED } from "./locked";
import { Phone, startAll, stopAll } from "./phone";
declare const D: any, PREVIEW: any, VERSION: any, KEY: any, IMP: any, CALQ: any, PERSONAS: any, SYNC: any, tab: any, calStart: any, save: any, wizClose: any, signedIn: any, api: any, ownKey: any, mc_on: any, store: any, venue: any, render: any, needsYou: any, kindsOf: any;
let ph: Phone, out: string[];
beforeAll(async () => { LOCKED.make(); await startAll(); }); afterAll(async () => { await stopAll(); LOCKED.drop(); });
beforeEach(async () => {
  ph = await Phone.open("iPhone 14", true, LOCKED.path); out = [];
  ph.page.on("request", r => { if (!/^http:\/\/127\.0\.0\.1[:/]|^(data|blob|about):|fonts\.(googleapis|gstatic)\.com/.test(r.url())) out.push(r.url()); });
});
afterEach(async () => { expect(out).toEqual([]); expect(ph.errors).toEqual([]); await ph.close(); });
const tapOn = async (sel: string, wait = 300) => { await ph.done(sel); await ph.run((s: string) => { const l = [...document.querySelectorAll(s)]; l[l.length - 1].scrollIntoView({ block: "center" }); }, sel); await ph.wait(50); const b = await ph.run((s: string) => { const l = [...document.querySelectorAll(s)], r = l[l.length - 1].getBoundingClientRect(); return { x: r.left + r.width / 2, y: r.top + r.height / 2 }; }, sel); await ph.down([b.x, b.y]); await ph.wait(30); await ph.up(); await ph.wait(wait); };
const text = (sel = "#sheet") => ph.run((s: string) => document.querySelector(s)!.textContent || "", sel);
const past = () => ph.run(() => { wizClose(); D.setup.done = "2026-12-22"; D.settings.name = "Pat"; D.settings.pickyBtn = true; save(); tab("gigs"); });
const queue = () => ph.run(() => (CALQ || []).length);
// The made-up calendar is only for the made-up people: a brand-new phone inside person A's own copy.
const asA = async () => { await ph.run(() => { localStorage.setItem(ownKey("gig-app-slot"), "A"); localStorage.setItem(ownKey("gig-app-picks"), '{"all":"0"}'); }); await ph.page.reload(); await ph.wait(300); };   // on today's app: these are its importer's screens

test("a brand-new phone: the calendar, a card, Later, Resume, step 2, the details", async () => {
  await asA(); await past(); expect(await text("#app")).toContain("Nothing here yet"); await ph.wait(200);
  await tapOn(`.fgig button[onclick="calStart()"]`); expect(await text()).toMatch(/Pick a calendar file/); expect(await ph.sideways()).toEqual({ wider: 0, scrolledX: 0, canPan: 0 });
  // In: the sure ones ticked, one question per kind of event it couldn't call.
  await tapOn("#mc_use", 500); expect(await text(".ov:last-child h2")).toBe("Gig or not?"); expect(await ph.sideways()).toEqual({ wider: 0, scrolledX: 0, canPan: 0 });
  expect(await ph.run(() => [IMP.evs.length, IMP.sel.size, IMP.qs.length, D.gigs.length])).toEqual([59, 40, 5, 0]); expect(await text("#imp_next")).toMatch(/I'm sure about 40 gigs already\. 5 questions left/); expect(await text("#imp_next")).toContain("Pinecone Inn");
  // A card answered, then Later: nothing is brought in, and it's all still waiting.
  await tapOn(`#imp_next button[onclick="impAnswer('gig')"]`); expect(await text("#imp_next")).toMatch(/4 questions left/); expect(await ph.run(() => IMP.sel.size)).toBe(42);
  await tapOn(`.ov:last-child button[onclick="sortLeave()"]`); expect(await ph.run(() => [document.querySelector("#sheet")!.innerHTML, D.gigs.length])).toEqual(["", 0]); expect(await queue()).toBe(59); expect(await text("#app")).toContain("59 calendar events waiting to be sorted");
  // The app closed and opened again: still waiting, with the answers.
  await ph.page.reload(); await ph.wait(500); expect(await queue()).toBe(59); expect(await text("#app")).toContain("59 calendar events waiting");
  // Back in, one card for later, one not a gig, then step 2.
  await tapOn(`button[onclick="calSort()"]`, 500); expect(await text("#imp_next")).toMatch(/5 questions left/);
  await tapOn(`#imp_next button[onclick="impAnswer('later')"]`); await tapOn(`#imp_next button[onclick="impAnswer('no')"]`); expect(await text("#imp_next")).toMatch(/3 questions left/);
  await tapOn("#imp_go", 600); expect(await text(".ov:last-child h2")).toBe("The details"); expect(await text("#b_titlet")).toBe("Soggy Paddle"); expect(await ph.sideways()).toEqual({ wider: 0, scrolledX: 0, canPan: 0 });
  expect(await ph.run(() => [D.gigs.length, D.gigs.filter((g: any) => g.needsInfo).length, D.gigs.every((g: any) => g.calKey)])).toEqual([40, 40, true]); expect(await queue()).toBe(5);
  // The first set filled in and saved; Later leaves the rest.
  await ph.run(() => { (document.querySelector("#b_pay") as HTMLInputElement).value = "150"; }); await tapOn("#b_save", 500);
  expect(await ph.run(() => D.gigs.filter((g: any) => g.title === "Soggy Paddle").map((g: any) => [g.needsInfo, g.pay, D.clients.find((c: any) => c.id === g.clientId).name].join()).filter((x: string, i: number, l: string[]) => l.indexOf(x) === i))).toEqual([",150,The Soggy Paddle"]);
  await tapOn(`.ov:last-child button[onclick="bLeave()"]`); expect(await text("#needs")).toBeTruthy(); expect(await text("#app")).toContain("Resume sorting");
  // Reopening the whole calendar: nothing is asked of a server, and what's in is marked as in.
  await ph.run(() => tab("settings")); await ph.wait(200); await tapOn("#mc_resume", 600); expect(await ph.run(() => [IMP.resume, IMP.evs.length, IMP.evs.filter((e: any) => e.have).length, IMP.qs.length])).toEqual([true, 59, 40, 4]);
});

test("person C is exactly what this path leaves behind when only the sure gigs go in", async () => {
  await asA(); await past(); await ph.run(() => calStart()); await ph.wait(300); await tapOn("#mc_use", 500); await tapOn("#imp_go", 600);
  const got = await ph.run(() => {
    const look = (d: any) => ({ gigs: d.gigs.map((g: any) => ({ ...g, id: "", venueId: (d.venues.find((v: any) => v.id === g.venueId) || {}).name || "" })), cal: { ...d.cal, seen: Object.entries(d.cal.seen).sort() }, venues: d.venues.map((v: any) => ({ ...v, id: "" })), clients: d.clients, links: d.links });
    const c = PERSONAS.find((p: any) => p.id === "C").make(); return JSON.parse(JSON.stringify([look(D), look(c)]));
  });
  expect(got[1]).toEqual(got[0]); expect(got[1].gigs.length).toBe(40); expect(await queue()).toBe(6);
});

test("person C on the phone: the six open questions are back in Needs you", async () => {
  await ph.run(() => { localStorage.setItem(ownKey("gig-app-slot"), "C"); localStorage.setItem(ownKey("as-C-gig-app-data"), JSON.stringify(PERSONAS.find((p: any) => p.id === "C").make())); }); await ph.page.reload(); await ph.wait(500);
  expect(await ph.run(() => [D.settings.name, D.gigs.length, mc_on(), !!document.querySelector("#wiz")])).toEqual(["Juniper", 40, true, false]); expect(await queue()).toBe(6); expect(await text("#app")).toContain("6 other calendar events might be gigs");
  // While the 40 still wait to be tidied, the row just asks; once they're done it says so, so the six don't read as unfinished work.
  expect(await text("#app")).toContain("Gig or not? One tap each");
  await ph.run(() => { D.gigs.forEach((g: any) => { delete g.needsInfo; }); save(); }); await ph.wait(300); expect(await text("#app")).toContain("Your gigs are all set. These are extras: gig or not?");
  await ph.run(() => { D.gigs.forEach((g: any) => { g.needsInfo = true; }); save(); }); await ph.wait(300);
  // Nine days on, the calendar is the same one: nothing moved, nothing added, nothing dropped.
  const was = await ph.run(() => JSON.stringify(D.gigs)); await ph.page.clock.setFixedTime(new Date("2026-12-31T12:00:00")); await ph.page.reload(); await ph.wait(500); expect(await ph.run(() => JSON.stringify(D.gigs))).toBe(was); expect(await queue()).toBe(6);
});

test("it never mixes with gigs of your own, and the real app doesn't have it", async () => {
  await past(); await ph.run(() => { D.gigs.push({ id: "mine", title: "Mine", date: "2026-12-30", start: "19:00", end: "22:00", act: "solo", pay: 100, status: "booked", clientId: "", venueId: "", payments: [], payouts: [] }); save(); calStart(); }); await ph.wait(300);
  expect(await ph.run(() => !!document.querySelector("#mc_use"))).toBe(false); expect(await text()).toMatch(/only for the made-up people/);
  const real = await Phone.open("iPhone 14"); expect(await real.run(() => { D.cal.made = "2026-12-22"; tab("settings"); return [mc_on(), !!document.querySelector("#mc_use, #mc_resume")]; })).toEqual([false, false]); expect(real.errors).toEqual([]); await real.close();
});

test("the locked copy keeps every promise the published previews make", async () => {
  // The same checks as tests/touch/preview.test.ts, on a copy that isn't published.
  const v = LOCKED.v, app = v.split(".8")[0];   // its folder has this run's number on the end, the app inside is this build
  expect(await ph.run(() => [PREVIEW, "v" + VERSION, !!document.querySelector("#wiz")])).toEqual([v, app, true]); expect(await text("#wiz")).not.toContain("already have an account");
  await ph.run(() => { localStorage.setItem("gig-app-token", "tok"); localStorage.setItem("gig-app-data", "real"); wizClose(); D.settings.name = "Pat"; D.setup.done = 1; save(); }); await ph.wait(1500);
  expect(await ph.run(() => [signedIn(), localStorage.getItem("gig-app-data"), KEY])).toEqual([false, "real", `preview-${v}-gig-app-data`]); expect(await ph.run(() => api("/api/me").then(() => "", (e: any) => e.message))).toMatch(/preview/);
  await ph.page.reload(); await ph.wait(300); expect(await ph.run(() => [D.settings.name, VERSION])).toEqual(["Pat", app.slice(1)]); await ph.run(() => tab("settings")); expect(await text("#app")).toContain(`This is a preview (${v})`);
  await ph.run(() => { tab("gigs"); calStart(); }); await ph.wait(400); expect(await text()).toMatch(/Pick a calendar file/); expect(await ph.sideways()).toEqual({ wider: 0, scrolledX: 0, canPan: 0 });
  expect(readFileSync(`dist/preview/${v}/sw.js`, "utf8")).toContain(`"${app}"`);
});
