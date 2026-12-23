// The Dev page and the A · B bars: only in a locked preview, never for the testers, never in the live app.
import { afterAll, afterEach, beforeAll, expect, test } from "vitest";
import { Phone, startAll, stopAll } from "./phone";
import { dropCopies, lockedCopy } from "./locked";
declare const D: any, PREVIEW: any, KEY: any, SLOT: any, PERSONAS: any, OUTBOX: any, tab: any, wizClose: any, save: any, nav: any, calStart: any, signedIn: any, api: any;
let ph: Phone, V = "", asked: string[] = [];
beforeAll(async () => { await startAll(); V = lockedCopy(true); }); afterAll(async () => { await stopAll(); dropCopies(); });
afterEach(async () => { expect(ph.errors).toEqual([]); expect(asked).toEqual([]); await ph.close(); });
const K = (k: string) => `preview-${V}-${k}`, get = (k: string) => ph.run((k: string) => localStorage.getItem(k), k), js = (c: string) => ph.run((c: string) => (window as any).eval(c), c);
const text = (s: string) => ph.run((s: string) => document.querySelector(s)?.textContent ?? "", s);
const tapOn = async (sel: string) => { await ph.run((s: string) => document.querySelector(s)!.scrollIntoView({ block: "center" }), sel); await ph.wait(80); const b = await ph.box(sel); await ph.down([b.cx, b.cy]); await ph.wait(30); await ph.up(); await ph.wait(330); };
// A tap that ends in the app reopening itself.
const reopens = async (tap: () => Promise<unknown>) => { await js("window.wasOpen=1"); await tap(); await ph.page.waitForFunction(() => !(window as any).wasOpen && !!document.querySelector("#app")?.innerHTML && !!document.querySelector("#tabs")?.innerHTML); await ph.wait(250); };
const open = async (path = `preview/${V}/`, device = "iPhone 14") => {
  asked = []; ph = await Phone.open(device, true, path); ph.page.on("request", r => { if (!/127\.0\.0\.1|fonts\.g|^(data|blob):/.test(r.url())) asked.push(r.url()); });
  await ph.run(() => { wizClose(); D.setup.done = 1; D.settings.name = "Pat"; D.settings.pickyBtn = true; D.settings.keepMe = "mine"; save(); });   // My own data, with something of mine in it
};
const named = (id: string) => ph.run((id: string) => "Trying it as: " + PERSONAS.find((p: any) => p.id === id).name, id);   // whatever the four are called
const h1 = () => text("#app h1"), bars = () => ph.run(() => [...document.querySelectorAll(".vbar")].map(b => b.querySelector("b")!.textContent + [...b.querySelectorAll("button")].map(x => x.firstChild!.textContent).join("") + " " + b.querySelector(".on")!.firstChild!.textContent));
// Nothing panned sideways, no box that scrolls on its own, nothing on top of anything else, no words cut off or running into each other.
const fine = async () => {
  expect(await ph.sideways()).toEqual({ wider: 0, scrolledX: 0, canPan: 0 });
  expect(await ph.run(() => {
    const out: string[] = [], els = (s: string) => [...document.querySelectorAll<HTMLElement>("#app " + s)].filter(e => e.getClientRects().length && !e.closest("details:not([open])")), name = (e: Element) => e.className + " " + e.textContent!.slice(0, 20);
    document.querySelectorAll("#app *").forEach(e => { const o = getComputedStyle(e).overflowY; if (/auto|scroll/.test(o) && e.scrollHeight > e.clientHeight + 1 && !e.matches("input,textarea")) out.push("scrolls: " + name(e)); });
    const l = els(".vbar,.dv-as,.dv-o,.dv-h,.dv-wide,.moretop,.top,.kicker,.sec,.card,#dv_door,.pkbtn,.ngig,.vbars+*,.opill,.back");
    l.forEach((a, i) => l.slice(i + 1).forEach(b => { if (a.contains(b) || b.contains(a)) return; const p = a.getBoundingClientRect(), q = b.getBoundingClientRect(); if (Math.min(p.right, q.right) - Math.max(p.left, q.left) > 1 && Math.min(p.bottom, q.bottom) - Math.max(p.top, q.top) > 1) out.push(name(a) + " × " + name(b)); }));
    els(".vbar,.dv-as,.dv-o,.dv-h,.dv-c,.dv-c2,.dv-wide,#dv_door").forEach(e => { const r = e.getBoundingClientRect(); if (r.left < 0 || r.right > innerWidth || !e.matches(".dv-as") && e.scrollWidth > e.clientWidth + 1) out.push("too wide: " + name(e)); });
    return out;
  })).toEqual([]);
};

test("a brand-new phone sees the setup first and nothing of the Dev page; My own data keeps the key it always had", async () => {
  asked = []; ph = await Phone.open("iPhone 14", true, `preview/${V}/`);
  expect(await ph.run(() => [!!document.querySelector("#wiz"), KEY, SLOT, PREVIEW, !!document.querySelector(".toast,.dv-as,#sheet .ov,#ask")])).toEqual([true, K("gig-app-data"), "", V, false]);
  await ph.run(() => { wizClose(); D.setup.done = 1; save(); tab("settings"); }); expect(await text("#app")).toContain(`This is a preview (${V})`);
});
test("this build as it would really be locked keeps the promises every preview makes (preview.test.ts)", async () => {
  const v = lockedCopy(); asked = []; ph = await Phone.open("iPhone 14", true, `preview/${v}/`); ph.page.on("request", r => { if (/workers\.dev/.test(r.url())) asked.push(r.url()); });
  expect(await ph.run(() => [PREVIEW, !!document.querySelector("#wiz")])).toEqual([v, true]); expect(await text("#wiz")).not.toContain("already have an account");
  await ph.run(() => { localStorage.setItem("gig-app-token", "tok"); localStorage.setItem("gig-app-data", "real"); wizClose(); D.settings.name = "Pat"; D.setup.done = 1; save(); }); expect(await ph.run(() => [signedIn(), localStorage.getItem("gig-app-data"), KEY])).toEqual([false, "real", `preview-${v}-gig-app-data`]);
  expect(await ph.run(() => api("/api/me").then(() => "", (e: any) => e.message))).toMatch(/preview/); await ph.page.reload(); await ph.wait(300); expect(await ph.run(() => D.settings.name)).toBe("Pat"); await ph.run(() => tab("settings")); expect(await text("#app")).toContain(`This is a preview (${v})`);
  await ph.run(() => { tab("gigs"); calStart(); }); await ph.wait(400); expect(await text("#sheet")).toMatch(/Pick a calendar file/); expect(await ph.sideways()).toEqual({ wider: 0, scrolledX: 0, canPan: 0 }); await js("closeSheet();tab('dev')"); await ph.wait(150); expect(await h1()).toBe("Dev page"); await fine();
});
test("the door is the last thing on More; the page opens like a tab and lists only the pages with a choice", async () => {
  await open(); await ph.run(() => tab("more")); await ph.wait(200); await fine(); expect(await ph.run(() => document.querySelector("#app")!.lastElementChild!.id)).toBe("dv_door");
  const door = await ph.box("#dv_door"), bar = await ph.box("#tabs"); await ph.run(() => scrollTo(0, 1e5)); await ph.wait(100); expect((await ph.box("#dv_door")).y + door.h).toBeLessThanOrEqual(bar.y);   // clear of the taskbar
  await tapOn("#dv_door"); expect(await h1()).toBe("Dev page"); expect(await ph.run(() => (document.querySelector("#tabs .on") as HTMLElement).dataset.t)).toBe("more"); await fine();
  expect(await ph.run(() => [...document.querySelectorAll(".dv-h")].map(e => e.textContent))).toEqual(["0Whole app", "3Home", "4Gigs list", "6Adding a gig"]);
  expect(await ph.run(() => [...document.querySelectorAll("#dv_home .dv-o")].map(e => (e as HTMLElement).dataset.pick + " " + e.querySelector("b")!.firstChild!.textContent + (e.classList.contains("on") ? " *" : "")))).toEqual(["3A Tonight first *", "3B One question", "3C Today's app"]);
  expect(await text(".dv-line")).toBe(`${V} · 0A 3A 4A 6A`); await tapOn(".moretop .back"); expect(await h1()).toBe("More");
});
test("picking a person fills their copy and comes back to the Dev page; My own data waits, untouched; start over puts them back", async () => {
  await open(); const mine = await get(K("gig-app-data")); await ph.run(() => tab("dev")); await ph.wait(150); expect(await ph.run(() => document.querySelectorAll("#dv_over").length)).toBe(0);
  await reopens(() => tapOn('.dv-p[data-who="D"]'));
  expect(await ph.run(() => [SLOT, KEY, nav.tab, D.gigs.length > 0, document.querySelector(".dv-p.on")!.getAttribute("data-who")])).toEqual(["D", K("as-D-gig-app-data"), "dev", true, "D"]); expect(await text(".toast")).toBe(await named("D")); await fine();
  // Something done as this person stays with this person.
  await js(`D.settings.pickyBtn=true;D.gigs[0].title="Played As D";save()`); await reopens(() => tapOn('.dv-p[data-who="B"]')); expect(await ph.run(() => D.gigs.some((g: any) => g.title === "Played As D"))).toBe(false);
  await reopens(() => tapOn('.dv-p[data-who="D"]')); expect(await ph.run(() => D.gigs[0].title)).toBe("Played As D"); expect(await get(K("gig-app-data"))).toBe(mine);
  await tapOn("#dv_over"); expect(await text("#ask")).toContain("My own data isn't touched"); await tapOn("#ask_no"); expect(await ph.run(() => D.gigs[0].title)).toBe("Played As D");
  await tapOn("#dv_over"); await reopens(() => tapOn("#ask_yes")); expect(await ph.run(() => [SLOT, nav.tab, D.gigs.some((g: any) => g.title === "Played As D"), D.gigs.length > 0])).toEqual(["D", "dev", false, true]);
  await reopens(() => tapOn('.dv-p[data-who=""]')); expect(await ph.run(() => [SLOT, D.settings.name, D.settings.keepMe, D.gigs.length])).toEqual(["", "Pat", "mine", 0]); expect(await get(K("gig-app-data"))).toBe(mine);
});
test("Brand new starts at the setup, and Later leads out of it", async () => {
  await open(); await ph.run(() => tab("dev")); await ph.wait(150); await reopens(() => tapOn('.dv-p[data-who="A"]')); expect(await ph.run(() => [SLOT, !!document.querySelector("#wiz"), D.gigs.length])).toEqual(["A", true, 0]);
  await js("wizLater()"); await ph.wait(200); expect(await text(".dv-as")).toBe(await named("A")); await fine(); await tapOn(".dv-as"); expect(await h1()).toBe("Dev page"); expect(await text(".opill")).toBe("↩ Home"); await fine();
});
test("a made-up person is named at the top of every tab, and nowhere else", async () => {
  await open(); await ph.run((k: string) => localStorage.setItem(k, "D"), K("gig-app-slot")); await ph.page.reload(); await ph.wait(300); await js("D.settings.pickyBtn=true;save()");   // an empty copy opens as an empty app, so fill it first
  await js("wizClose();dv_fill('D');render()"); await ph.wait(100);
  for (const t of ["home", "gigs", "people", "money", "more", "admin", "flyers", "marketing", "coach", "profile", "options", "settings"]) { await ph.run((t: string) => tab(t), t); await ph.wait(150); expect([t, await text(".dv-as")]).toEqual([t, await named("D")]); await fine(); }
  await js(`openGig(D.gigs[0].id)`); await ph.wait(200); expect(await text(".dv-as")).toBe(""); await fine(); await ph.run(() => tab("dev")); expect(await text(".dv-as")).toBe("");
});
test("Load my backup: goes into My own data from anywhere, says what came in, and keeps fields this version doesn't know", async () => {
  await open(); await ph.run(() => tab("dev")); await ph.wait(150); await reopens(() => tapOn('.dv-p[data-who="D"]')); const as = await get(K("as-D-gig-app-data"));
  const file = await ph.run(() => { const d = JSON.parse(JSON.stringify(D)); d.fromLater = { a: [1, 2] }; d.gigs[0].fromLater = "kept"; d.settings.fromLater = 7; d.gigs.length = 5; return JSON.stringify({ app: "gig-app", version: 1, data: d }); });
  const pick = (body: string) => ph.page.setInputFiles("#dv_file", { name: "backup.json", mimeType: "application/json", buffer: Buffer.from(body) });
  await pick("not a backup"); await ph.wait(200); expect(await text("#ask_t")).toBe("That's not a backup"); await tapOn("#ask_yes"); await pick(`{"gigs":{},"settings":{}}`); await ph.wait(200); expect(await text("#ask_t")).toBe("That's not a backup"); await tapOn("#ask_yes"); expect(await ph.run(() => SLOT)).toBe("D");
  await pick(file); await ph.wait(200); expect(await text("#ask")).toMatch(/It has 5 gigs and \d+ clients\. Everything in My own data/); await tapOn("#ask_no"); expect(await ph.run(() => SLOT)).toBe("D");
  await pick(file); await ph.wait(200); await reopens(() => tapOn("#ask_yes")); expect(await ph.run(() => [SLOT, nav.tab, D.gigs.length])).toEqual(["", "dev", 5]); expect(await text("#dv_mine .dv-said")).toMatch(/^Loaded 5 gigs and \d+ clients\. You're in My own data now\.$/); await fine();
  await js("save()"); const d = JSON.parse((await get(K("gig-app-data")))!); expect([d.fromLater, d.gigs.find((g: any) => g.fromLater)?.fromLater, d.settings.fromLater]).toEqual([{ a: [1, 2] }, "kept", 7]); expect(await get(K("as-D-gig-app-data"))).toBe(as);
  await pick(file); await ph.wait(200); await reopens(() => tapOn("#ask_yes")); expect(await ph.run(() => D.fromLater)).toEqual({ a: [1, 2] });   // again, from My own data itself
});
test("the bars: one per choice under the dark top, a tap reopens the same page on that version, and they can be hidden", async () => {
  await open(); await ph.run(() => tab("home")); await ph.wait(150); expect(await bars()).toEqual(["3ABC A"]); expect(await text(".vbar .on")).toBe("ATonight first"); await fine();
  await reopens(() => tapOn(".vbar button:nth-of-type(2)")); expect(await ph.run(() => nav.tab)).toBe("home"); expect(await bars()).toEqual(["3ABC B"]); expect(await text(".vbar .on")).toBe("BOne question"); await fine();
  await ph.run(() => tab("gigs")); await ph.wait(150); expect(await bars()).toEqual(["4AB A", "6ABC A"]); await fine(); await ph.run(() => tab("money")); await ph.wait(150); expect(await bars()).toEqual([]);
  await ph.run(() => tab("dev")); await ph.wait(150); await tapOn("#dv_hide"); expect(await get(K("gig-app-bars"))).toBe("off"); await ph.run(() => tab("home")); await ph.wait(150); expect(await bars()).toEqual([]); await fine();
  await ph.run(() => tab("dev")); await ph.wait(150); expect(await ph.run(() => (document.querySelector("#dv_hide") as HTMLInputElement).checked)).toBe(true); await tapOn("#dv_hide"); await ph.run(() => tab("home")); await ph.wait(150); expect(await bars()).toEqual(["3ABC B"]); expect(await get(K("gig-app-bars"))).toBe(null);
});
test("the bars also fit the smallest phone, with a long name on them", async () => {
  await open(undefined, "iPhone SE"); await js(`VPIECES.add.x.label="Paste the text they sent and it fills in"`); for (const t of ["home", "gigs", "dev"]) { await ph.run((t: string) => tab(t), t); await ph.wait(150); await fine(); }
});
test.each(["iPhone 14", "iPhone SE"])("with a choice on every page (%s): the bars never sit on anything, and never touch the shoulders", async dev => {
  await open(undefined, dev); await js(`dv_fill("D")`); await ph.run((k: string) => localStorage.setItem(k, "D"), K("gig-app-slot")); await ph.page.reload(); await ph.wait(300);
  await js(`D.settings.pickyBtn=true;save();Object.keys(VAREAS).forEach(a=>{if(VAREAS[a].fixed)return;VPIECES[a]={x:{label:"Something new"},y:{label:"Another"}};VLINEUP[a]=["x","y","0"]});render()`);
  for (const p of [...["home", "gigs", "people", "money", "more", "admin", "options", "profile", "settings"].map(t => `tab("${t}")`), `openGig(D.gigs[0].id)`, `openPeople("client",D.clients[0].id)`, `openPeople("venue",D.venues[0].id)`, `openPeople("band",D.bands[0].id)`, `openPeople("musician",D.musicians[0].id)`, `tab("money");monthTap("2026-11");go("month","2026-11")`, `openMoney("invoices","")`]) {
    await js(p); await ph.wait(200); expect([p, (await bars()).length > 0]).toEqual([p, true]); await fine();
    const [end, bar] = [await ph.box("#app header.nh"), await ph.box(".vbars")]; expect(bar.y).toBeGreaterThan(end.y + end.h - 24 + 4);   // the light page starts 24px above the end of the dark top
  }
});
test("copy my picks, paste them back, and it says what it couldn't place", async () => {
  await open(); await ph.run(() => tab("dev")); await ph.wait(150); await reopens(() => tapOn('.dv-o[data-pick="3C"]')); expect(await ph.run(() => nav.tab)).toBe("dev"); expect(await text(".dv-line")).toBe(`${V} · 0A 3C 4A 6A`);
  await tapOn("#dv_picks + .card .btn"); expect(await ph.run(() => OUTBOX.map((o: any) => [o.kind, o.text]))).toEqual([["copy", `${V} · 0A 3C 4A 6A`]]);
  const paste = async (s: string) => { await ph.page.fill("#dv_paste", s); await ph.run(() => (document.activeElement as HTMLElement).blur()); await ph.wait(100); };
  await tapOn(".dv-row .btn2"); expect(await text("#dv_picks_said")).toContain("Paste a line of picks"); await paste("hello there"); await tapOn(".dv-row .btn2"); expect(await text("#dv_picks_said")).toContain("No picks in that");
  await paste("v100.2 · 3B, 4b 6D 9A 14C 2A"); await reopens(() => tapOn(".dv-row .btn2")); expect(await text(".dv-line")).toBe(`${V} · 0A 3B 4B 6A`);
  const said = await text("#dv_picks_said"); expect(said).toContain("Set 3B 4B."); for (const x of ["6D, Adding a gig stops at C here", "9A, People has one version here", "14C, there's no group 14", "2A, Getting around has one version here", "from v100.2"]) expect(said).toContain(x); await fine();
  await paste(`${V} · 0A 3B 4B 6A`); await tapOn(".dv-row .btn2"); expect(await text("#dv_picks_said")).toBe("Set 0A 3B 4B 6A."); await ph.run(() => { tab("home"); tab("dev"); }); expect(await text("#dv_picks_said")).toBe("");
});
test("the paste box with the keyboard up: nothing floats over it and it's in sight", async () => {
  await open(); await ph.run(() => tab("dev")); await ph.wait(150);
  for (const how of ["tab", "home"] as const) { await ph.page.focus("#dv_paste"); await ph.keyboard(true, how); await ph.wait(620); const b = await ph.box("#dv_paste"), low = await ph.run(() => visualViewport!.offsetTop + visualViewport!.height); expect(b.y).toBeGreaterThan(0); expect(b.y + b.h).toBeLessThanOrEqual(low); expect(await ph.run(() => document.querySelector("#tabs")!.getClientRects().length)).toBe(0); await ph.run(() => (document.activeElement as HTMLElement).blur()); await ph.keyboard(false, how); await ph.wait(150); }
});
test("Reset asks, then puts back the picks, the bars and the four people, never My own data and never the real app", async () => {
  await open(); const real = { "gig-app-data": "real", "gig-app-token": "tok", "gig-app-sync": "s", "gig-app-theme": "light", "gig-app-tips": "{}", "gig-app-slot": "D", "gig-app-picks": "x", "preview-v0.49-gig-app-data": "old" }; await ph.run((o: any) => Object.entries(o).forEach(([k, v]) => localStorage.setItem(k, v as string)), real);
  const mine = await get(K("gig-app-data")); await ph.run(() => tab("dev")); await ph.wait(150); await reopens(() => tapOn('.dv-o[data-pick="3B"]')); await tapOn("#dv_hide");
  for (const p of ["B", "D"]) { await reopens(() => tapOn(`.dv-p[data-who="${p}"]`)); await js(`D.gigs[0].title="Changed";save()`); }
  await tapOn("#dv_reset"); expect(await text("#ask")).toContain("My own data isn't touched"); await tapOn("#ask_no"); expect(await text(".dv-line")).toContain("3B");
  await tapOn("#dv_reset"); await reopens(() => tapOn("#ask_yes")); expect(await ph.run(() => [SLOT, nav.tab, D.settings.name])).toEqual(["", "dev", "Pat"]); expect(await text(".dv-line")).toBe(`${V} · 0A 3A 4A 6A`); expect(await get(K("gig-app-bars"))).toBe(null); expect(await get(K("gig-app-data"))).toBe(mine);
  for (const p of ["B", "D"]) { await reopens(() => tapOn(`.dv-p[data-who="${p}"]`)); expect(await ph.run(() => D.gigs.some((g: any) => g.title === "Changed"))).toBe(false); }
  for (const [k, v] of Object.entries(real)) expect([k, await get(k)]).toEqual([k, v]); expect(await ph.run((v: string) => Object.keys(localStorage).filter(k => !k.startsWith(`preview-${v}-`)).sort(), V)).toEqual(Object.keys(real).sort());
});
test("judge mode: no page, no door, no bars, no name at the top", async () => {
  await open(); await ph.run(([j, s]: string[]) => { localStorage.setItem(j, "1"); localStorage.setItem(s, "D"); }, [K("gig-app-judge"), K("gig-app-slot")]); await ph.page.reload(); await ph.wait(300); await js("wizClose();D.setup.done=1;save()");
  for (const t of ["home", "gigs", "more", "settings"]) { await ph.run((t: string) => tab(t), t); await ph.wait(100); expect(await ph.run(() => document.querySelectorAll(".vbar,#dv_door,.dv-as").length)).toBe(0); } expect(await js("[SLOT,!!VIEWS.dev,MORETABS.includes('dev')]")).toEqual(["D", false, false]);
});
test("the live address: no page, no door, no bars", async () => {
  await open(""); for (const t of ["home", "gigs", "more", "settings"]) { await ph.run((t: string) => tab(t), t); await ph.wait(100); expect(await ph.run(() => document.querySelectorAll(".vbar,#dv_door,.dv-as").length)).toBe(0); } expect(await js("[PREVIEW,KEY,!!VIEWS.dev,MORETABS.includes('dev')]")).toEqual(["", "gig-app-data", false, false]);
});
test("in the dark the words on it stand out, and it's still in order", async () => {
  await open(); await js(`themeSet("dark");dv_fill("D")`); await ph.run((k: string) => localStorage.setItem(k, "D"), K("gig-app-slot")); await ph.page.reload(); await ph.wait(300);
  for (const dark of [true, false]) for (const t of ["dev", "home", "gigs"]) {
    await js(`themeSet("${dark ? "dark" : "light"}");tab("${t}")`); await ph.wait(150); await fine();
    expect(await ph.run(() => {   // each word against the flat color right behind it
      const px = (s: string) => (s.match(/[\d.]+/g) || []).map(Number), lum = (c: number[]) => { const f = c.slice(0, 3).map(v => (v /= 255) <= .03928 ? v / 12.92 : ((v + .055) / 1.055) ** 2.4); return .2126 * f[0] + .7152 * f[1] + .0722 * f[2]; }, out: string[] = [];
      document.querySelectorAll("[class^=dv-] *,[class*=' dv-'] *,.vbar *,.dv-line").forEach(e => { if (![...e.childNodes].some(n => n.nodeType === 3 && n.textContent!.trim())) return; let b: Element | null = e, bg: number[] | null = null; for (; b; b = b.parentElement) { const s = getComputedStyle(b); if (s.backgroundImage !== "none") return; const k = px(s.backgroundColor); if (k.length === 3 || k[3] > .9) { bg = k; break; } } if (!bg || b === document.body || b === document.documentElement) return;
        const x = lum(px(getComputedStyle(e).color)), y = lum(bg), r = (Math.max(x, y) + .05) / (Math.min(x, y) + .05); if (r < 4.5) out.push(`${e.textContent!.slice(0, 30)} ${r.toFixed(1)}`); }); return out;
    })).toEqual([]);
  }
});

test("the whole app: another version runs as it was built, with no page by page choices, and A brings them back", async () => {
  await open(); await ph.run(() => tab("dev")); await ph.wait(150);
  const all = await ph.run(() => [...document.querySelectorAll("#dv_all .dv-o")].map(e => (e as HTMLElement).dataset.pick + (e.classList.contains("on") ? " *" : "")));
  expect(all[0]).toBe("0A *"); expect(all.length).toBeGreaterThan(1);
  for (const p of all.slice(1)) {
    await reopens(() => tapOn(`.dv-o[data-pick="${p}"]`)); expect(await ph.run(() => nav.tab)).toBe("dev"); expect(await text(".dv-line")).toBe(`${V} · ${p}`); await fine();
    expect(await ph.run(() => [...document.querySelectorAll(".dv-h")].map(e => e.textContent))).toEqual(["0Whole app"]); expect(await text("#dv_pages + .card")).toContain("(0A)");
    for (const t of ["home", "gigs", "people", "money", "more"]) { await ph.run((t: string) => tab(t), t); await ph.wait(150); expect(await bars()).toEqual([]); expect(await ph.sideways()).toEqual({ wider: 0, scrolledX: 0, canPan: 0 }); }
    expect(await ph.run(() => !!document.querySelector("#dv_door"))).toBe(true); await ph.run(() => tab("dev")); await ph.wait(150);
  }
  // A pasted line can change the whole app and the pages in one go.
  await ph.page.fill("#dv_paste", "0A 3B"); await reopens(() => js("dv_paste()")); expect(await text(".dv-line")).toBe(`${V} · 0A 3B 4A 6A`); expect(await text("#dv_picks_said")).toContain("Set 0A 3B");
  await ph.page.fill("#dv_paste", "0H"); await js("dv_paste()"); await ph.wait(100); expect(await text("#dv_picks_said")).toContain("Couldn't place 0H");
});
