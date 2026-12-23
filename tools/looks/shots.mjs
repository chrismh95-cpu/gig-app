// Pictures of a look, to look at while building it.
//   node tools/looks/shots.mjs --look roadcase --out /abs/folder [--dark] [--who D] [--device "iPhone 14"] [--only home,gig] [--dist dist]
// Serves a built folder (npm run build first), opens it on a pretend iPhone as one of the four made-up people (A brand new,
// B a drummer who gets called, C fresh from a calendar with 40 gigs, D a bandleader with two bands; default D), turns the look on,
// and saves one picture per page: what a person sees first (the screen), and for long pages the whole page as well (-full),
// plus a .txt with every line of words on that page (what a look's voice can swap).
// --look "" (or none) = the standard look. --dark = with Light or dark on Dark. Clock frozen at noon, Dec 22 2026.
import { chromium, devices } from "playwright";
import http from "node:http"; import fs from "node:fs"; import path from "node:path";
const a = process.argv.slice(2), opt = k => { const i = a.indexOf("--" + k); return i < 0 ? "" : (a[i + 1] !== undefined && !a[i + 1].startsWith("--") ? a[i + 1] : "1"); };
const root = path.resolve(opt("dist") || "dist"), look = opt("look") === "1" ? "" : opt("look"), who = opt("who") || "D", out = path.resolve(opt("out") || "look-shots"), only = opt("only") ? opt("only").split(",") : null;
if (!fs.existsSync(path.join(root, "index.html"))) { console.error("No built app in " + root + ": run npm run build first."); process.exit(1); }
fs.mkdirSync(out, { recursive: true });
const srv = http.createServer((q, r) => { let p = decodeURIComponent(q.url.split("?")[0]).replace(/^\/gig-app/, ""); if (p.endsWith("/")) p += "index.html"; const f = path.join(root, p); if (!f.startsWith(root) || !fs.existsSync(f) || fs.statSync(f).isDirectory()) { r.writeHead(404); return r.end(); } r.writeHead(200, { "content-type": f.endsWith(".html") ? "text/html" : f.endsWith(".js") ? "text/javascript" : "application/octet-stream" }); r.end(fs.readFileSync(f)); }).listen(0);
await new Promise(r => srv.on("listening", r));
const b = await chromium.launch(), ctx = await b.newContext({ ...devices[opt("device") || "iPhone 14"], deviceScaleFactor: 1, serviceWorkers: "block" });
await ctx.route(u => u.hostname !== "127.0.0.1", r => r.abort());   // nothing from outside: what you see is what the one file carries
const page = await ctx.newPage(); await page.clock.install({ time: new Date("2026-12-22T12:00:00") });
page.on("pageerror", e => console.log("PAGE ERROR", String(e))); page.on("console", m => { if (m.type() === "error" && !/Failed to load resource|ERR_/.test(m.text())) console.log("CONSOLE ERROR", m.text().slice(0, 300)); });
const up = () => page.waitForFunction(() => !!document.querySelector("#app")?.innerHTML || !!document.querySelector("#wiz")?.innerHTML);
await page.goto(`http://127.0.0.1:${srv.address().port}/gig-app/`, { waitUntil: "domcontentloaded" }); await up();
await page.evaluate(([who, look, dark]) => {
  if (who === "A") localStorage.removeItem(ownKey("gig-app-data")); else localStorage.setItem(ownKey("gig-app-data"), JSON.stringify(PERSONAS.find(p => p.id === who).make()));
  localStorage.setItem(ownKey("gig-app-theme"), dark ? "dark" : "light"); lookSet(look, false);
}, [who, look, !!opt("dark")]);
await page.reload(); await up(); await page.waitForTimeout(400);
const got = await page.evaluate(() => [document.documentElement.dataset.look || "", document.documentElement.classList.contains("dark"), document.querySelector('meta[name="theme-color"]').content]);
console.log(`look: ${got[0] || "standard"} · dark: ${got[1]} · the phone's bar: ${got[2]} · as ${who}`);
// Each page: a name, and what to run to get there. Closed pop-ups first; a page that isn't there for this person is skipped.
const PAGES = [
  ["home", `tab("home")`], ["gigs", `tab("gigs")`], ["people", `tab("people")`], ["money", `tab("money")`], ["more", `tab("more")`],
  ["gig-ahead", `(() => { const g = D.gigs.filter(g => g.date > today() && g.status !== "cancelled").sort((a, b) => a.date.localeCompare(b.date))[0]; if (g) openGig(g.id); return !!g; })()`],
  ["gig-played", `(() => { const g = D.gigs.filter(g => g.date < today() && ["booked", "invoiced"].includes(g.status)).sort((a, b) => b.date.localeCompare(a.date))[0]; if (g) openGig(g.id); return !!g; })()`],
  ["gig-paid", `(() => { const g = D.gigs.filter(g => g.status === "paid").sort((a, b) => b.date.localeCompare(a.date))[0]; if (g) openGig(g.id); return !!g; })()`],
  ["client", `(() => { const c = D.clients[0]; if (c) openPeople("client", c.id); return !!c; })()`],
  ["venue", `(() => { const v = D.venues[0]; if (v) openPeople("venue", v.id); return !!v; })()`],
  ["band", `(() => { const x = D.bands[0]; if (x) openPeople("band", x.id); return !!x; })()`],
  ["needs-you", `tab("admin")`], ["what-i-track", `tab("track")`], ["options", `tab("options")`], ["settings", `tab("settings")`], ["profile", `tab("profile")`], ["coach", `tab("coach")`], ["follow-up", `tab("marketing")`], ["flyers", `tab("flyers")`],
  ["add-a-gig", `tab("gigs"); gigForm()`],
  ["add-a-gig-typed", `(() => { tab("gigs"); gigForm(); const e = document.querySelector("#sheet textarea, #sheet input[type=text], #sheet input:not([type])"); if (e) { e.value = "Blue Heron this Saturday 7 to 10, $250, booked by Jo"; e.dispatchEvent(new Event("input", { bubbles: true })); } return !!e; })()`],
  ["edit-when", `(() => { const g = D.gigs.filter(g => g.date > today())[0]; if (!g) return false; openGig(g.id); gigEdit(g.id, "when"); return true; })()`],
  ["edit-pay", `(() => { const g = D.gigs.filter(g => g.date > today())[0]; if (!g) return false; openGig(g.id); gigEdit(g.id, "pay"); return true; })()`],
  ["pick-list", `(() => { const g = D.gigs.filter(g => g.date > today())[0]; if (!g) return false; openGig(g.id); gigEdit(g.id, "client"); const s = document.querySelector("#sheet select"); if (s) pickOpen(s); return !!s; })()`],
  ["tidy-up", `(() => { if (!D.gigs.some(g => g.needsInfo)) return false; tab("home"); batchFill(); return true; })()`],
  ["question", `tab("home"); void ask("Delete this gig?", "It can't be brought back.", { yes: "Delete", no: "Keep it", danger: true })`],
  ["message", `tab("home"); toast("Saved: only this gig")`],
  ["search", `tab("home"); searchSheet()`],
  ["invoice-paper", `(() => { const g = D.gigs.filter(g => g.date < today() && +g.pay > 0 && g.clientId)[0]; if (!g || typeof quickInvoice !== "function") return false; openGig(g.id); quickInvoice(g.id); return true; })()`],
  ["month", `(() => { tab("money"); go("month", today().slice(0, 7)); return true; })()`],
  ["setup", `(() => { D.setup = {}; setupOpen(); return true; })()`],
];
const W = devices[opt("device") || "iPhone 14"].viewport;
for (const [name, js] of PAGES) {
  if (only && !only.includes(name)) continue;
  try {
    await page.evaluate(`(() => { try { if (typeof wizClose === "function" && document.querySelector("#wiz")?.innerHTML) wizClose(); document.querySelector("#ask_no")?.click(); closeSheet(); } catch (e) {} })()`); await page.waitForTimeout(120);
    const ok = await page.evaluate(js); if (ok === false) { console.log("skipped", name, "(not there for this person)"); continue; }
    await page.waitForTimeout(650); await page.evaluate(() => scrollTo(0, 0)); await page.waitForTimeout(80);
    await page.screenshot({ path: path.join(out, name + ".png") });
    // Every line of words on the page, as the app says them (for a look's voice: a key must be one of these, exactly).
    fs.writeFileSync(path.join(out, name + ".txt"), (await page.evaluate(() => { const o = new Set(), w = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT); while (w.nextNode()) { const e = w.currentNode.parentElement, t = w.currentNode.nodeValue.trim(); if (t && e && e.getClientRects().length && !e.closest("script,style,option,select,input,textarea,.paper,.setl,#print")) o.add(t); } return [...o]; })).join("\n") + "\n");
    const tall = await page.evaluate(() => document.querySelector("#sheet .ov, #wiz:not(:empty), #ask:not(:empty)") ? 0 : Math.min(3600, document.documentElement.scrollHeight));
    if (tall > W.height + 40) { await page.setViewportSize({ width: W.width, height: tall }); await page.waitForTimeout(250); await page.screenshot({ path: path.join(out, name + "-full.png") }); await page.setViewportSize(W); await page.waitForTimeout(150); }
    console.log("saved", name + (tall > W.height + 40 ? " (+ -full)" : ""));
  } catch (e) { console.log("FAILED", name, String(e).split("\n")[0].slice(0, 200)); }
}
await b.close(); srv.close();
