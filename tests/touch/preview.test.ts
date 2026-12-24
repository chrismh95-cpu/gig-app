// The locked preview copies people get a link to: they open, stay on their version, and live apart from the real app.
import { readdirSync, readFileSync } from "node:fs";
import { afterAll, beforeAll, expect, test } from "vitest";
import { Phone, startAll, stopAll } from "./phone";
declare const D: any, PREVIEW: any, VERSION: any, save: any, tab: any, wizClose: any, signedIn: any, api: any, calStart: any, KEY: any;
beforeAll(startAll); afterAll(stopAll);
for (const v of readdirSync("public/preview")) test(`preview ${v}`, async () => {
  const ph = await Phone.open("iPhone 14", true, `preview/${v}/`), asked: string[] = []; ph.page.on("request", r => { if (/workers\.dev/.test(r.url())) asked.push(r.url()); });
  expect(await ph.run(() => [PREVIEW, "v" + VERSION, !!document.querySelector("#wiz")])).toEqual([v, v, true]); expect(await ph.run(() => document.querySelector("#wiz")!.textContent)).not.toContain("already have an account");
  // Someone signed in to the real app on the same phone: neither side sees the other's things.
  await ph.run(() => { localStorage.setItem("gig-app-token", "tok"); localStorage.setItem("gig-app-data", "real"); wizClose(); D.settings.name = "Pat"; D.setup.done = 1; save(); }); await ph.wait(1500);
  expect(await ph.run(() => [signedIn(), localStorage.getItem("gig-app-data"), KEY])).toEqual([false, "real", `preview-${v}-gig-app-data`]); expect(await ph.run(() => api("/api/me").then(() => "", (e: any) => e.message))).toMatch(/preview/);
  await ph.page.reload(); await ph.wait(300); expect(await ph.run(() => [D.settings.name, VERSION])).toEqual(["Pat", v.slice(1)]); await ph.run(() => tab("settings")); expect(await ph.run(() => document.querySelector("#app")!.textContent)).toContain(`This is a preview (${v})`);
  await ph.run(() => { tab("gigs"); calStart(); }); await ph.wait(400); expect(await ph.run(() => document.querySelector("#sheet")!.textContent)).toMatch(/Pick a calendar file/); expect(await ph.sideways()).toEqual({ wider: 0, scrolledX: 0, canPan: 0 }); expect(asked).toEqual([]); expect(ph.errors).toEqual([]);
  // A copy made for friends since v0.61 is the app and nothing else: no bars, no Dev page, not a word about them.
  if (v === "v0.61") for (const t of ["home", "gigs", "people", "money", "more", "settings"]) { await ph.run((t: string) => { (window as any).closeSheet(); tab(t); }, t); await ph.wait(100); expect([t, await ph.run(() => [document.querySelectorAll("#dv_door,.dv-as").length, /Dev page|Try it as/.test(document.body.innerText), (window as any).eval("vBarsOn()")])]).toEqual([t, [0, false, false]]); }
  expect(readFileSync(`public/preview/${v}/sw.js`, "utf8")).toContain(`"${v}"`); await ph.close();
});
