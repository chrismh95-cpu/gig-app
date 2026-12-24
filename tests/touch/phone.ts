// A pretend iPhone for the gesture tests: serves dist/ the way GitHub Pages does (/gig-app/), opens it in Chromium
// at iPhone size with a frozen clock and the sample data, and sends real touch events through the browser's
// debugging channel (CDP Input.dispatchTouchEvent), the same events a finger makes.
import { createServer, type Server } from "node:http";
import { existsSync, readFileSync } from "node:fs";
import { extname, join } from "node:path";
import { chromium, devices, type Browser, type BrowserContext, type CDPSession, type Page } from "playwright";

const TYPES: Record<string, string> = { ".html": "text/html", ".js": "text/javascript", ".png": "image/png", ".webmanifest": "application/manifest+json" };
let server: Server, browser: Browser, port = 0;

export async function startAll() {
  if (!existsSync("dist/index.html")) throw new Error("Run `npm run build` first: the gesture tests use dist/.");
  server = createServer((req, res) => {
    const p = decodeURIComponent((req.url || "/").split("?")[0]).replace(/^\/gig-app\/?/, "") .replace(/\/$/, "/index.html") || "index.html", f = join("dist", p);
    if (p.includes("..") || !existsSync(f)) { res.writeHead(404); return res.end(); }
    res.writeHead(200, { "content-type": TYPES[extname(f)] || "application/octet-stream" }); res.end(readFileSync(f));
  });
  await new Promise<void>(r => server.listen(0, "127.0.0.1", r));
  port = (server.address() as any).port;
  browser = await chromium.launch();
}
export async function stopAll() { await browser?.close(); server?.close(); }

type Pt = [x: number, y: number, id?: number];
export class Phone {
  // Which whole version the tests in a file run on, at the plain address: "0" = today's app (what the older tests were written
  // for), "a" / "b" / "c" = a rival. PICKS='{"add":"a"}' on the command line overrides it for every file (to try a mix).
  // A locked preview folder is always opened the way it ships.
  static picks: Record<string, string> | null = { all: "0" };
  errors: string[] = [];
  constructor(public ctx: BrowserContext, public page: Page, private cdp: CDPSession) {}
  // The app exactly as it ships, whatever the file's own picks are. Picky only talks there (his words are written for those pages).
  static async shipped(device = "iPhone 14", fresh = false) { const was = Phone.picks; Phone.picks = null; try { return await Phone.open(device, fresh); } finally { Phone.picks = was; } }
  // fresh = a brand-new phone: nothing saved, so the startup wizard is up. Otherwise the made-up gigs are loaded.
  static async open(device = "iPhone 14", fresh = false, path = "") {
    const ctx = await browser.newContext({ ...devices[device], serviceWorkers: "block" });
    await ctx.route(/fonts\.(googleapis|gstatic)/, r => r.abort());
    // WIDE=1: every letter in a wider font, like the one GitHub's test machine falls back to. Catches rows that only just fit.
    if (process.env.WIDE) await ctx.addInitScript(() => addEventListener("DOMContentLoaded", () => { const s = document.createElement("style"); s.textContent = `body,button,input,select,textarea,h1,h2,h3{font-family:"DejaVu Sans","Liberation Sans",sans-serif!important}`; document.head.appendChild(s); }));
    // Same made-up ids every run.
    await ctx.addInitScript(() => { let s = 12345; Math.random = () => { s = (s * 1103515245 + 12345) & 0x7fffffff; return s / 0x7fffffff; }; });
    const picks = process.env.PICKS ? JSON.parse(process.env.PICKS) : Phone.picks;
    if (picks && !path) await ctx.addInitScript((p: string) => { try { if (localStorage.getItem("gig-app-picks") == null) localStorage.setItem("gig-app-picks", p); } catch (e) {} }, JSON.stringify(picks));
    // LOOK_ALL=roadcase: every test runs with that look on (its own words off, so tests that read the app's words still mean something).
    // For checking that a look leaves gestures, the keyboard and what fits on a row alone.
    if (process.env.LOOK_ALL && !path) await ctx.addInitScript((c: string) => { try { if (localStorage.getItem("gig-app-look") == null) { localStorage.setItem("gig-app-look", c); localStorage.setItem("gig-app-look-voice", "off"); if (c === "roadcase") localStorage.setItem("gig-app-look-dark", "1"); } } catch (e) {} }, process.env.LOOK_ALL);
    const page = await ctx.newPage(); const ph = new Phone(ctx, page, await ctx.newCDPSession(page));
    page.on("pageerror", e => ph.errors.push(String(e)));
    page.on("dialog", d => { ph.errors.push("browser pop-up: " + d.message()); d.dismiss(); });   // questions are asked in the app (ask()), never by the browser
    await page.clock.install({ time: new Date("2026-12-22T12:00:00") });
    await page.goto(`http://127.0.0.1:${port}/gig-app/${path}`, { waitUntil: "domcontentloaded" });
    await page.waitForFunction(() => !!document.querySelector("#app")?.innerHTML);
    // Picky's cards are off unless a test asks for them (D.settings.pickyBtn = false): they'd sit in the way of everything else.
    if (!fresh) await page.evaluate("suSample();D.settings.pickyBtn=true;render()");
    return ph;
  }
  close() { return this.ctx.close(); }
  wait(ms: number) { return this.page.waitForTimeout(ms); }
  run<T>(fn: (...a: any[]) => T, arg?: any): Promise<T> { return this.page.evaluate(fn as any, arg); }
  private touch(type: string, pts: Pt[]) { return this.cdp.send("Input.dispatchTouchEvent", { type: type as any, touchPoints: pts.map(([x, y, id]) => ({ x, y, id: id || 0 })) }); }
  down(...pts: Pt[]) { return this.touch("touchStart", pts); }
  move(...pts: Pt[]) { return this.touch("touchMove", pts); }
  up(...left: Pt[]) { return this.touch("touchEnd", left); }
  cancel() { return this.touch("touchCancel", []); }
  // One finger from (x0, y0) to (x1, y1). Fast by default (a flick).
  async swipe(x0: number, y0: number, x1: number, y1: number, steps = 5, gap = 4) {
    await this.down([x0, y0]);
    for (let i = 1; i <= steps; i++) { await this.move([x0 + (x1 - x0) * i / steps, y0 + (y1 - y0) * i / steps]); await this.wait(gap); }
    await this.up();
  }
  // Bars step aside while you type. To use one, a person taps Done on the keyboard first; this does the same when `sel` is hidden.
  done(sel: string) { return this.run((s: string) => { const e = document.querySelector(s); if (e && !e.getClientRects().length) (document.activeElement as HTMLElement)?.blur(); return new Promise<void>(r => setTimeout(r, 70)); }, sel); }
  // A pretend keyboard, both ways an iPhone reports one. "tab" (a Safari tab): only the visible part shrinks.
  // "home" (opened from the home screen): the whole window shrinks with it, so innerHeight and the visible height always match.
  async keyboard(up: boolean, how: "tab" | "home" = "tab") {
    const s = this.full ||= this.page.viewportSize()!;
    if (how === "home") await this.page.setViewportSize({ width: s.width, height: up ? s.height - 300 : s.height });
    else await this.run((up: boolean) => { if (up) Object.defineProperty(visualViewport, "height", { value: innerHeight - 300, configurable: true }); else delete (visualViewport as any).height; visualViewport!.dispatchEvent(new Event("resize")); }, up);
  }
  private full?: { width: number; height: number };
  // The page must never be wider than the screen or scrolled sideways.
  // "canPan" tries to push the page sideways the way a stray finger would: html and body hide sideways overflow,
  // but anything sticking out past the edge can still be panned to on an iPhone unless it's clipped.
  sideways() {
    return this.run(() => {
      const els = [document.documentElement, document.body, document.querySelector("#app")!]; let canPan = 0;
      for (const el of els) { const was = el.scrollLeft; el.scrollLeft = 500; canPan = Math.max(canPan, el.scrollLeft); el.scrollLeft = was; }
      return { wider: document.documentElement.scrollWidth - innerWidth, scrolledX: scrollX, canPan };
    });
  }
  box(sel: string) { return this.run((s: string) => { const r = document.querySelector(s)!.getBoundingClientRect(); return { x: r.left, y: r.top, w: r.width, h: r.height, cx: r.left + r.width / 2, cy: r.top + r.height / 2 }; }, sel); }
}
