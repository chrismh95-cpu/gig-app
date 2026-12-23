// Text from outside (calendar files, backups, typed names) is only ever shown, whatever characters it has in it.
import { afterAll, afterEach, beforeAll, expect, test } from "vitest";
import { Phone, startAll, stopAll } from "./phone";
declare const importICS: any, impList: any, tab: any, go: any, sample: any, migrate: any, closeSheet: any, render: any, VIEWS: any, ui: any, needsYou: any, CMODS: any, esc: any; declare let nav: any, D: any, IMP: any;
let ph: Phone;
beforeAll(startAll); afterAll(stopAll);
afterEach(async () => { expect(ph.errors).toEqual([]); await ph.close(); });
const tapOn = async (sel: string) => { await ph.done(sel); await ph.run((s: string) => document.querySelector(s)!.scrollIntoView({ block: "center" }), sel); await ph.wait(40); const b = await ph.box(sel); await ph.down([b.cx, b.cy]); await ph.wait(30); await ph.up(); await ph.wait(250); };
const ODD = `x');window.__ran=1;('"><img src=x onerror=window.__ran=1>&#39;);window.__ran=1;(&#39;[{\\`;

test("a calendar event with an odd UID ticks and unticks like any other, and stays text", async () => {
  ph = await Phone.open();
  await ph.run((odd: string) => {
    const ev = (uid: string, name: string, d: string) => `BEGIN:VEVENT\r\nUID:${uid}\r\nSUMMARY:${name}\r\nLOCATION:${name}\r\nDTSTART:${d}T190000\r\nDTEND:${d}T220000\r\nEND:VEVENT\r\n`;
    importICS(new File(["BEGIN:VCALENDAR\r\n" + ev(odd, "Odd one " + odd, "20261230") + ev("plain-1@example.com", "Plain one", "20261231") + ev("plain-2@example.com", "Plain two", "20270102") + "END:VCALENDAR"], "a.ics"));
  }, ODD); await ph.wait(500);
  const sel = () => ph.run(() => IMP.evs.map((e: any) => IMP.sel.has(e.key))); expect(await ph.run(() => IMP.evs[0].uid)).toBe(ODD); expect(await sel()).toEqual([true, true, true]);
  for (const i of [0, 1]) { const want = [true, true, true]; want[i] = false; await tapOn(`#imp_list input[data-i="${i}"]`); expect(await sel()).toEqual(want); await tapOn(`#imp_list input[data-i="${i}"]`); expect(await sel()).toEqual([true, true, true]); }
  // Filtered, the rows are in other places: a tick still lands on its own event.
  await ph.page.fill('#sheet input[aria-label="Search events"]', "plain two"); await ph.wait(100); await tapOn("#imp_list input"); expect(await sel()).toEqual([true, true, false]);
  await ph.run(() => (document.querySelector("#imp_go") as HTMLElement).click()); await ph.wait(400);
  expect(await ph.run(() => [(window as any).__ran, document.querySelectorAll("img").length, D.gigs.some((g: any) => g.title === "Plain one")])).toEqual([undefined, 0, true]);
});

test("a backup full of odd text: every page draws it as text, and no tap action contains any of it", async () => {
  ph = await Phone.open("iPhone 14");
  const bad = await ph.run((odd: string) => {
    const d = sample(); d.settings.sample = false; d.links = [{ id: "lk1", name: "L", match: "L", d: { pay: 100 }, rules: [{ id: "lr1", name: "Summer", months: [6], set: {} }], tipRules: [], notes: "n" }];
    d.gigs.slice(0, 5).forEach((g: any) => { g.linkId = "lk1"; }); d.gigs[6].needsInfo = true; d.gigs[7].later = "split"; d.settings.tipFloor = 20; d.clients[0].venueIds = [d.venues[0].id]; d.gigs[8].notes = "n"; d.bands[0].rules = [{ id: "br1", top: [{ who: "m_robin", amount: 50 }], rest: "even" }];
    d.gigs[9].pool = "100"; d.gigs[9].poolN = "4"; d.gigs[9].tips = "12"; d.gigs[9].terms = "30"; d.gigs[9].cx = true; d.settings.dismissReasons = ["R"]; d.clients[1].kind = "Bar"; d.clients[1].lead = "Referral"; d.gigs[10].no = "77"; d.settings.leads = ["Fair"]; d.campaigns.push({ id: "k1", name: "N", clientIds: [d.clients[0].id], kind: "quiet", days: 30, month: 0, off: [1], say: "s", at: "2026-01-01" }); d.settings.home = "H"; d.settings.zelle = "Z";
    // Every piece of text gets the odd ending; ids keep pointing at each other. Settings the app does arithmetic on stay numbers.
    const w = (o: any): any => typeof o === "string" ? (["solo", "lead", "me", "even", "all"].includes(o) || o === "" ? o : o + odd) : Array.isArray(o) ? o.map(w) : o && typeof o === "object" ? Object.fromEntries(Object.entries(o).map(([k, v]) => [k, k === "status" ? v : w(v)])) : o;
    const out: string[] = [], W = window as any; D = migrate(JSON.parse(JSON.stringify(w(d))));
    const look = (where: string) => { if (document.querySelector("img[src=x]")) out.push("element: " + where); for (const e of document.querySelectorAll("*")) for (const a of e.attributes) if (/^on/.test(a.name)) { if (/__ran=|onerror=|<img/.test(a.value)) out.push(`${where}: ${a.value.slice(0, 160)}`); else try { new Function(a.value); } catch (x) { out.push(`${where} broken: ${a.value.slice(0, 160)}`); } } };
    const at = (where: string, f: () => void) => { try { f(); look(where); } catch (e) { out.push(`${where} stopped: ${(e as any).stack.slice(0, 300)}`); } try { closeSheet(); } catch {} };
    for (const t of ["home", "gigs", "money", "more", "admin", "flyers", "marketing", "profile", "options", "settings", "coach"]) at(t, () => tab(t));
    for (const p of ["clients", "venues", "musicians", "bands"]) at(p, () => { tab("people"); ui.people = p; render(); });
    const each = (v: string, l: any[]) => l.forEach(x => at(v, () => { nav = { tab: "people", stack: [{ view: v, id: x.id }] } as any; render(); }));
    each("client", D.clients); each("venue", D.venues); each("musician", D.musicians); each("band", D.bands); D.gigs.forEach((g: any) => at("gig", () => { (window as any).eval(`nav={tab:"gigs",stack:[{view:"gig",id:${JSON.stringify(g.id)}}]};render()`); }));
    const g = D.gigs[9].id, g0 = D.gigs[0].id, c = D.clients[0].id, v = D.venues[0].id, b = D.bands[0].id, m = D.musicians[1].id, l = D.links[0].id;
    // The pop-ups too.
    const code = [`gigForm()`, `gigForm("${g}")`, `gigEdit("${g}","pay")`, `gigEdit("${g}","client")`, `gigEdit("${g}","venue")`, `gigEdit("${g}","when")`, `gigEdit("${g}","notes")`, `payForm("${g}")`, `payForm("${g}",0)`, `payoutForm("${g}")`, `tipsForm("${g}")`, `quickInvoice("${g}")`, `quickInvoice("${g0}")`, `linkSheet("${l}")`, `linkPick("${g}")`, `linkRule("${l}","","rule")`, `linkNotes("${l}")`, `clientForm()`, `clientEdit("${c}","name")`, `clientEdit("${c}","notes")`, `clientEdit("${c}","kind")`, `clientEdit("${c}","lead")`, `campForm()`, `campForm("${D.campaigns[0].id}")`, `campDefForm()`, `campPick("${c}")`, `leadSheet()`, `leadSheet(0)`, `leadSheet(null,"c:${c}")`, `pickyHelp()`, `clientVenueAdd("${c}")`, `contactForm("${c}","${D.clients[0].contacts[0].id}")`, `venueEdit("${v}","address")`, `roomForm("${v}")`, `musEdit("${m}","inst")`, `bandEdit("${b}","name")`, `lineupForm("${b}","${D.bands[0].lineups[0].id}")`, `backupForm("${b}",0)`, `ruleForm("${b}","${(D.bands[0].rules[0] || {}).id}")`, `laterSheet()`, `tipVerify()`, `batchFill()`, `filterForm()`, `calJump()`, `searchSheet()`, `needSheet("client")`, `needSheet("venue")`, `seeUnpaid()`, `groupWizard("x")`, `setupOpen(true)`, `wizGo("you")`, `wizGo("bands")`, `wizGo("clients")`, `wizGo("venues")`, `wizGo("end")`, `wizClose()`, `calStart()`, `coachTool("say")`];
    code.forEach(s => at(s.slice(0, 24), () => W.eval(s)));
    at("needs", () => W.eval(`tab("admin");Object.keys(NEEDS).slice(0,12).forEach(k=>{needOpen(k);dismissForm(k,1)})`));
    at("tick gigs", () => W.eval(`tab("gigs");selStart("gigs")`)); at("seeGigs", () => W.eval(`seeGigs("client","${c}","all")`)); at("link list", () => W.eval(`seeGigs("link","${l}","all")`));
    at("toast", () => W.eval(`toast(D.clients[0].name)`));
    return [...new Set(out)];
  }, ODD);
  expect(bad).toEqual([]); await ph.wait(300); expect(await ph.run(() => (window as any).__ran)).toBeUndefined();
});
