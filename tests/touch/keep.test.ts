// What you type counts (ui/keep.js): leaving a box, a pop-up or a page any way but Cancel keeps it. Real touch events.
import { readFileSync, readdirSync } from "node:fs";
import { afterAll, afterEach, beforeAll, expect, test } from "vitest";
import { Phone, startAll, stopAll } from "./phone";
declare const D: any, gig: any, nav: any;
let ph: Phone;
beforeAll(startAll); afterAll(stopAll);
afterEach(async () => { expect(ph.errors).toEqual([]); await ph.close(); });
const js = (s: string) => ph.page.evaluate(s) as Promise<any>;
const tapAt = async (x: number, y: number) => { await ph.down([x, y]); await ph.wait(30); await ph.up(); await ph.wait(350); };
const tapOn = async (sel: string) => { await ph.run((s: string) => document.querySelector(s)!.scrollIntoView({ block: "center" }), sel); await ph.wait(60); const b = await ph.box(sel); await tapAt(b.cx, b.cy); };
const type = async (sel: string, v: string) => { await tapOn(sel); await js(`document.querySelector(${JSON.stringify(sel)}).select()`); await ph.page.keyboard.type(v); };
const outside = () => tapAt(195, 12), sheets = () => js(`document.querySelectorAll("#sheet .ov").length`), toast = () => js(`(document.querySelector(".toast")||{}).textContent||""`);
const drag = async () => { const b = await ph.box("#sheet .ov:last-child .shtop"); await ph.swipe(b.cx, b.y + 12, b.cx, b.y + 280, 8, 12); await ph.wait(600); };
const open = async (code: string) => { await js(`void(${code})`); await ph.wait(400); };

test("startup: a bandmate or venue left in the box is added when you tap away, once, and Next counts it too", async () => {
  ph = await Phone.open("iPhone 14", true); await js(`wizGo("bands")`); await ph.wait(300);
  const chips = () => js(`[...document.querySelectorAll("#su_people .chip")].map(e=>e.textContent)`), box = (s: string) => js(`document.querySelector("${s}").value`);
  await type("#su_band", "night owls"); await type("#su_person", "sam"); await tapOn("#su_band"); expect(await chips()).toEqual(["You", "Sam ✕"]); expect(await box("#su_person")).toBe("");
  await type("#su_person", "derek"); await tapOn("#wz_t"); expect(await chips()).toEqual(["You", "Sam ✕", "Derek ✕"]);          // a plain spot on the page
  await type("#su_person", "jo"); await tapOn(".qadd .btn2"); await ph.wait(200); expect(await chips()).toEqual(["You", "Sam ✕", "Derek ✕", "Jo ✕"]);   // the button itself: not twice
  await tapOn("#su_people .chip:last-child"); expect(await chips()).toEqual(["You", "Sam ✕", "Derek ✕"]);
  await type("#su_person", "jo"); await js(`wizNext()`); await ph.wait(300); expect(await js(`D.bands[0].lineups[0].members.length`)).toBe(4);
  await js(`D.clients=[{id:"c1",name:"Agency",contacts:[],notes:""}];wizGo("venues")`); await ph.wait(300); await tapOn("#su_vc .row");
  const vs = () => js(`D.venues.map(v=>v.name)`);
  await type("#su_venue", "corner tap"); await tapOn("#sheet .hint"); expect(await vs()).toEqual(["Corner Tap"]); expect(await box("#su_venue")).toBe("");
  await type("#su_venue", "lakeside inn"); await outside(); expect(await sheets()).toBe(0); expect(await vs()).toEqual(["Corner Tap", "Lakeside Inn"]);
  await tapOn("#su_vc .row"); await type("#su_venue", "harbor"); await drag(); expect(await sheets()).toBe(0); expect(await vs()).toEqual(["Corner Tap", "Lakeside Inn", "Harbor"]);
});
test("packing list and dismiss reasons: leaving adds, a tick isn't lost, Cancel throws it away", async () => {
  ph = await Phone.open(); await open(`packSheet()`); const px = () => js(`D.coach.packX||[]`);
  await type("#pk_new", "Merch Box"); await tapOn("#sheet .ci input"); expect(await px()).toEqual(["Merch Box"]); expect(await js(`Object.keys(D.coach.pack)`)).toEqual(["Instrument"]);
  await type("#pk_new", "Kazoo"); await tapOn("#sheet .shtop .back"); expect(await px()).toEqual(["Merch Box", "Kazoo"]); expect(await sheets()).toBe(0);
  await js(`tab("home")`); const rs = () => js(`D.settings.dismissReasons.length`), n = await rs(), key = `Object.keys(NEEDS).find(k=>!k.startsWith("need:"))`;
  await open(`dismissForm(${key},1)`); await type("#dr_new", "Moved away"); await tapOn("#sheet .shtop .back"); expect(await js(`document.querySelector("#sheet .shtop .back")`)).toBe(null); expect(await rs()).toBe(n);   // Cancel
  await open(`dismissForm(${key},1)`); await type("#dr_new", "Moved away"); await outside(); expect(await rs()).toBe(n + 1);
});
test("a pop-up: outside and drag save, Cancel and an untouched one don't, a missing answer keeps it open", async () => {
  ph = await Phone.open(); await js(`openPeople("client",D.clients[0].id)`); const nm = () => js(`D.clients[0].name`), was = await nm(), edit = `clientEdit(D.clients[0].id,"name")`;
  await open(edit); expect(await js(`document.querySelector("#sheet .shtop .back").textContent`)).toBe("Cancel");
  await type("#c_name", "Wrong"); await tapOn("#sheet .shtop .back"); expect(await sheets()).toBe(0); expect(await nm()).toBe(was);
  await open(edit); await type("#c_name", "blue door"); await outside(); expect(await sheets()).toBe(0); expect(await nm()).toBe("Blue Door"); expect(await toast()).toBe("Saved");
  await open(edit); await type("#c_name", "red door"); await drag(); expect(await sheets()).toBe(0); expect(await nm()).toBe("Red Door");
  const n = await js(`D.gigs.length`); await open(`gigForm()`); await outside(); expect([await sheets(), await js(`D.gigs.length`)]).toEqual([0, n]);
  await open(`gigForm()`); await type("#g_title", "patio night"); await outside(); expect([await sheets(), await js(`D.gigs.length`)]).toEqual([1, n]); expect(await toast()).toMatch(/red ones, or tap Cancel/);
  await drag(); expect(await sheets()).toBe(1); expect(await js(`getComputedStyle(document.querySelector("#sheet .sheet")).transform`)).toMatch(/none|matrix\(1, 0, 0, 1, 0, 0\)/);   // it comes back up
  await js(`document.querySelector("#sheet .shtop .back").click()`); expect([await sheets(), await js(`D.gigs.length`)]).toEqual([0, n]);
});
test("the phone's back swipe on a filled-in pop-up saves it and stays on the page", async () => {
  ph = await Phone.open(); await js(`openPeople("client",D.clients[0].id)`); await open(`clientEdit(D.clients[0].id,"name")`); await type("#c_name", "blue door");
  await js(`history.back()`); await ph.wait(400); expect(await js(`[D.clients[0].name,nav.stack.length,document.querySelectorAll("#sheet .ov").length]`)).toEqual(["Blue Door", 1, 0]);
  await js(`history.back()`); await ph.wait(400); expect(await js(`nav.stack.length`)).toBe(0);
});
test("leaving never sends, deletes, changes a password or other gigs; an invoice keeps a draft; tips verify only what you changed", async () => {
  ph = await Phone.open(); const id = await js(`(D.gigs.find(g=>g.date<today()&&g.status==="booked"&&!(g.invoice||{}).sentAt)||D.gigs.find(g=>g.status==="booked")).id`);
  await js(`window.__s=0;sendInvoice=()=>window.__s++`);
  await open(`quickInvoice("${id}")`); await outside(); expect(await js(`!!(gig("${id}").invoice)`)).toBe(false);
  await open(`quickInvoice("${id}")`); await type("#qi_amt", "432"); await outside(); expect(await js(`[gig("${id}").invoice.items[0].rate,!!gig("${id}").invoice.sentAt,gig("${id}").status,window.__s]`)).toEqual([432, false, "booked", 0]);
  for (const code of ["passwordSheet()", `pushSheet((PROP={from:"${id}",fields:["pay"],ids:[D.gigs[0].id]},propPick()))`]) { await open(code); expect(await js(`[!!document.querySelector("#sheet .sbtn"),!keepBtn(topLayer())]`)).toEqual([true, true]); await js(`closeSheet()`); }
  await js(`D.settings.tipFloor=20;save()`); const est = await js(`VG().filter(g=>g.tips==null&&tipEst(g)>0).length`); expect(est).toBeGreaterThan(1);
  await open(`tipVerify()`); await type(".tv", "55"); await outside(); expect(await sheets()).toBe(0); expect(await js(`VG().filter(g=>g.tips==null&&tipEst(g)>0).length`)).toBe(est - 1);
});
test("the importer asks before it saves a whole set; several clients at once are added, the ones off a photo are asked about", async () => {
  ph = await Phone.open(); await js(`D.gigs.slice(0,3).forEach(g=>{g.needsInfo=true;g.title="Ritz";g.clientId="";g.venueId=""});save()`); const left = () => js(`D.gigs.filter(g=>g.needsInfo).length`);
  await open(`batchFill()`); await type("#b_pay", "250"); await outside(); expect(await js(`!!document.querySelector("#ask")`)).toBe(true); await tapOn("#ask_no"); expect([await sheets(), await left()]).toEqual([0, 3]);
  await open(`batchFill()`); await type("#b_pay", "250"); await outside(); await tapOn("#ask_yes"); expect([await sheets(), await left()]).toEqual([0, 0]);
  const n = await js(`D.clients.length`); await open(`quickClients()`); await type("#qb_0", "maple room, 555 0101"); await outside(); expect([await sheets(), await js(`D.clients.length`)]).toEqual([0, n + 1]);
  await open(`quickClients()`); await js(`QB.found=true`); await type("#qb_0", "birch hall"); await outside(); await tapOn("#ask_no"); expect([await sheets(), await js(`D.clients.length`)]).toEqual([0, n + 1]);
});
test("pages with a Save button keep each box as you leave it, with no redraw, even when a tab opens with the box still active", async () => {
  ph = await Phone.open(); await js(`tab("profile")`); await ph.wait(300); await js(`document.querySelector("#s_email").dataset.mine=1`);
  await type("#s_name", "pat"); await tapOn("#s_phone"); expect(await js(`[D.settings.name,!!document.querySelector("#s_email[data-mine]"),!!document.querySelector("[data-mark=profile] .svd")]`)).toEqual(["Pat", true, true]);
  await type("#s_venmo", "@pat"); await js(`tab("money")`); expect(await js(`[nav.tab,D.settings.venmo]`)).toEqual(["money", "@pat"]);
  expect(await js(`JSON.parse(localStorage.getItem("gig-app-data")).settings.venmo`)).toBe("@pat");
  await js(`openMoney("car")`); await ph.wait(300); await type("#v_make", "toyota"); await tapOn("h1"); expect(await js(`D.settings.car.make`)).toBe("Toyota");
  await js(`openMoney("invset")`); await ph.wait(300); await type("#iv_business", "owl music"); await js(`back()`); await ph.wait(300); expect(await js(`D.settings.inv.business`)).toBe("Owl Music");
  await js(`openMoney("invset")`); await ph.wait(300); await type("#iv_phone", "1"); await tapOn("#iv_same"); expect(await js(`D.settings.inv`)).toBe(undefined);   // "Go back to my profile's" wins over the box you were in
  await js(`tab("options")`); await ph.wait(300); await type("#c_gold", "650"); await tapOn("#c_dg"); expect(await js(`D.settings.cut.gold`)).toBe(650);
});
test("no Add box, Save button or page is left out of the rule", async () => {
  ph = await Phone.open(); const files = ["src/ui", ...readdirSync("src/screens").map(d => "src/screens/" + d)].flatMap(d => readdirSync(d).map(f => d + "/" + f)), src = files.map(f => readFileSync(f, "utf8")).join("\n");
  const adds = [...src.matchAll(/<div class="qadd[^>]*><input [^>]*>/g)].map(m => m[0]); expect(adds.length).toBe(2); adds.forEach(a => expect(a).toContain("data-add="));
  // Every Save pop-up says Cancel on top, or is one of the few that must not be saved by leaving.
  expect((src.match(/data-nokeep id=|data-nokeep onclick/g) || []).length).toBe(4);
  const g = `D.gigs[3].id`, c = `D.clients[0].id`, v = `D.venues[0].id`, b = `D.bands[0].id`, m = `D.musicians[1].id`;
  for (const code of [`gigForm()`, `gigEdit(${g},"pay")`, `gigEdit(${g},"notes")`, `tipsForm(${g})`, `payForm(${g})`, `payoutForm(${g})`, `clientForm()`, `clientEdit(${c},"notes")`, `clientVenueAdd(${c})`, `contactForm(${c})`, `mailSheet(${c})`, `venueForm()`, `venueEdit(${v},"address")`, `roomForm(${v})`, `musicianForm()`, `musEdit(${m},"phone")`, `bandForm()`, `bandEdit(${b},"name")`, `ruleForm(${b})`, `backupForm(${b})`, `expForm()`, `gearForm()`, `campForm()`, `campDefForm()`, `leadSheet()`, `filterForm()`]) {
    await js(`closeSheet()`); await js(`void(${code})`).catch(e => { throw new Error(code + ": " + e.message); });
    expect([code, await js(`document.querySelector("#sheet .ov:last-child .shtop .back").textContent`)]).toEqual([code, "Cancel"]);
    // Opened and left alone: it just closes, and nothing is written.
    const was = await js(`JSON.stringify(D)`); await js(`document.querySelector("#sheet .ov:last-child .sheet").dispatchEvent(new MouseEvent("mousedown",{bubbles:true}));leaveTop()`);
    expect([code, await sheets(), await js(`JSON.stringify(D)`) === was]).toEqual([code, 0, true]);
  }
});
