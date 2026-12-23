// Bug hunt: does every button and row do something? Opens each page as one of the made-up people, taps every tappable thing
// on it (one at a time, from a fresh copy of the page each time) and lists the ones after which nothing at all changed.
//   node tools/judge/crawl.mjs --who D [--dist dist] [--path preview/v100.3/] [--only home,gigs] [--picks '{"home":"b"}'] [--look jukebox] [--out /abs/file.json]
// "Changed" = the page, a pop-up, a message, the saved data, where you are, what has the cursor, or a request to leave the page
// (a call, a text, an email, a download). Read-only on the repo. A dead tap is something to look at, not always a bug:
// the tab or switch you're already on, for one.
import { chromium, devices } from "playwright";
import http from "node:http"; import fs from "node:fs"; import path from "node:path";
const a = process.argv.slice(2), opt = k => { const i = a.indexOf("--" + k); return i < 0 ? "" : (a[i + 1] && !a[i + 1].startsWith("--") ? a[i + 1] : "1"); };

// A copy of the build is what's served, so a rebuild half-way through can't pull the page out from under it.
const from = path.resolve(opt("dist") || "dist"), root = fs.mkdtempSync("/home/user/runs/hunt/crawl-"); fs.cpSync(from, root, { recursive: true });
const who = opt("who") || "D", sub = opt("path"), only = opt("only") ? opt("only").split(",") : null, picks = opt("picks"), look = opt("look");
const srv = http.createServer((q, r) => { let p = decodeURIComponent(q.url.split("?")[0]).replace(/^\/gig-app/, ""); if (p.endsWith("/")) p += "index.html"; const f = path.join(root, p); if (!f.startsWith(root) || !fs.existsSync(f)) { r.writeHead(404); return r.end(); } r.writeHead(200, { "content-type": f.endsWith(".html") ? "text/html" : f.endsWith(".js") ? "text/javascript" : f.endsWith(".json") || f.endsWith(".webmanifest") ? "application/json" : "application/octet-stream" }); fs.createReadStream(f).pipe(r); }).listen(0, "127.0.0.1");
await new Promise(r => srv.on("listening", r));
// Each page: a name and how to get there. g() picks a gig by kind so the same page opens every time.
const PAGES = [
  ["home", "tab('home')"], ["gigs", "tab('gigs')"], ["gigs-past", "tab('gigs'); gigsWhen && gigsWhen('past')"],
  ["gig-ahead", "openGig(VG().filter(g => g.date > today() && g.status === 'booked').sort((a, b) => a.date.localeCompare(b.date))[0].id)"],
  ["gig-played", "openGig((VG().filter(g => g.date < today() && owed(g) > 0).sort((a, b) => b.date.localeCompare(a.date))[0] || VG()[0]).id)"],
  ["gig-paid", "openGig((VG().filter(g => g.status === 'paid').sort((a, b) => b.date.localeCompare(a.date))[0] || VG()[0]).id)"],
  ["people", "tab('people')"], ["venues", "tab('people'); ui.people = 'venues'; render()"], ["musicians", "tab('people'); ui.people = 'musicians'; render()"], ["bands", "tab('people'); ui.people = 'bands'; render()"],
  ["client", "D.clients.length && openPeople('client', D.clients.slice().sort((a, b) => D.gigs.filter(g => g.clientId === b.id).length - D.gigs.filter(g => g.clientId === a.id).length)[0].id)"],
  ["venue", "D.venues.length && openPeople('venue', D.venues[0].id)"], ["musician", "D.musicians.length > 1 && openPeople('musician', D.musicians.find(m => !m.me).id)"], ["band", "D.bands.length && openPeople('band', D.bands[0].id)"],
  ["money", "tab('money')"], ["expenses", "tab('money'); ui.moneySide = 'exp'; render()"], ["month", "openMoney('month', today().slice(0, 7))"], ["invoices", "openMoney('invoices')"], ["invset", "openMoney('invset')"], ["gear", "openMoney('gear')"], ["car", "openMoney('car')"],
  ["more", "tab('more')"], ["track", "typeof VIEWS.track === 'function' && tab('track')"], ["options", "tab('options')"], ["profile", "tab('profile')"], ["settings", "tab('settings')"], ["needs", "tab('admin')"], ["follow-up", "tab('marketing')"], ["flyers", "tab('flyers')"], ["coach", "tab('coach')"], ["dev", "typeof VIEWS.dev === 'function' && tab('dev')"],
  ["new-gig", "gigForm()"], ["search", "searchSheet()"], ["filter", "tab('gigs'); filterForm()"],
].filter(p => !only || only.includes(p[0]));
const b = await chromium.launch(), ctx = await b.newContext({ ...devices[opt("device") || "iPhone 14"], deviceScaleFactor: 1, serviceWorkers: "block" });
await ctx.route(u => u.hostname !== "127.0.0.1", r => r.abort());
const page = await ctx.newPage(), cdp = await ctx.newCDPSession(page); await cdp.send("Page.enable");
let left = []; cdp.on("Page.frameRequestedNavigation", e => left.push(e.url)); ctx.on("page", p => { if (p !== page) { left.push("new page"); p.close().catch(() => {}); } }); page.on("download", d => { left.push("download:" + d.suggestedFilename()); d.cancel().catch(() => {}); });
let at = ""; const errs = []; page.on("pageerror", e => errs.push(at + ": " + String(e).slice(0, 200))); page.on("dialog", d => { errs.push("browser pop-up: " + d.message()); d.dismiss().catch(() => {}); });
await page.clock.install({ time: new Date("2026-12-22T12:00:00") });
const url = `http://127.0.0.1:${srv.address().port}/gig-app/${sub}`, up = () => page.waitForFunction(() => !!document.querySelector("#app")?.innerHTML || !!document.querySelector("#wiz")?.innerHTML);
await page.goto(url, { waitUntil: "domcontentloaded" }); await up();
const snap = await page.evaluate(([who, picks, look]) => {
  localStorage.setItem(ownKey("gig-app-data"), JSON.stringify(PERSONAS.find(p => p.id === who).make()));
  if (picks) localStorage.setItem(ownKey("gig-app-picks"), picks); if (look) { localStorage.setItem(ownKey("gig-app-look"), look); if (look === "roadcase") localStorage.setItem(ownKey("gig-app-look-dark"), "1"); }
  const o = {}; for (let i = 0; i < localStorage.length; i++) { const k = localStorage.key(i); o[k] = localStorage.getItem(k); } return o;
}, [who, picks, look]);
// A fresh copy of the page: the phone's storage put back, the app opened again, the page opened.
const open = async how => {
  await page.evaluate(s => { Object.keys(localStorage).forEach(k => localStorage.removeItem(k)); for (const k in s) localStorage.setItem(k, s[k]);   /* this pretend phone only ever holds the test copy */ window.open = (...x) => { (window.__left = window.__left || []).push("open:" + x[0]); return null; }; }, snap).catch(() => {});
  await page.reload({ waitUntil: "domcontentloaded" }); await up(); left = [];
  await page.evaluate(() => { window.__left = []; window.open = (...x) => { window.__left.push("open:" + x[0]); return null; }; if (navigator.clipboard) navigator.clipboard.writeText = t => { window.__left.push("copy"); return Promise.resolve(); }; if (navigator.share) navigator.share = () => { window.__left.push("share"); return Promise.resolve(); }; });
  await page.evaluate(how).catch(e => errs.push("open " + how.slice(0, 40) + ": " + String(e).slice(0, 120))); await page.waitForTimeout(250);
  // Folded parts are opened, so what's inside them is tried too.
  await page.evaluate(() => document.querySelectorAll("#app details:not([open])").forEach(d => { d.open = true; })).catch(() => {}); await page.waitForTimeout(120);
};
const SEL = "button:not([disabled]), [onclick], a[href], summary, select, label.switch, input[type=checkbox], input[type=radio], [role=button]";
const list = () => page.evaluate(sel => {
  const top = document.querySelector("#ask") || [...document.querySelectorAll("#sheet .ov")].pop() || document.querySelector("#wiz") || document.body;
  return [...top.querySelectorAll(sel)].filter(e => { if (e.closest("[inert]")) return false; const r = e.getBoundingClientRect(); return r.width > 4 && r.height > 4 && !e.disabled && e.checkVisibility() && r.left + r.width / 2 > 0 && r.left + r.width / 2 < innerWidth && getComputedStyle(e).visibility !== "hidden" && !(e.matches("[onclick]") && e.querySelector("button") && !e.matches("button")); })
    .map((e, i) => ({ i, what: (e.getAttribute("aria-label") || e.innerText || e.id || e.className || e.tagName).replace(/\s+/g, " ").trim().slice(0, 50), tag: e.tagName.toLowerCase(), cls: String(e.className).slice(0, 40), oc: (e.getAttribute("onclick") || "").slice(0, 60), cur: e.matches('.on, [aria-current], [aria-selected="true"], .w-s.c, [aria-pressed="true"]') }));
}, SEL);
const print = () => page.evaluate(() => { const h = s => { let x = 0; for (let i = 0; i < s.length; i++) x = (x * 31 + s.charCodeAt(i)) | 0; return x; }, st = {}; for (let i = 0; i < localStorage.length; i++) { const k = localStorage.key(i); st[k] = h(localStorage.getItem(k) || ""); }
  const a = document.activeElement; return JSON.stringify([h(document.body.innerHTML.replace(/class="snake[^"]*"/g, "")), JSON.stringify(st), typeof nav === "object" ? nav.tab + ":" + nav.stack.length : "", a && a !== document.body ? a.tagName + "#" + a.id : "", [...document.querySelectorAll("input,select,textarea")].map(e => e.type === "checkbox" || e.type === "radio" ? +e.checked : e.value).join("|"), Math.round(scrollY), document.documentElement.className, (window.__left || []).join()]); });
const dead = [], seen = { pages: 0, taps: 0 }, note = () => { if (opt("out")) fs.writeFileSync(opt("out"), JSON.stringify({ who, picks: picks || "main", look: look || "", ...seen, dead, errors: [...new Set(errs)] }, null, 1)); };
for (const [name, how] of PAGES) {
  let els = []; try { await open(how); els = await list(); } catch (e) { errs.push(name + ": " + String(e).slice(0, 120)); } if (!els.length) continue; seen.pages++;
  for (const el of els) { try {
    await open(how); const now = await list(), e = now[el.i]; if (!e || e.what !== el.what) { continue; }
    const before = await print(); left = [];
    const ok = await page.evaluate(([sel, i]) => { const top = document.querySelector("#ask") || [...document.querySelectorAll("#sheet .ov")].pop() || document.querySelector("#wiz") || document.body; const e = [...top.querySelectorAll(sel)].filter(e => { if (e.closest("[inert]")) return false; const r = e.getBoundingClientRect(); return r.width > 4 && r.height > 4 && !e.disabled && e.checkVisibility() && r.left + r.width / 2 > 0 && r.left + r.width / 2 < innerWidth && getComputedStyle(e).visibility !== "hidden" && !(e.matches("[onclick]") && e.querySelector("button") && !e.matches("button")); })[i]; if (!e) return null; e.scrollIntoView({ block: "center" }); const r = e.getBoundingClientRect(); return [r.left + r.width / 2, r.top + r.height / 2]; }, [SEL, el.i]);
    if (!ok) continue; await page.waitForTimeout(60);
    // What's really under that spot: the fixed bar or a floating button can sit on top of a row.
    const hit = await page.evaluate(([x, y, sel, i]) => { const top = document.querySelector("#ask") || [...document.querySelectorAll("#sheet .ov")].pop() || document.querySelector("#wiz") || document.body; const e = [...top.querySelectorAll(sel)].filter(e => { if (e.closest("[inert]")) return false; const r = e.getBoundingClientRect(); return r.width > 4 && r.height > 4 && !e.disabled && e.checkVisibility() && r.left + r.width / 2 > 0 && r.left + r.width / 2 < innerWidth && getComputedStyle(e).visibility !== "hidden" && !(e.matches("[onclick]") && e.querySelector("button") && !e.matches("button")); })[i], t = document.elementFromPoint(x, y); return !!t && (e === t || e.contains(t) || t.contains(e)); }, [...ok, SEL, el.i]);
    if (!hit) { await page.evaluate(([sel, i]) => { const top = document.querySelector("#ask") || [...document.querySelectorAll("#sheet .ov")].pop() || document.querySelector("#wiz") || document.body; const e = [...top.querySelectorAll(sel)].filter(e => { if (e.closest("[inert]")) return false; const r = e.getBoundingClientRect(); return r.width > 4 && r.height > 4 && !e.disabled && e.checkVisibility() && r.left + r.width / 2 > 0 && r.left + r.width / 2 < innerWidth && getComputedStyle(e).visibility !== "hidden" && !(e.matches("[onclick]") && e.querySelector("button") && !e.matches("button")); })[i]; e.scrollIntoView({ block: "start" }); scrollBy(0, -140); }, [SEL, el.i]); await page.waitForTimeout(60); const r2 = await page.evaluate(([sel, i]) => { const top = document.querySelector("#ask") || [...document.querySelectorAll("#sheet .ov")].pop() || document.querySelector("#wiz") || document.body; const e = [...top.querySelectorAll(sel)].filter(e => { if (e.closest("[inert]")) return false; const r = e.getBoundingClientRect(); return r.width > 4 && r.height > 4 && !e.disabled && e.checkVisibility() && r.left + r.width / 2 > 0 && r.left + r.width / 2 < innerWidth && getComputedStyle(e).visibility !== "hidden" && !(e.matches("[onclick]") && e.querySelector("button") && !e.matches("button")); })[i]; const r = e.getBoundingClientRect(); return [r.left + r.width / 2, r.top + r.height / 2]; }, [SEL, el.i]); ok[0] = r2[0]; ok[1] = r2[1]; }
    const b4 = await print(); at = `${name} "${el.what}" ${el.oc}`;
    await page.touchscreen.tap(ok[0], ok[1]).catch(() => {}); await page.waitForTimeout(380); seen.taps++;
    const after = await print().catch(() => "gone");
    if (after === b4 && !left.length && el.cur) seen.same = (seen.same || 0) + 1;   /* the tab or choice you're already on */
    else if (after === b4 && !left.length) { dead.push({ page: name, ...el }); console.log(`DEAD ${name}: <${el.tag}> "${el.what}" ${el.oc ? "[" + el.oc + "]" : el.cls}`); }
  } catch (e) { errs.push(`${name} "${el.what}": ` + String(e).slice(0, 120)); } }
  process.stderr.write(`${name}: ${els.length} things\n`); note();
}
const out = { who, picks: picks || "main", look: look || "", ...seen, dead, errors: [...new Set(errs)] };
if (opt("out")) fs.writeFileSync(opt("out"), JSON.stringify(out, null, 1));
console.log(JSON.stringify({ who, picks: out.picks, look: out.look, pages: seen.pages, taps: seen.taps, dead: dead.length, errors: out.errors.length }));
out.errors.forEach(e => console.log("ERROR " + e));
await b.close(); srv.close(); fs.rmSync(root, { recursive: true, force: true });
