// Buttons never crowd or cover what's above them (Christopher, Dec 23). Every pop-up with a button that floats at the bottom, and
// every page above the taskbar: with nothing left to scroll, everything is clear of the button. Three phone sizes, each with the
// strip an iPhone keeps free at the bottom (the home bar), because that strip is what pushed the buttons up over the last line.
import { afterAll, beforeAll, describe, expect, test } from "vitest";
import { Phone, startAll, stopAll } from "./phone";
import { fresh, places } from "./places";
beforeAll(async () => { Phone.picks = null; await startAll(); }); afterAll(async () => { await stopAll(); });   // the app as it ships
const W = (ph: Phone, c: string) => ph.run((c: string) => (window as any).eval(c), c);
const SIZES: [string, number, number, number][] = [["iPhone SE", 375, 667, 0], ["iPhone 14", 390, 844, 34], ["iPhone 14 Pro Max", 430, 932, 34]];
const phone = async ([dev, w, h, home]: [string, number, number, number]) => {
  const ph = await Phone.open(dev); await ph.page.setViewportSize({ width: w, height: h });
  const cdp = await ph.ctx.newCDPSession(ph.page); await cdp.send("Emulation.setSafeAreaInsetsOverride" as any, { insets: { bottom: home, bottomMax: home } } as any); await ph.wait(60); return ph;
};
const G = `D.gigs.find(g=>g.act!=="solo"&&g.date<"2026-12-01").id`, N = `D.gigs.find(g=>g.act!=="solo"&&g.date>today()).id`, C = `D.clients[0].id`;
const MORE: [string, string][] = [
  ...["when", "client", "venue", "who", "pay", "title", "notes"].flatMap(p => [["Gig, " + p, `openGig(${N});gigEdit(${N},"${p}")`]] as [string, string][]),
  ["Got paid", `rb_paid(${G})`], ["Tidy up", `${fresh};batchFill()`], ["For taxes", `tab("money");exportAsk()`], ["Emails", `mailSheet(${C})`], ["Calendar jump", `tab("gigs");calJump("2026-12")`], ["Earlier copies", `tab("settings");historySheet([{id:"a".repeat(24),at:Date.now(),version:2,gigs:5},{id:"b".repeat(24),at:Date.now()-864e5,version:1,gigs:4}])`],
  ["Contacts to add", `contactSheet()`], ["Quick invoice", `quickInvoice(${G})`], ["Not yet", `fk_notyet(${G})`], ["Picky", `tab("gigs");pickyHelp()`],
  ["Split rule, nothing set", `D.bands[0].rules=[];openPeople("band",D.bands[0].id);ruleForm(D.bands[0].id)`], ["Split rule, edit", `ruleForm(D.bands[0].id,D.bands[0].rules[0]&&D.bands[0].rules[0].id)`],
];
// What the bottom button of the top pop-up is over, once it's scrolled as far as it goes. gap = room under the last thing above it.
const under = (ph: Phone) => ph.run(() => {
  const s = [...document.querySelectorAll("#sheet .ov .sheet")].pop() as HTMLElement; if (!s) return null; const open = s.scrollHeight - s.clientHeight; s.scrollTop = 1e6;
  const b = [...s.querySelectorAll(".sbtn,.sbar,.impgo")].filter(e => e.getClientRects().length && getComputedStyle(e).position === "sticky").pop() as HTMLElement; if (!b) return { none: true, open, gap: 99, what: "" };
  const r = b.getBoundingClientRect(); let gap = 99, what = "";
  for (const e of s.querySelectorAll("*")) { if (e.closest(".shtop") || b.contains(e) || e.contains(b) || !e.getClientRects().length || !(b.compareDocumentPosition(e) & Node.DOCUMENT_POSITION_PRECEDING)) continue;
    if (e.children.length && !e.matches(".card,.in,.seg,.rf-sum")) continue; const q = e.getBoundingClientRect(); if (q.height && q.width && r.top - q.bottom < gap) { gap = r.top - q.bottom; what = (e.id || String(e.className) || e.tagName) + " " + (e.textContent || "").trim().slice(0, 24); } }
  const low = s.getBoundingClientRect().bottom - r.bottom; return { none: false, open, gap: Math.round(gap), low: Math.round(low), what };
});
describe.each(SIZES)("%s", (...z) => {
  test("no pop-up's button covers or crowds what's above it", async () => {
    const ph = await phone(z), bad: string[] = [], near: string[] = []; let n = 0;
    for (const [name, open] of [...places("f"), ...MORE]) {
      try { await W(ph, `try{wizClose()}catch(e){}closeSheet();tab("home");${open};0`); } catch (e) { bad.push(`${name}: ${String(e).slice(0, 90)}`); continue; }
      await ph.run(() => (document.activeElement as HTMLElement)?.blur()); await ph.wait(400); const u = await under(ph); if (!u || u.none) continue; n++;
      if (u.gap < 10) bad.push(`${name}: ${u.gap}px under "${u.what}"`); if (u.open > 1 && u.open < 45) near.push(`${name} ${u.open}`);
    }
    if (process.env.NEAR) console.log(z[0], n, "nearly fit:", near);
    expect(bad).toEqual([]); expect(n).toBeGreaterThan(35); expect(ph.errors).toEqual([]); await ph.close();
  }, 180000);
  test("no page ends behind the taskbar or the Select bar", async () => {
    const ph = await phone(z), bad: string[] = [];
    for (const go of [...["home", "gigs", "people", "money", "more", "admin", "track", "options", "settings", "profile", "coach", "marketing", "flyers"].map(t => `tab("${t}")`), `openGig(${N})`, `openGig(${G})`, `openPeople("client",${C})`, `openPeople("venue",D.venues[0].id)`, `openPeople("musician",D.musicians[0].id)`, `openPeople("band",D.bands[0].id)`, `openMoney("invoices")`, `openMoney("car")`, `openMoney("month","2026-12")`, `seeUnpaid("all")`]) {
      await W(ph, `closeSheet();${go};0`); await ph.wait(120); await ph.run(() => scrollTo(0, 1e6)); await ph.wait(120);
      const r = await ph.run(() => { const bars = [...document.querySelectorAll("#tabs,.selfix")].filter(e => e.getClientRects().length).map(e => e.getBoundingClientRect().top), top = Math.min(...bars); let gap = 99, what = ""; for (const e of document.querySelectorAll("#app *")) { if (e.closest(".selfix,[inert]") || e.children.length || !(e.textContent || "").trim() && !e.matches("input,select,textarea,img") || !(e as HTMLElement).checkVisibility({ visibilityProperty: true, opacityProperty: true })) continue; const q = e.getBoundingClientRect(); if (q.height && q.width && top - q.bottom < gap) { gap = top - q.bottom; what = (e.textContent || e.className || e.tagName).toString().slice(0, 30); } } return { gap: Math.round(gap), what }; });
      if (r.gap < 8) bad.push(`${go}: ${r.gap}px under "${r.what}"`);
    }
    expect(bad).toEqual([]); expect(ph.errors).toEqual([]); await ph.close();
  }, 120000);
});
