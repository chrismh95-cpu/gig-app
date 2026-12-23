// Screenshots for a design critic. node tools/judge/shots.mjs --dist <dist> --v <v100.x> --person <A|B|C|D> --out <dir> [--dark]
// 390 x 844 at double sharpness; long pages in full, with the taskbar at the very end.
// Finds its way by what's on the screen (the taskbar, visible buttons and rows), since versions rename things. A page it can't reach is noted, not fatal.
import { mkdirSync } from "node:fs";
import { join, resolve } from "node:path";
import { aim, eyes } from "./eyes.mjs";
import { openPhone, serve, sleep, stopBrowser } from "./phone.mjs";
const arg = (k, d) => { const i = process.argv.indexOf("--" + k); return i > 0 ? process.argv[i + 1] : d; };
const dist = resolve(arg("dist", "dist")), v = arg("v"), person = arg("person", "D"), out = resolve(arg("out", "shots")), dark = process.argv.includes("--dark");
if (!v) { console.error("shots.mjs --dist <dist> --v <v100.x> --person <A|B|C|D> --out <dir> [--dark]"); process.exit(1); }
mkdirSync(out, { recursive: true });
const site = await serve(dist, v), missed = [], saved = []; let ph = null, n = 0;
const see = () => ph.page.evaluate(eyes), quiet = () => sleep(650);
async function shot(name) {
  const f = join(out, `${String(++n).padStart(2, "0")}-${name.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "").slice(0, 48)}.png`);
  // A page longer than the screen is taken on a phone stretched to the page's length, so the taskbar sits at its end and covers nothing.
  const tall = await ph.page.evaluate(() => [...document.querySelectorAll("[role=dialog]")].some(d => d.checkVisibility()) ? 0 : Math.min(6000, document.documentElement.scrollHeight));
  if (tall > 844) { await ph.page.setViewportSize({ width: 390, height: tall }); await ph.page.evaluate(() => scrollTo(0, 0)); await sleep(350); }
  await ph.page.screenshot({ path: f }); if (tall > 844) await ph.page.setViewportSize({ width: 390, height: 844 }); saved.push(f);
}
const step = async (name, fn) => { try { await fn(); } catch (e) { missed.push(`${name}: ${String(e.message || e).split("\n")[0]}`); } };
async function tapEl(find, arg, what) {   // find runs in the page and returns the element
  const ok = await ph.page.evaluateHandle(find, arg).then(h => h.asElement()); if (!ok) throw new Error("couldn't find " + what);
  await ok.evaluate(e => { const r = e.getBoundingClientRect(); if (r.top < 60 || r.bottom > innerHeight - 110) scrollBy(0, r.top - innerHeight * .35); }); await sleep(120);
  const p = await ok.evaluate(e => { window.__eyes = [e]; }) ?? await ph.page.evaluate(aim, 0); if (!p) throw new Error(what + " can't be tapped"); await ph.tap(p.x, p.y); await quiet();
}
const tabs = () => ph.page.evaluate(() => [...document.querySelectorAll("#tabs button, #tabs a")].filter(b => b.checkVisibility()).map(b => (b.getAttribute("aria-label") || b.textContent).trim()));
const goTab = t => tapEl(t => [...document.querySelectorAll("#tabs button, #tabs a")].find(b => (b.getAttribute("aria-label") || b.textContent).trim() === t), t, "the taskbar's " + t);
const home = async () => { await ph.reload(); await quiet(); };   // a clean start: no pop-up or page left open
const moved = async (was, what) => { const st = await see(); if (st.sig === was.sig) throw new Error(what + " didn't open anything"); return st; };

ph = await openPhone(site, v, { scale: 2, dark });
await step("the first setup screen", async () => { await quiet(); await shot("setup first screen"); });
if (person !== "A") await step("loading person " + person, () => ph.h.persona(person)); else await step("putting the setup off", async () => { await ph.h.persona("A"); await tapEl(() => [...document.querySelectorAll("[role=dialog] button")].find(b => /^(later|not now|skip)/i.test(b.textContent.trim())), null, "a way out of the setup"); });
await quiet();
const T = await tabs().catch(() => []); if (!T.length) missed.push("the taskbar: no buttons found in #tabs");
for (const t of T) await step("the tab " + t, async () => { await goTab(t); await shot("tab " + t); });

// Every tile and row on More, one level deep. More is the last button on the taskbar that says so, or the last one.
const more = T.find(t => /more|menu|you/i.test(t)) || T[T.length - 1];
if (more) await step("what's on " + more, async () => {
  await home(); await goTab(more); const was = await see();
  const names = await ph.page.evaluate(() => [...document.querySelectorAll("#app button, #app a[href], #app [onclick]")].filter(b => { const r = b.getBoundingClientRect(); return b.checkVisibility() && !b.closest("[inert],header") && r.width > 100 && r.height > 40 && b.textContent.trim(); }).map(b => b.textContent.replace(/\s+/g, " ").trim()));
  for (const name of [...new Set(names)].slice(0, 16)) await step(`${more} › ${name.slice(0, 40)}`, async () => {
    await tapEl(name => [...document.querySelectorAll("#app button, #app a[href], #app [onclick]")].find(b => b.checkVisibility() && !b.closest("[inert],header") && b.textContent.replace(/\s+/g, " ").trim() === name), name, name.slice(0, 40));
    const st = await see(); if (st.sig !== was.sig) await shot(`${more} ${st.layer || st.page || name}`); else missed.push(`${more} › ${name.slice(0, 40)}: didn't open anything`); await home(); await goTab(more);
  });
});
const D1 = await ph.h.eval(() => { const t = typeof today === "function" ? today() : "2026-12-22", up = D.gigs.filter(g => g.date >= t && g.status !== "cancelled").sort((a, b) => a.date.localeCompare(b.date))[0]; return { gigs: (up ? [up] : []).concat(D.gigs).map(g => g.title), clients: D.clients.map(c => c.name) }; }).catch(() => ({ gigs: [], clients: [] }));
// The smallest visible thing on the page that a tap works on and that has this name in it.
const byName = names => { const l = [...document.querySelectorAll("#app button, #app a, #app [onclick]")].filter(b => b.checkVisibility() && !b.closest("[inert]") && b.getBoundingClientRect().width > 140); for (const b of l) if (names.some(n => n && b.textContent.includes(n))) return b; return null; };
await step("a gig's page", async () => { await home(); await goTab(T.find(t => /gig/i.test(t)) || T[1]); const was = await see(); await tapEl(byName, D1.gigs, "a gig in the list"); await moved(was, "the first gig"); await shot("a gig"); });
await step("a client's page", async () => {
  await home(); const was0 = T.find(t => /people|client|contact/i.test(t)); if (was0) await goTab(was0); else { await goTab(more); await tapEl(() => [...document.querySelectorAll("#app button, #app [onclick]")].find(b => /people|clients|contacts/i.test(b.textContent)), null, "a way to clients"); }
  const was = await see(); await tapEl(byName, D1.clients, "a client in the list"); await moved(was, "the first client"); await shot("a client");
});
await step("adding a gig", async () => {
  const isAdd = () => [...document.querySelectorAll("button, a[href], [role=button]")].filter(b => b.checkVisibility() && !b.closest("[inert]")).find(b => /^\+?\s*(add|new)( a)?( new)? gig|^add$/i.test((b.getAttribute("aria-label") || b.textContent).trim()));
  await home(); if (!await ph.page.evaluate(isAdd)) await goTab(T.find(t => /gig/i.test(t)) || T[1]); const was = await see(); await tapEl(isAdd, null, "a button that adds a gig"); await moved(was, "Add a gig"); await shot("add a gig");
  // Pop-ups scroll inside themselves: a second picture of the rest of it.
  const more = await ph.page.evaluate(() => { const s = [...document.querySelectorAll("[role=dialog]")].filter(d => !d.closest("[inert]")).pop(); if (!s || s.scrollHeight < s.clientHeight + 20) return false; s.scrollTop = s.scrollHeight; return true; }); if (more) { await sleep(300); await shot("add a gig, further down"); }
});
console.log(`${saved.length} pictures in ${out}:\n` + saved.map(f => "  " + f).join("\n") + (missed.length ? "\nNot reached:\n  " + missed.join("\n  ") : "") + (ph.log.errors.length ? "\nErrors on the way:\n  " + ph.log.errors.join("\n  ") : "") + (ph.log.blocked.length ? "\nBlocked requests:\n  " + [...new Set(ph.log.blocked)].join("\n  ") : ""));
await ph.close(); await stopBrowser(); site.close(); process.exit(0);
