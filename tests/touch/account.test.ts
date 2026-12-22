// The account screens, tapped through against a pretend server that remembers what it was asked.
import { afterAll, afterEach, beforeAll, expect, test } from "vitest";
import { Phone, startAll, stopAll } from "./phone";
declare const tab: any, accountSheet: any, signedIn: any, closeSheet: any, render: any, save: any, sample: any, nav: any; declare let D: any, SYNC: any;
let ph: Phone, asked: any[], online: any;
beforeAll(startAll); afterAll(stopAll);
afterEach(async () => { expect(ph.errors).toEqual([]); await ph.close(); });
const tapOn = async (sel: string) => { await ph.run((s: string) => document.querySelector(s)!.scrollIntoView({ block: "center" }), sel); await ph.wait(40); const b = await ph.box(sel); await ph.down([b.cx, b.cy]); await ph.wait(30); await ph.up(); await ph.wait(350); };
const row = async (text: string) => { await ph.run((t: string) => { document.querySelector("#t_row")?.removeAttribute("id"); [...document.querySelectorAll("#app .row, #sheet .back")].find(e => e.textContent!.includes(t))!.id = "t_row"; }, text); await tapOn("#t_row"); };
const type = (s: string, v: string) => ph.page.fill(s, v), title = () => ph.run(() => document.querySelector(".ov:last-child h2")?.textContent), q = () => ph.run(() => document.querySelector("#ask_t")?.textContent), toastText = () => ph.run(() => document.querySelector(".toast")?.textContent);
const last = (path: string) => asked.filter(a => a.path === path).pop()?.body;
async function open(o: { owner?: boolean; fresh?: boolean; signedIn?: boolean } = {}) {
  asked = []; online = null; ph = await Phone.open("iPhone SE", o.fresh);
  await ph.page.route("https://gig-app-api.chrismh95.workers.dev/**", r => {
    const path = new URL(r.request().url()).pathname, m = r.request().method(), body = r.request().postDataJSON?.() ?? null; asked.push({ path, m, body });
    let s = 200, a: any = { ok: true };
    if (/login|signup|reset$/.test(path)) a = { token: "t".repeat(8), email: body.email };
    else if (path === "/api/data") { if (m === "PUT") { online = body.data; a = { version: 2 }; } else a = { data: online, version: 1 }; }
    else if (path === "/api/calendars") a = { urls: [] }; else if (path === "/api/me") a = { feed: "", ai: false, aiLeft: 0, owner: !!o.owner };
    else if (body?.current !== undefined && body.current !== "password-1") { s = 403; a = { error: "That's not your current password." }; } else if (path === "/api/reset-code") a = { code: "ABCDE-FGHJK", email: body.email, minutes: 60 };
    r.fulfill({ status: s, headers: { "access-control-allow-origin": "*", "access-control-allow-headers": "*", "access-control-allow-methods": "*" }, contentType: "application/json", body: JSON.stringify(a) });
  });
  if (o.signedIn !== false && !o.fresh) { await ph.run((own: boolean) => { D.settings.sample = false; localStorage.setItem("gig-app-token", "tok"); SYNC = { email: "a@example.com", version: 1, owner: own }; tab("settings"); }, !!o.owner); await ph.wait(200); }
}
const fine = async () => expect(await ph.sideways()).toEqual({ wider: 0, scrolledX: 0, canPan: 0 });

test("change password: a wrong current one is explained and keeps you signed in and typing", async () => {
  await open(); await fine(); await row("Change password"); await type("#ac_cur", "nope"); await type("#ac_new", "password-2"); await tapOn("#ac_go"); expect(await toastText()).toMatch(/not your current password/); expect(await ph.run(() => [signedIn(), (document.querySelector("#ac_new") as any).value])).toEqual([true, "password-2"]);
  await type("#ac_cur", "password-1"); await tapOn("#ac_go"); expect(last("/api/password")).toEqual({ current: "password-1", password: "password-2" }); expect(await ph.run(() => document.querySelector("#sheet")!.innerHTML)).toBe(""); expect(await ph.run(() => signedIn())).toBe(true); expect(await ph.run(() => document.querySelector("#app")!.textContent)).not.toContain("Reset code for a friend");
});
test("sign out everywhere asks first and leaves the phone's copy alone", async () => {
  await open(); const n = await ph.run(() => D.gigs.length); await row("Sign out everywhere"); await tapOn("#ask_no"); expect(await ph.run(() => signedIn())).toBe(true); await row("Sign out everywhere"); await tapOn("#ask_yes"); expect(last("/api/logout-all")).toBeDefined(); expect(await ph.run(() => [signedIn(), D.gigs.length])).toEqual([false, n]);
});
test("delete my account: password, are you sure, then keep the phone's copy", async () => {
  await open(); const n = await ph.run(() => D.gigs.length); await row("Delete my account"); await tapOn("#ac_go"); expect(last("/api/account/delete")).toBeUndefined(); await type("#ac_cur", "password-1"); await tapOn("#ac_go"); expect(await q()).toMatch(/for good/); await tapOn("#ask_no"); expect(last("/api/account/delete")).toBeUndefined();
  await tapOn("#ac_go"); await tapOn("#ask_yes"); expect(last("/api/account/delete")).toEqual({ current: "password-1" }); expect(await q()).toBe("Your account is deleted"); await tapOn("#ask_yes"); expect(await ph.run(() => [signedIn(), D.gigs.length])).toEqual([false, n]);
});
test("delete my account: erasing the phone's copy asks once more and leaves nothing, name included", async () => {
  await open(); await row("Delete my account"); await type("#ac_cur", "password-1"); await tapOn("#ac_go"); await tapOn("#ask_yes"); await tapOn("#ask_no"); expect(await q()).toMatch(/Erase this phone/); await tapOn("#ask_yes"); expect(await ph.run(() => [D.gigs.length, D.clients.length, D.settings.name, D.settings.sample, !!document.querySelector("#wiz")])).toEqual([0, 0, "", false, true]);
});
test("forgot password: code and a new password sign you in; the owner's side makes the code", async () => {
  await open({ signedIn: false }); await ph.run(() => { D.settings.sample = false; tab("settings"); accountSheet("in"); }); await ph.wait(400); await type("#a_email", "a@example.com"); await row("Forgot your password?"); expect(await title()).toBe("Forgot your password"); await type("#a_code", "abcde-fghjk"); await type("#a_pw", "password-2"); await fine(); await tapOn("#a_go"); expect(last("/api/reset")).toEqual({ email: "a@example.com", password: "password-2", code: "abcde-fghjk" }); expect(await ph.run(() => signedIn())).toBe(true);
  await ph.close(); await open({ owner: true }); await row("Reset code for a friend"); await type("#ac_email", "friend@example.com"); await type("#ac_cur", "password-1"); await tapOn("#ac_go"); expect(await ph.run(() => document.querySelector("#ac_out")!.textContent)).toMatch(/ABCDE-FGHJK.*friend@example\.com.*once/);
});
test("the notes sit where each choice is made: signing up, AI sorting, the home address, linking a calendar", async () => {
  await open({ signedIn: false }); const text = (s: string) => ph.run((s: string) => document.querySelector(s)!.textContent!, s);
  await ph.run(() => accountSheet("up")); expect(await text("#sheet")).toMatch(/Other people using the app can't see.*person who runs it technically can/); expect(await text("#sheet")).not.toContain("Only you"); await fine();
  await ph.run(() => { closeSheet(); tab("profile"); }); expect(await text("#app")).toMatch(/home address and your venues' addresses are sent to two outside map services/); await fine();
  await ph.run(() => { localStorage.setItem("gig-app-token", "tok"); SYNC = { ai: true, aiLeft: 3 }; tab("settings"); }); expect(await text("#app")).toMatch(/Anyone who has a public calendar's link can see everything.*saved on this app's server.*only your gigs/); await fine();
  await ph.run(() => (window as any).eval("calStart()")); await ph.wait(400); expect(await text("#calstart")).toMatch(/only your gigs/);
  await ph.run(() => (window as any).eval(`closeSheet();IMP={evs:[{key:"a",title:"A",date:"2026-12-30",start:"",location:""}],sel:new Set(),q:"",range:"all",filter:"all",qs:[],fromCal:true};impSheet()`)); await ph.wait(400); expect(await text("#imp_next")).toMatch(/title, times, place and notes, plus your client, venue and band names.*Claude.*Anthropic/); await fine();
});
