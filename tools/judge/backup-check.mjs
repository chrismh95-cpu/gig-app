// Bug hunt: does a backup saved by the real app load in a locked preview, in every whole version, and do fields this
// version has never heard of survive a save?
//   node tools/judge/backup-check.mjs --main <a build of main> --dist <a build with the preview in it> --path preview/v100.3/
// The real app's build is only opened to make a backup of its made-up sample data. Nothing is written anywhere but the two
// pretend phones.
import { chromium, devices } from "playwright";
import http from "node:http"; import fs from "node:fs"; import path from "node:path";
const a = process.argv.slice(2), opt = k => { const i = a.indexOf("--" + k); return i < 0 ? "" : a[i + 1]; };
const TYPES = { ".html": "text/html", ".js": "text/javascript", ".json": "application/json", ".webmanifest": "application/manifest+json", ".png": "image/png", ".css": "text/css" };
const serve = root => new Promise(res => { const s = http.createServer((q, r) => { let p = decodeURIComponent(q.url.split("?")[0]).replace(/^\/gig-app/, ""); if (p.endsWith("/")) p += "index.html"; const f = path.join(root, p); if (!f.startsWith(root) || !fs.existsSync(f) || fs.statSync(f).isDirectory()) { r.writeHead(404); return r.end(); } r.writeHead(200, { "content-type": TYPES[path.extname(f)] || "application/octet-stream" }); fs.createReadStream(f).pipe(r); }); s.listen(0, "127.0.0.1", () => res(s)); });
const mainDist = path.resolve(opt("main")), dist = path.resolve(opt("dist") || "dist"), sub = opt("path") || "";
const out = [], say = (ok, what) => { out.push(ok); console.log((ok ? "PASS " : "FAIL ") + what); };
const b = await chromium.launch(), phone = async () => { const ctx = await b.newContext({ ...devices["iPhone 14"], deviceScaleFactor: 1, serviceWorkers: "block" }); await ctx.route(u => u.hostname !== "127.0.0.1", r => r.abort()); const page = await ctx.newPage(); await page.clock.install({ time: new Date("2026-12-22T12:00:00") }); const errs = []; page.on("pageerror", e => errs.push(String(e).slice(0, 160))); page.on("dialog", d => { errs.push("browser pop-up: " + d.message()); d.dismiss().catch(() => {}); }); return { ctx, page, errs }; };
const up = page => page.waitForFunction(() => !!document.querySelector("#app")?.innerHTML || !!document.querySelector("#wiz")?.innerHTML);

// 1. The real app: its sample data, saved as a backup the way its own button does.
const s1 = await serve(mainDist), real = await phone();
await real.page.goto(`http://127.0.0.1:${s1.address().port}/gig-app/`, { waitUntil: "domcontentloaded" }); await up(real.page);
const made = await real.page.evaluate(() => { D = sample(); save(); return { v: VERSION, file: JSON.stringify({ app: "gig-app", version: 1, exported: Date.now(), data: D }), n: [D.gigs.length, D.clients.length, D.venues.length, D.bands.length, D.musicians.length], name: D.settings.name, first: D.gigs[0].title, paid: D.gigs.filter(g => g.status === "paid").length }; });
say(made.n[0] > 20 && !real.errs.length, `the real app (v${made.v}) saved a backup of its sample: ${made.n[0]} gigs, ${made.n[1]} clients, ${made.n[2]} venues, ${made.n[3]} bands`);
await real.ctx.close(); s1.close();
const later = JSON.parse(made.file); later.data.fromLater = { note: "kept" }; later.data.gigs[0].laterField = "kept"; later.data.clients[0].laterList = [1, 2]; later.data.settings.laterFlag = true; later.data.laterThings = [{ id: "x1", n: 3 }];

// 2. The preview: load it on the Dev page, walk the pages, in every whole version.
const s2 = await serve(dist), pre = await phone(), page = pre.page, url = `http://127.0.0.1:${s2.address().port}/gig-app/${sub}`;
await page.goto(url, { waitUntil: "domcontentloaded" }); await up(page);
await page.evaluate(() => { if (document.querySelector("#wiz")?.innerHTML) wizClose(); });
const load = async (body, how) => {
  await page.evaluate(h => { closeSheet(); tab(h === "dev" ? "dev" : "settings"); }, how); await page.waitForTimeout(250);
  await page.setInputFiles(how === "dev" ? "#dv_file" : 'input[type=file][onchange*="importBackup"]', { name: "backup.json", mimeType: "application/json", buffer: Buffer.from(body) }); await page.waitForTimeout(350);
  const q = await page.evaluate(() => document.querySelector("#ask_t")?.textContent || ""); await page.evaluate(() => document.querySelector("#ask_yes")?.click()); await page.waitForTimeout(700); await up(page); await page.waitForTimeout(250); return q;
};
const same = () => page.evaluate(() => ({ n: [D.gigs.length, D.clients.length, D.venues.length, D.bands.length, D.musicians.length], name: D.settings.name, first: D.gigs[0].title, paid: D.gigs.filter(g => g.status === "paid").length, slot: typeof SLOT === "string" ? SLOT : "?" }));
const walk = async tag => {
  const bad = [], steps = [["home", "tab('home')"], ["gigs", "tab('gigs')"], ["past gigs", "tab('gigs'); typeof gigsWhen === 'function' && gigsWhen('past')"], ["people", "tab('people')"], ["money", "tab('money')"], ["expenses", "tab('money'); ui.moneySide = 'exp'; render()"], ["more", "tab('more')"], ["needs you", "tab('admin')"], ["options", "tab('options')"], ["settings", "tab('settings')"], ["profile", "tab('profile')"], ["follow-up", "tab('marketing')"], ["flyers", "tab('flyers')"],
    ["a gig ahead", "openGig((VG().filter(g => g.date >= today()).sort((a, b) => a.date.localeCompare(b.date))[0] || D.gigs[0]).id)"], ["a played gig", "openGig((VG().filter(g => g.date < today()).sort((a, b) => b.date.localeCompare(a.date))[0] || D.gigs[0]).id)"],
    ["a client", "D.clients[0] && openPeople('client', D.clients[0].id)"], ["a venue", "D.venues[0] && openPeople('venue', D.venues[0].id)"], ["a band", "D.bands[0] && openPeople('band', D.bands[0].id)"], ["this month", "openMoney('month', today().slice(0, 7))"], ["new gig", "tab('gigs'); gigForm()"], ["closed", "closeSheet(); tab('home')"]];
  for (const [name, how] of steps) {
    const n = pre.errs.length; await page.evaluate(how).catch(e => bad.push(`${name}: ${String(e).slice(0, 120)}`)); await page.waitForTimeout(160);
    const look = await page.evaluate(() => ({ empty: !document.querySelector("#app").textContent.trim(), wide: document.documentElement.scrollWidth > innerWidth + 1, odd: (document.querySelector("#app").innerText.match(/undefined|NaN|\[object/g) || []).length }));
    if (look.empty) bad.push(`${name}: empty page`); if (look.wide) bad.push(`${name}: wider than the screen`); if (look.odd) bad.push(`${name}: shows "undefined" or the like`); if (pre.errs.length > n) bad.push(`${name}: ${pre.errs.slice(n).join(" | ")}`);
  }
  say(!bad.length, `${tag}: every page opens${bad.length ? " — " + bad.join("; ") : ""}`);
};
const q1 = await load(made.file, "dev"), got = await same();
say(/Load this backup/.test(q1) && JSON.stringify(got.n) === JSON.stringify(made.n) && got.name === made.name && got.first === made.first && got.paid === made.paid && got.slot === "", `Dev page, Load my backup: asked first, then ${got.n[0]} gigs, ${got.n[1]} clients, the same name and the same ${got.paid} paid gigs, in My own data`);
const whole = await page.evaluate(() => VWHOLE.map(w => [w.code, w.label]));
for (const [code, label] of whole) {
  await page.evaluate(c => localStorage.setItem(ownKey("gig-app-picks"), JSON.stringify(c === VMAIN.code ? {} : { all: c })), code); await page.reload({ waitUntil: "domcontentloaded" }); await up(page); await page.waitForTimeout(250);
  const g = await same(); if (JSON.stringify(g.n) !== JSON.stringify(made.n)) say(false, `${label}: the gigs changed (${g.n})`);
  await walk(`the real app's backup in "${label}"`);
}
await page.evaluate(() => localStorage.setItem(ownKey("gig-app-picks"), "{}")); await page.reload({ waitUntil: "domcontentloaded" }); await up(page);

// 3. Fields from a later version: still there after loading, after a save made by using the app, and after closing it.
await load(JSON.stringify(later), "dev");
const kept = () => page.evaluate(() => { const raw = JSON.parse(localStorage.getItem(ownKey("gig-app-data")) || "null") || {}, at = o => [o.fromLater && o.fromLater.note === "kept", (o.gigs || []).some(g => g.laterField === "kept"), (o.clients || []).some(c => Array.isArray(c.laterList) && c.laterList.length === 2), !!(o.settings || {}).laterFlag, Array.isArray(o.laterThings) && o.laterThings.length === 1]; return { live: at(D), saved: at(raw) }; });
const names = ["a new part of the data", "a new field on a gig", "a new list on a client", "a new setting", "a new list of things"], tell = k => names.filter((_, i) => !k[i]).join(", ") || "all five kept";
let k = await kept(); say(k.live.every(Boolean), `fields from a later version, right after loading: ${tell(k.live)}`);
await page.evaluate(() => { const g = VG().filter(g => g.date < today() && g.status !== "paid" && g.status !== "cancelled")[0] || D.gigs[0]; markPaid(g.id); }); await page.waitForTimeout(300);
await page.reload({ waitUntil: "domcontentloaded" }); await up(page); await page.waitForTimeout(250);
k = await kept(); say(k.saved.every(Boolean) && k.live.every(Boolean), `…after marking a gig paid and closing the app: ${tell(k.saved.map((x, i) => x && k.live[i]))}`);

// 4. The app's own Restore from a backup (Settings), in the preview.
const q2 = await load(made.file, "settings"), g2 = await same();
say(/Restore this backup/.test(q2) && JSON.stringify(g2.n) === JSON.stringify(made.n), `Settings, Restore from a backup: asked first, then ${g2.n[0]} gigs`);
const keys = await page.evaluate(() => Object.keys(localStorage)); say(keys.every(x => x.startsWith("preview-")), `everything this phone kept is the preview's own (${keys.length} keys)`);
say(!pre.errs.length, `no errors on the way${pre.errs.length ? ": " + [...new Set(pre.errs)].join(" | ") : ""}`);
await b.close(); s2.close(); console.log(out.every(Boolean) ? "BACKUP CHECK PASSED" : "BACKUP CHECK FAILED"); process.exit(out.every(Boolean) ? 0 : 1);
