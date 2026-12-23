// The pretend iPhone behind the blind tests: serves a built copy as a locked preview, opens it, blocks the internet,
// and catches whatever the app hands to the phone's other apps. Used by server.mjs and shots.mjs.
import { createServer } from "node:http";
import { existsSync, readFileSync, statSync } from "node:fs";
import { extname, join } from "node:path";
import { chromium, devices } from "playwright";

const TYPES = { ".html": "text/html", ".js": "text/javascript", ".png": "image/png", ".webmanifest": "application/manifest+json" };
export const NOW = "2026-12-22T12:00:00";   // the same moment as tests/touch/phone.ts
export const sleep = ms => new Promise(r => setTimeout(r, ms));

// One copy on its own port, at /gig-app/preview/<v>/ and nowhere else (the root address would be "the real app").
export async function serve(dist, v) {
  if (!existsSync(join(dist, "index.html"))) throw new Error("No built app in " + dist);
  const base = `/gig-app/preview/${v}/`;
  const server = createServer((req, res) => {
    const u = decodeURIComponent((req.url || "/").split("?")[0]), p = u.startsWith(base) ? u.slice(base.length) || "index.html" : "", f = join(dist, p);
    if (!p || p.includes("..") || !existsSync(f) || !statSync(f).isFile()) { res.writeHead(404); return res.end(); }
    res.writeHead(200, { "content-type": TYPES[extname(f)] || "application/octet-stream" }); res.end(readFileSync(f));
  });
  await new Promise(r => server.listen(0, "127.0.0.1", r));
  return { url: `http://127.0.0.1:${server.address().port}${base}`, close: () => server.close() };
}

// Runs before the app: judge mode, and a tap on the wire for everything handed to the phone (messages, mail, calls, maps, share, copy, files).
function wire(v) {
  try { if (location.pathname.includes(`/preview/${v}/`)) localStorage.setItem(`preview-${v}-gig-app-judge`, "1"); } catch (e) {}
  const out = o => { try { window.__handed({ ...o, at: Date.now() }); } catch (e) {} };
  const dec = s => { try { return decodeURIComponent(s); } catch (e) { return s; } };
  const read = url => {
    const m = /^(sms|mailto|tel|facetime):([^?&]*)[?&]?(.*)$/i.exec(url);
    if (m) { const q = Object.fromEntries(m[3].split("&").filter(Boolean).map(x => { const i = x.indexOf("="); return [x.slice(0, i).toLowerCase(), dec(x.slice(i + 1))]; })); return { kind: { sms: "sms", mailto: "mail", tel: "call", facetime: "call" }[m[1].toLowerCase()], to: dec(m[2]), text: q.body || "", subject: q.subject || "", url }; }
    return { kind: /maps\.|\/maps|^maps:|^geo:/i.test(url) ? "maps" : "link", to: "", text: "", subject: "", url };
  };
  const ours = url => { try { const u = new URL(url, location.href); return u.origin === location.origin && u.pathname.startsWith(`/gig-app/preview/${v}/`) || u.protocol === "blob:" || u.protocol === "javascript:"; } catch (e) { return false; } };
  // Links: caught after the app's own handlers have run.
  addEventListener("click", e => { const a = e.target.closest && e.target.closest("a[href]"); if (!a || e.defaultPrevented || a.hasAttribute("download") || ours(a.href)) return; e.preventDefault(); out(read(a.href)); });
  // location.href = "sms:…" and anything else that would leave the page.
  if (window.navigation) navigation.addEventListener("navigate", e => { const u = e.destination.url; if (e.navigationType === "reload" || e.hashChange || ours(u) || e.downloadRequest) return; if (e.cancelable) e.preventDefault(); out(read(u)); });
  window.open = url => { out(url ? read(String(new URL(url, location.href))) : { kind: "link", url: "" }); return null; };
  window.print = () => out({ kind: "print", to: "", text: "", subject: "" });
  const share = async d => { d = d || {}; out({ kind: "share", to: "", text: [d.text, d.url].filter(Boolean).join(" "), subject: d.title || "", files: [...d.files || []].map(f => f.name) }); };
  Object.defineProperty(navigator, "share", { value: share, configurable: true }); Object.defineProperty(navigator, "canShare", { value: () => true, configurable: true });
  const clip = { writeText: async t => out({ kind: "copy", to: "", text: String(t), subject: "" }), write: async () => out({ kind: "copy", to: "", text: "(a picture)", subject: "" }), readText: async () => "" };
  try { Object.defineProperty(navigator, "clipboard", { value: clip, configurable: true }); } catch (e) {}
}

// Every request is blocked and written down below; this makes sure of it: the browser itself can only find this machine.
const OFFLINE = ["--no-proxy-server", "--host-resolver-rules=MAP * ~NOTFOUND, EXCLUDE 127.0.0.1"];
let browser = null, launching = null;
export async function getBrowser() {
  if (browser && browser.isConnected()) return browser;
  return launching ||= chromium.launch({ args: OFFLINE }).then(b => { browser = b; launching = null; return b; });
}
export const stopBrowser = () => browser && browser.close();

export async function openPhone(site, v, { scale = 1, dark = false } = {}) {
  const b = await getBrowser(), log = { errors: [], blocked: [], handed: [] };
  const ctx = await b.newContext({ ...devices["iPhone 14"], ...(scale === 1 ? {} : { viewport: { width: 390, height: 844 } }), deviceScaleFactor: scale, serviceWorkers: "block", colorScheme: dark ? "dark" : "light" });
  await ctx.route("**/*", r => {
    const u = r.request().url();
    if (u.startsWith(site.url) || /^(data|blob):/.test(u)) return r.continue();
    if (!/fonts\.(googleapis|gstatic)/.test(u)) log.blocked.push(u.slice(0, 300) + (/workers\.dev/.test(u) ? "   <- BUG: the real server" : ""));
    return r.abort();
  });
  await ctx.exposeBinding("__handed", (_, o) => { log.handed.push(o); });
  await ctx.addInitScript(() => { let s = 12345; Math.random = () => { s = (s * 1103515245 + 12345) & 0x7fffffff; return s / 0x7fffffff; }; });   // same made-up ids every run
  await ctx.addInitScript(wire, v);
  const page = await ctx.newPage(), cdp = await ctx.newCDPSession(page);
  page.on("pageerror", e => log.errors.push(String(e)));
  page.on("console", m => { if (m.type() === "error" && !/Failed to load resource|ERR_FAILED/.test(m.text())) log.errors.push("console: " + m.text().slice(0, 300)); });
  page.on("dialog", d => { log.errors.push("browser pop-up: " + d.message()); d.dismiss().catch(() => {}); });
  page.on("download", d => { log.handed.push({ kind: "file", to: "", text: d.suggestedFilename(), subject: "", at: Date.now() }); d.cancel().catch(() => {}); });
  page.on("filechooser", () => { log.handed.push({ kind: "asks for a file", to: "", text: "", subject: "", at: Date.now() }); });
  ctx.on("page", p => { if (p !== page) { log.errors.push("a second browser tab opened: " + p.url()); p.close().catch(() => {}); } });
  await page.clock.install({ time: new Date(NOW) });
  const ready = () => page.waitForFunction(() => !!document.querySelector("#app")?.innerHTML, null, { timeout: 20000 });
  await page.goto(site.url, { waitUntil: "domcontentloaded" }); await ready();
  const touch = (type, pts) => cdp.send("Input.dispatchTouchEvent", { type, touchPoints: pts.map(([x, y]) => ({ x, y, id: 0 })) });
  const ph = {
    ctx, page, log, ready,
    async tap(x, y) { await touch("touchStart", [[x, y]]); await sleep(40); await touch("touchEnd", []); },
    // hold: the finger rests a moment before it lifts, so the page stops where the finger does (no glide)
    async drag(x0, y0, x1, y1, steps = 10, gap = 12, hold = false) { await touch("touchStart", [[x0, y0]]); for (let i = 1; i <= steps; i++) { await touch("touchMove", [[x0 + (x1 - x0) * i / steps, y0 + (y1 - y0) * i / steps]]); await sleep(gap); } if (hold) for (let i = 0; i < 5; i++) { await sleep(30); await touch("touchMove", [[x1, y1 + (i % 2 ? .5 : 0)]]); } await touch("touchEnd", []); },
    async reload() { await page.reload({ waitUntil: "domcontentloaded" }); await ready(); },
    close: () => ctx.close().catch(() => {}),
  };
  // What a job can use to set the phone up and to look at the result (tools/judge/jobs.mjs).
  ph.h = {
    v, keep: {}, eval: (fn, arg) => page.evaluate(fn, arg), reload: ph.reload,
    async fresh() { await page.evaluate(v => { Object.keys(localStorage).filter(k => k.startsWith(`preview-${v}-`) && !k.endsWith("gig-app-judge")).forEach(k => localStorage.removeItem(k)); }, v); await ph.reload(); },
    async persona(id) {
      await page.evaluate(([v, id]) => localStorage.setItem(`preview-${v}-gig-app-slot`, id), [v, id]); await ph.reload();
      const made = await page.evaluate(id => { if (D.gigs.length || D.setup && D.setup.done) return false; const p = PERSONAS.find(p => p.id === id); if (!p) throw new Error("No made-up person " + id); D = p.make(); save(); return true; }, id);
      if (made) await ph.reload();   // opened again, so the app starts the way it would for this person
    },
    outbox: async () => log.handed.slice(),
    appOutbox: () => page.evaluate(() => typeof OUTBOX === "undefined" ? [] : OUTBOX),
  };
  return ph;
}
