// The preview and the real app share one address on a phone, so they share storage. This is the promise that the preview
// never touches the real app's side: marker values sit in the real app's keys (and in an older preview's), every control on
// the Dev page is used, a backup is restored, Start fresh is run, and at the end every marker is as it was and nothing new
// exists outside this preview's own prefix. STORE_V=v100.1 runs it on that locked folder (dist/preview/v100.1/, there after
// "npm run freeze" + a build); without it, on a locked copy of this build with a few made-up choices on its bars.
import { afterAll, beforeAll, expect, test } from "vitest";
import { Phone, startAll, stopAll } from "./phone";
import { dropCopies, lockedCopy } from "./locked";
declare const D: any, SLOT: any, KEY: any, tab: any, wizClose: any, save: any, nav: any, themeSet: any, tipOff: any, tipsAgain: any, calStart: any, closeSheet: any;
let ph: Phone, V = "";
beforeAll(async () => { await startAll(); V = process.env.STORE_V || lockedCopy(true); }); afterAll(async () => { await stopAll(); dropCopies(); });
const MARK: Record<string, string> = {
  "gig-app-data": `{"marker":"the real app's gigs"}`, "gig-app-token": "marker-token", "gig-app-sync": `{"marker":"sync"}`, "gig-app-theme": "light", "gig-app-tips": `{"marker":1}`,
  "preview-v0.49-gig-app-data": `{"marker":"an older preview"}`, "gig-app-picks": "marker-picks", "gig-app-slot": "D", "gig-app-bars": "off", "gig-app-judge": "0", "gig-app-data-unreadable": "marker-unreadable",
};
const SESS: Record<string, string> = { "gig-app-resume": "marker-resume" };
const js = (c: string) => ph.run((c: string) => (window as any).eval(c), c);
const has = (s: string) => ph.run((s: string) => !!document.querySelector(s), s);
const tapOn = async (sel: string) => { await ph.run((s: string) => document.querySelector(s)!.scrollIntoView({ block: "center" }), sel); await ph.wait(80); const b = await ph.box(sel); await ph.down([b.cx, b.cy]); await ph.wait(30); await ph.up(); await ph.wait(330); };
const settled = async () => { await ph.page.waitForFunction(() => !(window as any).wasOpen && !!document.querySelector("#app")?.innerHTML && !!document.querySelector("#tabs")?.innerHTML); await ph.wait(250); };
const reopens = async (tap: () => Promise<unknown>) => { await js("window.wasOpen=1"); await tap(); await settled(); };
const dev = async () => { await ph.run(() => tab("dev")); await ph.wait(150); };
const yes = async (reopen = false) => { await ph.page.waitForSelector("#ask_yes"); if (reopen) await reopens(() => tapOn("#ask_yes")); else await tapOn("#ask_yes"); };
// Every marker as it was, and nothing outside this preview's prefix but the markers.
const untouched = async (after: string) => {
  if (process.env.STORE_SAY) console.log("storage test:", after);
  const got = await ph.run((v: string) => { const out = (s: Storage) => Object.fromEntries(Object.keys(s).filter(k => !k.startsWith(`preview-${v}-`)).sort().map(k => [k, s.getItem(k)])); return [out(localStorage), out(sessionStorage)]; }, V);
  expect([after, got[0]]).toEqual([after, Object.fromEntries(Object.entries(MARK).sort(([a], [b]) => a < b ? -1 : 1))]); expect([after, got[1]]).toEqual([after, SESS]);
};

test(`${process.env.STORE_V || "this build, locked"}: every Dev control, a restore and Start fresh leave the real app's storage exactly as it was`, async () => {
  const asked: string[] = [];
  ph = await Phone.open("iPhone 14", true, `preview/${V}/`); ph.page.on("request", r => { if (!/^http:\/\/127\.0\.0\.1[:/]|^(data|blob|about):|fonts\.(googleapis|gstatic)\.com/.test(r.url())) asked.push(r.url()); });
  // The real app's things are on the phone before the preview opens.
  await ph.run(([m, s]: any) => { Object.entries(m).forEach(([k, v]) => localStorage.setItem(k, v as string)); Object.entries(s).forEach(([k, v]) => sessionStorage.setItem(k, v as string)); }, [MARK, SESS]);
  await ph.page.reload(); await settled(); await untouched("opening");
  expect(await ph.run(() => [SLOT, KEY])).toEqual(["", `preview-${V}-gig-app-data`]);   // the real app's "slot" and "judge" marks mean nothing here
  await ph.run(() => { wizClose(); D.setup.done = 1; D.settings.name = "Pat"; D.settings.pickyBtn = true; save(); }); await untouched("setup");

  // Try it as: each of the four, something changed as each, start one over, and back to My own data.
  await dev(); const who = await ph.run(() => [...document.querySelectorAll(".dv-p")].map(e => e.getAttribute("data-who") || "")); expect(who.filter(Boolean).length).toBe(4);
  for (const p of who.filter(Boolean)) {
    await reopens(() => tapOn(`.dv-p[data-who="${p}"]`)); expect(await ph.run(() => SLOT)).toBe(p);
    await js(`wizClose();D.settings.pickyBtn=true;D.settings.note="as ${p}";save()`); await untouched("as " + p);
    // The made-up calendar, where it's offered.
    await ph.run(() => { tab("gigs"); calStart(); }); await ph.wait(350); if (await has("#mc_use")) { await tapOn("#mc_use"); await ph.wait(500); } await ph.run(() => closeSheet()); await ph.wait(200); await untouched("calendar as " + p); await dev();
  }
  await tapOn("#dv_over"); await yes(true); await untouched("start a person over");

  // Every choice on every page, the bars hidden and back, picks copied and pasted.
  const every = await ph.run(() => [...document.querySelectorAll(".dv-o[data-pick]")].map(e => e.getAttribute("data-pick")!)), picks = every.filter(p => !/^0/.test(p)), whole = every.filter(p => /^0[B-H]/.test(p));
  for (const p of picks) { await dev(); if (await ph.run((p: string) => document.querySelector(`.dv-o[data-pick="${p}"]`)!.classList.contains("on"), p)) continue; await reopens(() => tapOn(`.dv-o[data-pick="${p}"]`)); }
  // Every whole version of the app: switch to it, go through its tabs and its setup, and nothing of the real app's has moved.
  for (const p of whole) {
    await dev(); await reopens(() => tapOn(`.dv-o[data-pick="${p}"]`));
    for (const t of ["home", "gigs", "people", "money", "more", "admin", "options", "profile", "settings"]) { await ph.run((t: string) => tab(t), t); await ph.wait(120); }
    await js("gigForm()"); await ph.wait(250); await js("closeSheet();setupOpen()"); await ph.wait(300); await js("wizClose()"); await untouched("whole app " + p);
  }
  if (whole.length) { await dev(); await reopens(() => tapOn(`.dv-o[data-pick="0A"]`)); }
  await untouched("picks"); await dev();
  await tapOn("#dv_hide"); await untouched("bars hidden"); await tapOn("#dv_hide"); await js("dv_copy()"); await ph.wait(100);
  if (picks.length) { await ph.page.fill("#dv_paste", picks.filter(p => /A$/.test(p)).join(" ")); await js("window.wasOpen=1;dv_paste()"); await ph.wait(600); await ph.page.waitForFunction(() => !!document.querySelector("#app")?.innerHTML); await ph.wait(300); }
  await untouched("copy and paste picks");
  // Looks, once there are any: every one of them.
  await dev(); const looks = await ph.run(() => [...document.querySelectorAll(".dv-lk")].map(e => (e as HTMLElement).dataset.lk!)); if (process.env.NEED_LOOKS) expect(looks.length, "the looks are on the Dev page").toBeGreaterThan(+process.env.NEED_LOOKS);   // NEED_LOOKS=3: a build that should have three looks
  const again = async () => { await ph.wait(500); await ph.page.waitForFunction(() => !!document.querySelector("#app")?.innerHTML && !!document.querySelector("#tabs")?.innerHTML); await ph.wait(250); };
  for (const l of looks.length ? [...looks.filter(Boolean), ""] : []) {   // each look, how it talks both ways, and back to Standard at the end
    await dev(); await js("window.wasOpen=1"); await tapOn(`.dv-lk[data-lk="${l}"]`); await again(); expect(await ph.run(() => document.documentElement.dataset.look || "")).toBe(l);
    for (let i = 0; i < 2; i++) { await dev(); if (!(await ph.run(() => !!document.querySelector(".dv-voice button:not(.on)")))) break; await tapOn(".dv-voice button:not(.on)"); await again(); }
  }
  await untouched("looks");
  // Light, dark, and Picky's put-away tips.
  await ph.run(() => { themeSet("dark"); themeSet("light"); themeSet("auto"); tipOff("made-up-tip", null); }); await untouched("theme and tips"); await ph.run(() => tipsAgain()); await untouched("tips again");

  // Load my backup (Dev page), then Restore from a backup (Settings), as a made-up person and in My own data.
  const file = await ph.run(() => JSON.stringify({ app: "gig-app", version: 1, data: { ...JSON.parse(JSON.stringify(D)), fromLater: 1 } })), buf = { name: "backup.json", mimeType: "application/json", buffer: Buffer.from(file) };
  await dev(); await ph.page.setInputFiles("#dv_file", buf); await ph.wait(250); await yes(true); expect(await ph.run(() => SLOT)).toBe(""); await untouched("load my backup");
  for (const p of ["", who.filter(Boolean)[1]]) {
    await dev(); if (p) await reopens(() => tapOn(`.dv-p[data-who="${p}"]`));
    await ph.run(() => tab("settings")); await ph.wait(200); await ph.page.setInputFiles(`input[onchange^="importBackup"]`, buf); await ph.wait(250); await yes(); await ph.wait(300); await untouched("restore, as " + (p || "me"));
    // Start fresh: the setup comes up over an empty app.
    await ph.run(() => tab("settings")); await ph.wait(150); await js("startFresh();0"); await yes(); await ph.wait(500); expect(await ph.run(() => [D.gigs.length, !!document.querySelector("#wiz")?.innerHTML])).toEqual([0, true]); await untouched("start fresh, as " + (p || "me"));
    await ph.run(() => { wizClose(); D.setup.done = 1; D.settings.pickyBtn = true; save(); });
  }
  // Reset, last.
  await dev(); await tapOn("#dv_reset"); await yes(true); expect(await ph.run(() => [SLOT, nav.tab])).toEqual(["", "dev"]); await untouched("reset");
  await ph.page.reload(); await settled(); await untouched("opening again");
  expect(asked).toEqual([]); expect(ph.errors).toEqual([]); await ph.close();
}, +(process.env.STORE_MS || 240000));
