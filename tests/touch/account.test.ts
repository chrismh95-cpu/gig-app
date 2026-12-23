// The account screens, tapped through against a pretend server that remembers what it was asked.
import { afterAll, afterEach, beforeAll, expect, test } from "vitest";
import { Phone, startAll, stopAll } from "./phone";
declare const tab: any, accountSheet: any, signedIn: any, closeSheet: any, render: any, save: any, sample: any, nav: any; declare let D: any, SYNC: any;
let ph: Phone, asked: any[], online: any;
beforeAll(startAll); afterAll(stopAll);
afterEach(async () => { expect(ph.errors).toEqual([]); await ph.close(); });
const tapOn = async (sel: string) => { await ph.done(sel); await ph.run((s: string) => document.querySelector(s)!.scrollIntoView({ block: "center" }), sel); await ph.wait(40); const b = await ph.box(sel); await ph.down([b.cx, b.cy]); await ph.wait(30); await ph.up(); await ph.wait(350); };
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
// What ends up in the account.
const join = async (mode: string) => { await ph.run((m: string) => { tab("settings"); accountSheet(m); }, mode); await ph.wait(400); await type("#a_email", "a@example.com"); await type("#a_pw", "password-1"); await tapOn("#a_go"); await ph.wait(500); };
const made = (d: any) => [...d.gigs, ...d.clients, ...d.venues, ...d.bands].filter((x: any) => x.demo).length;
test("a brand-new visitor: no name, no gigs, asked for theirs; signing up saves an empty app", async () => {
  await open({ fresh: true }); expect(await ph.run(() => [D.settings.name, D.gigs.length, D.clients.length, !!document.querySelector("#wiz")])).toEqual(["", 0, 0, true]);
  await ph.run(() => (window as any).eval(`wizLater()`)); await join("up"); await ph.wait(1500); expect([online.gigs.length, online.clients.length, online.settings.name, !!online.settings.sample]).toEqual([0, 0, "", false]);
});
test("signing up from the sample: none of it is saved, and the startup asks who you are", async () => {
  await open({ signedIn: false }); expect(await ph.run(() => document.querySelector("#app h1")!.textContent)).toBe("Hey Sunny"); await join("up"); await ph.wait(1500);
  expect([online.gigs.length, online.clients.length, online.bands.length, online.venues.length, online.musicians.length, online.settings.name, online.settings.business, !!online.settings.sample]).toEqual([0, 0, 0, 0, 1, "", "", false]); expect(await ph.run(() => [!!document.querySelector("#wiz"), D.gigs.length])).toEqual([true, 0]);
});
test("signing up from the sample with a gig of your own on top: just yours is saved", async () => {
  await open({ signedIn: false }); await ph.run(() => { D.gigs.push({ id: "own1", title: "My Real One", date: "2027-01-05", start: "19:00", end: "", act: "solo", pay: 200, status: "booked", clientId: D.clients[0].id, venueId: "", roomId: "", payments: [], payouts: [], invoice: null }); save(); }); await join("up"); await ph.wait(1500); expect(online.gigs.map((g: any) => [g.id, g.clientId])).toEqual([["own1", ""]]); expect(made(online)).toBe(0);
});
test("signing up with real data on the phone: all of it goes up", async () => { await open({ signedIn: false }); const n = await ph.run(() => { D.settings.sample = false; D.settings.name = "Dana"; save(); return [D.gigs.length, D.clients.length]; }); await join("up"); await ph.wait(1500); expect([online.gigs.length, online.clients.length]).toEqual(n); expect(online.settings.name).toBe("Dana"); expect(await ph.run(() => !!document.querySelector("#wiz"))).toBe(false); });
test("an older sample can't be told apart, so you're asked; both answers work", async () => {
  for (const [btn, n] of [["#ask_yes", 0], ["#ask_no", 1]] as const) { await open({ signedIn: false }); const all = await ph.run(() => { [D.gigs, D.clients, D.venues, D.bands, D.musicians].forEach((l: any) => l.forEach((x: any) => delete x.demo)); save(); return D.gigs.length; }); await join("up"); expect(await q()).toBe("Start your account empty?"); await tapOn(btn); await ph.wait(1800); expect(online.gigs.length).toBe(n ? all : 0); if (!n) await ph.close(); }
});
test("an existing user signing in from the sample gets their own gigs, unasked and unchanged", async () => {
  await open({ signedIn: false }); online = { ...(await ph.run(() => { const d = sample(); d.settings.sample = false; d.settings.name = "Dana"; d.gigs = d.gigs.slice(0, 3); return d; })) }; const was = JSON.stringify(online.gigs.map((g: any) => g.id)); await join("in"); expect(await q()).toBeUndefined(); expect(await ph.run(() => [D.settings.name, JSON.stringify(D.gigs.map((g: any) => g.id)), !!document.querySelector("#wiz")])).toEqual(["Dana", was, false]);
});
test("Start fresh: a name from the sample goes, a name you typed stays; the sample never replaces an account", async () => {
  await open({ signedIn: false }); const go = async () => { await ph.run(() => { (window as any).eval("startFresh()"); }); await ph.wait(200); await tapOn("#ask_yes"); return ph.run(() => [D.settings.name, D.musicians[0].name, D.settings.business, D.gigs.length]); };
  expect(await go()).toEqual(["", "Me", "", 0]); await ph.run(() => (window as any).eval(`wizClose();D=sample();D.settings.name="Dana";save()`)); expect(await go()).toEqual(["Dana", "Dana", "", 0]);
  await ph.run(() => { (window as any).eval("wizClose()"); localStorage.setItem("gig-app-token", "tok"); SYNC = { version: 1 }; (window as any).eval("loadSample()"); }); await ph.wait(200); expect(await q()).toBe("Sign out first"); await tapOn("#ask_yes"); expect(await ph.run(() => D.gigs.length)).toBe(0);
});
test("a calendar file opened on the sample: the real gigs replace the made-up ones", async () => {
  await open({ signedIn: false }); await ph.run(() => (window as any).eval(`D.settings.name="Dana";addCalGig({key:"k|1",title:"Real Night",date:"2026-12-30",start:"19:00",end:"22:00",location:"",desc:"",pay:0},"b_ph");save()`)); expect(await ph.run(() => [D.gigs.map((g: any) => [g.title, g.act]), D.clients.length, D.settings.name, D.settings.sample])).toEqual([[["Real Night", "solo"]], 0, "Dana", false]);
});
