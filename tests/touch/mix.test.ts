// Every whole version, and every lettered choice one at a time inside the main one: open the app as a made-up person, walk
// every tab and the main pages, and nothing may break: no page error, no complaint from the pieces, nothing wider than the
// screen, no empty page, the Dev page's door still on More, no button left that starts a tour, and nothing of the real app's
// storage touched. MIX_ALL=1 tries every piece there is (to decide which ones can be offered) instead of what's on offer.
import { afterAll, beforeAll, expect, test } from "vitest";
import { Phone, startAll, stopAll } from "./phone";
import { LOCKED } from "./locked";
declare const D: any, VAREAS: any, VPIECES: any, VWHOLE: any, vLineup: any, vPick: any, tab: any, openGig: any, openPeople: any, gigForm: any, closeSheet: any, today: any, ownKey: any, dv_fill: any, wizClose: any;
beforeAll(async () => { LOCKED.make(); await startAll(); }); afterAll(async () => { await stopAll(); LOCKED.drop(); });
const WHO: Record<string, string[]> = { all: ["A", "B", "C", "D"], import: ["C"], needs: ["C", "D"], money: ["C", "D"], home: ["B", "C", "D"], gigs: ["B", "D"], gig: ["B", "D"], setup: ["A"], more: ["B", "D"] };
const MARK: Record<string, string> = { "gig-app-data": "real data", "gig-app-token": "real token", "gig-app-picks": "real picks", "gig-app-theme": "dark", "gig-app-tips": "real tips", "gig-app-rb-uses": "real uses" };

test("each whole version, and each choice on its own among the main version's pages", async () => {
  const first = await Phone.open("iPhone 14", true, LOCKED.path);
  const combos: [string, string][] = await first.run((all: boolean) => [
    ...VWHOLE.map((w: any) => ["all", w.code]),
    ...Object.keys(VAREAS).filter(a => all || !VAREAS[a].fixed).flatMap(a => (all ? ["0", ...Object.keys(VPIECES[a] || {})] : vLineup(a)).filter((c: string) => c !== vPick(a)).map((c: string) => [a, c])),
  ], !!process.env.MIX_ALL);
  await first.close(); const bad: string[] = [];
  for (const [area, code] of combos) for (const who of WHO[area] || ["D"]) {
    const ph = await Phone.open("iPhone 14", true, LOCKED.path), said: string[] = [], at = `${area}/${code} as ${who}`;
    ph.page.on("console", m => { if (m.type() === "error" && !/Failed to load resource|fonts\.g|ERR_/.test(m.text())) said.push(m.text().slice(0, 160)); });
    try {
      await ph.run(([w, a, c, marks]: any[]) => { Object.entries(marks).forEach(([k, v]) => localStorage.setItem(k, v as string)); dv_fill(w); localStorage.setItem(ownKey("gig-app-slot"), w); localStorage.setItem(ownKey("gig-app-picks"), JSON.stringify({ [a]: c })); }, [who, area, code, MARK]);
      await ph.page.reload(); await ph.page.waitForFunction(() => !!document.querySelector("#app")?.innerHTML || !!document.querySelector("#wiz")?.innerHTML); await ph.wait(250);
      if (who === "A") { if (!await ph.run(() => !!document.querySelector("#wiz")?.innerHTML)) bad.push(`${at}: a brand-new person doesn't get the setup`); await ph.run(() => wizClose()); await ph.wait(150); }
      const steps: [string, () => unknown][] = [
        ["home", () => tab("home")], ["gigs", () => tab("gigs")], ["people", () => tab("people")], ["money", () => tab("money")], ["more", () => tab("more")],
        ["needs you", () => tab("admin")], ["options", () => tab("options")], ["settings", () => tab("settings")], ["profile", () => tab("profile")],
        ["a gig", () => { const g = D.gigs.find((g: any) => g.date >= today()) || D.gigs[0]; if (g) openGig(g.id); }],
        ["a past gig", () => { const g = [...D.gigs].reverse().find((g: any) => g.date < today()); if (g) openGig(g.id); }],
        ["a client", () => { if (D.clients[0]) openPeople("client", D.clients[0].id); }],
        ["new gig", () => { tab("gigs"); gigForm(); }], ["closed", () => { closeSheet(); tab("home"); }],
      ];
      for (const [name, fn] of steps) {
        await ph.run(fn); await ph.wait(140);
        const s = await ph.sideways(), look = await ph.run(() => ({
          empty: !document.querySelector("#app")!.textContent!.trim(), door: !!document.querySelector("#dv_door"),
          tour: [...document.querySelectorAll("#app [onclick],#sheet [onclick]")].filter(e => /tourStart\(|pickyHelp\(|pickySet\(|tipsAgain\(/.test(e.getAttribute("onclick")!) && e.getClientRects().length).length,
          notips: document.documentElement.classList.contains("v-notips"),
        }));
        if (s.wider || s.scrolledX || s.canPan) bad.push(`${at}, ${name}: sideways ${JSON.stringify(s)}`);
        if (look.empty) bad.push(`${at}, ${name}: empty page`);
        if (name === "more" && !look.door) bad.push(`${at}: no door to the Dev page on More`);
        if (look.notips && look.tour) bad.push(`${at}, ${name}: ${look.tour} button(s) for Picky's tips or tours, which are off here`);
      }
      const keys = await ph.run(() => Object.fromEntries(Object.keys(localStorage).filter(k => !k.startsWith("preview-v")).map(k => [k, localStorage.getItem(k)])));
      if (JSON.stringify(Object.entries(keys).sort()) !== JSON.stringify(Object.entries(MARK).sort())) bad.push(`${at}: the real app's storage changed: ${JSON.stringify(keys).slice(0, 200)}`);
      [...new Set([...ph.errors.map(e => String(e).slice(0, 160)), ...said])].forEach(e => bad.push(`${at}: ${e}`));
    } catch (e: any) { bad.push(`${at}: the walk stopped: ${String(e.message || e).split("\n")[0].slice(0, 200)}`); }
    await ph.close();
  }
  if (process.env.MIX_ALL) console.log("MIX " + combos.map(c => c.join("/")).join(" ") + "\n" + (bad.join("\n") || "all fine"));
  expect(bad).toEqual([]);
}, 900000);
