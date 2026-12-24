// Picky's walkthroughs (ui/tour.js, ui/walks.js), done with a real finger. Every step of every page: he's in the right place, the line is
// exactly on the thing he's talking about, you can see it, his card isn't on top of it, and doing what he says is what moves it on.
import { afterAll, afterEach, beforeAll, describe, expect, test } from "vitest";
import { Phone, startAll, stopAll } from "./phone";
let ph: Phone;
beforeAll(startAll); afterAll(stopAll);
afterEach(async () => { expect(ph.errors).toEqual([]); await ph.close(); });
const js = (s: string) => ph.page.evaluate(s) as Promise<any>;
const tapAt = async (x: number, y: number, ms = 260) => { await ph.down([x, y]); await ph.wait(25); await ph.up(); await ph.wait(ms); };
const tapOn = async (sel: string, ms?: number) => { const b = await ph.box(sel); await tapAt(b.cx, b.cy, ms); };
const say = () => js(`(()=>{const p=document.querySelector("#tour");return p&&!p.hidden?p.querySelector("p").textContent:""})()`), next = () => tapOn("#tour .tour-b .btn");
const at = () => js(`[nav.tab,(nav.stack.at(-1)||{}).view||""].join(" ").trim()`), sheets = () => js(`layers().length`);
// Everything about the step he's on, as you'd see it.
const look = () => js(`(()=>{const T=TOUR; if(!T) return null; const s=T.steps[T.i], e=tourEl(s), p=document.querySelector("#tour"), pr=p.getBoundingClientRect(), q=document.querySelector(".tring"), n=document.querySelectorAll(".tring").length;
  const o={i:T.i,n:T.steps.length,ok:!!s.ok,lost:T.lost,task:!!(s.done||s.tap),swipe:!!s.swipe,hidden:p.hidden,at:String(tval(s.at)),say:p.innerText,rings:n,off:!!document.querySelector("#tour .btn.off"),bad:[]};
  if(p.hidden) return o; if(T.lost) o.bad.push("lost"); if(!e){o.bad.push("nothing there: "+o.at);return o}
  const r=(b=>e.dataset.call?new DOMRect(b.x,b.y-10,b.width,b.height+10):b)(e.getBoundingClientRect()), g=q&&q.getBoundingClientRect(), pad=e.closest("#tabs")?0:e.getBoundingClientRect().height<34?7:4; if(n!==1) o.bad.push(n+" lines"); else if(Math.abs(g.left-(r.left-pad))>1.5||Math.abs(g.top-(r.top-pad))>1.5||Math.abs(g.width-r.width-pad*2)>1.5||Math.abs(g.height-r.height-pad*2)>1.5) o.bad.push("line is off by "+[g.left-r.left,g.top-r.top,g.width-r.width,g.height-r.height].map(Math.round));
  const vis=Math.min(r.height,56), top=Math.max(r.top,0); if(r.top<-1||top+vis>innerHeight+1) o.bad.push("off the screen at "+Math.round(r.top));
  if(!(r.top+vis<=pr.top+1||r.top>=pr.bottom-1)) o.bad.push("under his card: "+[r.top,r.bottom,pr.top,pr.bottom].map(Math.round)); if(pr.top<0||pr.bottom>innerHeight||pr.left<0||pr.right>innerWidth) o.bad.push("his card is off the screen");
  const x=r.left+r.width/2, y=Math.min(r.top+r.height/2,r.top+160,pr.top>r.top?pr.top-8:1e9), hit=document.elementFromPoint(x,y); o.x=x;o.y=y; if(o.task&&!(hit&&(e.contains(hit)||hit.contains(e)&&hit.closest("label,button")))) o.bad.push("something else is on top: "+(hit&&hit.outerHTML.slice(0,80)));
  return o})()`);
// Runs what's open to its end with a finger. Returns what was wrong, and each thing he said.
async function run(name: string, onStep?: (o: any) => Promise<void>) {
  const bad: string[] = [], said: string[] = []; let last = "", stuck = 0;
  for (let k = 0; k < 160; k++) {
    let o = await look(); if (!o) return { bad, said };
    for (let w = 0; w < 12 && (o.bad.length || o.hidden); w++) { await ph.wait(80); o = await look(); if (!o) return { bad, said }; }   // still scrolling or sliding in
    const key = o.i + "|" + o.ok; if (key === last) { if (++stuck > 7) { bad.push(`${name} ${o.i + 1}/${o.n} stuck: ${o.say.slice(0, 90)} ${await js(`JSON.stringify([ui.help,scrollY,TOUR.fix,(document.elementFromPoint(${o.x},${o.y})||{}).className])`)}`); return { bad, said }; } } else stuck = 0; last = key;
    if (o.hidden) { await js(`closeSheet()`); await ph.wait(150); continue; }                       // "have a look" at a pop-up of your own, then close it
    if (o.bad.length) bad.push(`${name} ${o.i + 1}/${o.n} [${o.at}] ${o.bad.join("; ")}`); said.push(`${o.i + 1}. [${o.at}] ${o.say.split("\n").filter((x: string) => x && x !== "✕")[0]}`);
    if (o.task && !o.ok && !o.off) bad.push(`${name} ${o.i + 1}: Next isn't gray`); if ((!o.task || o.ok) && o.off) bad.push(`${name} ${o.i + 1}: Next is gray`);
    if (onStep) await onStep(o);
    if (o.x == null) { bad.push(`${name} ${o.i + 1} [${o.at}] nowhere to tap`); return { bad, said }; }
    if (o.task && !o.ok) { if (o.swipe) { await ph.swipe(o.x + 110, o.y, o.x - 120, o.y, 6, 8); await ph.wait(500); } else if (/data-guide/.test(o.at)) { await js(`document.querySelector("#app "+(/plus/.test(${JSON.stringify(o.at)})?${JSON.stringify(o.at)}:"[data-guide] .plus.alt")).click()`); await ph.wait(400); } else await tapAt(o.x, o.y); }
    else await next();
  }
  bad.push(name + " never ends"); return { bad, said };
}
const past = `D.gigs.find(g=>g.act!=="solo"&&owed(g)>0&&g.date<today()).id`, up = `D.gigs.find(g=>g.act!=="solo"&&g.date>today()&&g.status==="booked").id`;
const PAGES: Record<string, string[]> = {
  one: [`tab("home")`, `tab("gigs")`, `openGig(${past})`, `openGig(${up})`, `openGig(D.gigs.find(g=>g.status==="paid"&&g.act==="solo").id)`],
  two: [`tab("people")`, ...["venues", "musicians", "bands"].map(s => `tab("people");ui.people="${s}";render()`), `openPeople("client",D.clients[0].id)`, `openPeople("client",D.clients.at(-1).id)`, `openPeople("venue",D.venues[0].id)`, `openPeople("musician",D.musicians[1].id)`, `openPeople("band",D.bands[0].id)`],
  three: [`tab("money")`, `tab("money");ui.moneySide="exp";render()`, `openMoney("month",today().slice(0,7))`, `D.settings.travel="drive";openMoney("gigexp",${past})`, `openMoney("expcat","mkt")`, `openMoney("expcat","other")`, `openMoney("gear","")`, `D.gear=[{id:"k1",name:"Mic",price:100,kind:"sound",bag:"Bucket",date:"",note:""}];openMoney("gear","")`, `openMoney("car","")`, `openMoney("invoices","")`, `openMoney("invset","")`],
  four: [...["admin", "more", "flyers", "marketing", "coach", "profile", "settings", "options"].map(t => `tab("${t}")`), `tab("coach");go("coachstep",CSTEPS[0].id)`, `tab("coach");go("coachtopic",CTOPICS[0].id)`, `tab("coach");go("coachmod",CMODS[0].id)`, `tab("flyers");flyNew("dates")`],
};
describe.each(Object.keys(PAGES))("pages, group %s", g => {
  test.each(["iPhone 14", "iPhone SE"])("every step points at the right thing, and doing it moves on (%s)", async dev => {
    ph = await Phone.open(dev as any); const bad: string[] = [], all: string[] = [], keep = await js(`JSON.stringify(D)`);
    for (const open of PAGES[g]) {
      await js(`tourEnd(1);closeSheet();D=JSON.parse(${JSON.stringify(keep)});${open}`); await ph.wait(200); const was = await at(), data = await js(`JSON.stringify(D.gigs)+JSON.stringify(D.clients)`);
      await tapOn(".pkbtn"); await ph.wait(150); if (!(await js(`!!document.querySelector("#pk_page")`))) { bad.push(open + ": nothing to show"); continue; }
      await tapOn("#pk_page"); const r = await run(open); bad.push(...r.bad); all.push(open, ...r.said);
      if (await at() !== was) bad.push(`${open}: ended on ${await at()}`); if (await sheets()) bad.push(open + ": left a pop-up open"); if (await js(`JSON.stringify(D.gigs)+JSON.stringify(D.clients)`) !== data) { const nu = await js(`JSON.stringify(D.gigs)+JSON.stringify(D.clients)`); let i = 0; while (nu[i] === data[i]) i++; bad.push(`${open}: changed your data: ${data.slice(i - 60, i + 80)} → ${nu.slice(i - 20, i + 80)}`); }
      const sw = await ph.sideways(); if (sw.wider || sw.canPan) bad.push(open + ": page can move sideways");
    }
    if (process.env.SAID) (await import("node:fs")).writeFileSync(`${process.env.SAID}/${g}-${dev.replace(/ /g, "")}.txt`, all.join("\n")); expect(bad).toEqual([]);
  }, 240000);
});
test("every tab and page in the app has a walkthrough, and tab names always stand out", async () => {
  ph = await Phone.open(); expect(await js(`Object.keys(VIEWS).filter(v=>!WALKS[v]&&!["people","money","templates"].includes(v))`)).toEqual([]);
  const src = (await import("node:fs")).readFileSync("src/ui/walks.js", "utf8"), said = [...src.matchAll(/(?:say|then|card): (?:\(\) => )?"((?:[^"\\]|\\.)*)"/g)].map(m => m[1]); expect(said.length).toBeGreaterThan(80);
  const names = await js(`Object.values(TABNAME)`); expect(said.filter(t => names.some((n: string) => new RegExp(`(^|[^{\\w‹ ]|[^‹] )${n}(?![}\\w])`).test(t.replace(/<b>[^<]*<\/b>/g, "").replace(/\{[^}]*\}/g, ""))))).toEqual([]);
  expect(said.filter(t => /—/.test(t))).toEqual([]);
});

const T = { said: [] as string[] };
describe("the whole-app tour", () => {
  test.each(["iPhone 14", "iPhone SE"])("tour the whole app on an %s, by hand, every step", async dev => {
    ph = await Phone.open(dev as any); const was = await js(`JSON.stringify(D.gigs)`); await js(`tourStart("full")`); const r = await run("tour"); expect(r.bad).toEqual([]); T.said = r.said; expect(await at()).toBe("home"); expect(await js(`JSON.stringify(D.gigs)`)).toBe(was);
    const all = r.said.join("\n"); for (const w of [/Tap Gigs on the taskbar/, /Look at the taskbar: People is lit/, /More stays lit on the taskbar/, /every page/, /Show me around this page/, /Now tap back|back button/]) expect(all).toMatch(w); expect(all).not.toMatch(/look down|down there/i);
  });
  test("the + and the magnifying glass, in either order: Next stays gray until you've tried both", async () => {
    ph = await Phone.open(); for (const [a, b, re] of [[".plus.alt", ".plus.big", /Great job. Now try adding/], [".plus.big", ".plus.alt", /Great. Now try the magnifying/]] as any) {
      await js(`tourStart("full");tourTo(TOUR.steps.length-2)`); await ph.wait(300); expect((await look()).off).toBe(true); await tapOn(`[data-guide] ${a}`); expect(await sheets()).toBe(1); expect(await say()).toBe(""); await js(`closeSheet()`); await ph.wait(200); expect(await say()).toMatch(re);
      const o = await look(); expect([o.off, o.at]).toEqual([true, `[data-guide] ${b}`]); await tapOn(`[data-guide] ${b}`); await js(`closeSheet()`); await ph.wait(200); expect(await say()).toMatch(/That's both/); expect((await look()).off).toBe(false); await js(`tourEnd(1)`);
    }
  });
});
describe("how he behaves", () => {
  const ring = () => js(`(()=>{const o=document.querySelector(".tring");return o&&[o.className,Math.round(+getComputedStyle(o.querySelector(".tr-l")).strokeDashoffset.replace("px","")),o.dataset.t]})()`);
  test("the line goes round once and stays; scrolling, a resize or a redraw never starts it over, and it stays on the thing", async () => {
    ph = await Phone.open(); await js(`tab("home");tourStart("page")`); await ph.wait(700); await js(`document.querySelector(".tring").dataset.t="first"`); const mid = (await ring())[1]; expect(mid).toBeGreaterThan(0); expect(mid).toBeLessThan(100);
    await ph.down([200, 300]); for (let i = 1; i < 14; i++) { await ph.move([200, 300 - i * 9]); await ph.wait(30); if (i % 4 === 0) await js(`dispatchEvent(new Event("resize"))`); }   // finger held down and scrolling, the browser's bar sliding away
    const o = await look(); expect(o.bad.filter((x: string) => /line/.test(x))).toEqual([]); expect((await ring())[2]).toBe("first"); expect((await ring())[1]).toBeLessThan(mid); await ph.up(); await ph.wait(1300); expect(await ring()).toEqual(["tring", 0, "first"]);
    await js(`render()`); await ph.wait(200); expect((await ring()).slice(1)).toEqual([0, "first"]); await ph.wait(500); expect(await ring()).toEqual(["tring", 0, "first"]);   // drawn once, then it just sits there
  });
  test("tapping Next too early: he says where to tap, the snake gets going, and he can do it for you", async () => {
    ph = await Phone.open(); await js(`tab("gigs");tourStart("page","g-open")`); await ph.wait(500); await next(); expect(await js(`TOUR.i`)).toBe(0); expect(await js(`document.querySelector("#tour .tour-n").textContent`)).toMatch(/Not yet. Tap the part with the blue line, up there/); expect((await ring())[0]).toContain("loud"); expect(await at()).toBe("gigs");
    await tapOn("#tour .tour-n .lnk"); expect(await at()).toBe("gigs gig"); expect(await js(`TOUR.i`)).toBe(1); expect((await ring())[0]).not.toContain("loud");
  });
  test("nothing happens for a while: the snake gets going by itself", async () => {
    ph = await Phone.open(); await js(`tab("gigs");tourStart("page","g-open")`); await ph.wait(400); expect((await ring())[0]).not.toContain("loud"); await js(`TOUR.quiet-=20000`); await ph.wait(500); expect((await ring())[0]).toContain("loud");
  });
  test("a wrong turn: he says where you are, Take me back goes back with the snake running; opening the right thing is never wrong", async () => {
    ph = await Phone.open(); await js(`tab("gigs");tourStart("page","g-open")`); await ph.wait(400); await tapOn('#tabs [data-t="money"]'); expect(await say()).toMatch(/Hold on, that's Money on the taskbar/); expect(await js(`document.querySelectorAll(".tring").length`)).toBe(0); await next(); await ph.wait(300); expect(await at()).toBe("gigs"); expect((await ring())[0]).toContain("loud");
    await js(`openGig(D.gigs.find(g=>g.date>today()).id)`); await ph.wait(300); expect(await say()).toMatch(/Everything about the night/); await js(`filterForm()`); await ph.wait(200); expect(await say()).toBe(""); await js(`closeSheet()`); await ph.wait(200); expect(await say()).toMatch(/Everything about the night/);
  });
  test("Back, from every step of the tour and of a page: the step before, in its own place, ready to do again", async () => {
    ph = await Phone.open(); const bad: string[] = []; for (const [open, start] of [[`tab("home")`, `tourStart("full")`], [`openGig(${past})`, `tourStart("page")`], [`openPeople("client",D.clients[0].id)`, `tourStart("page")`], [`tab("money")`, `tourStart("page")`]]) {
      await js(`tourEnd(1);${open};${start}`); await ph.wait(200); const n = await js(`TOUR.steps.length`);
      for (let i = 1; i < n; i++) { await js(`tourTo(${i})`); await ph.wait(90); await js(`tourPrev()`); await ph.wait(330); let o = await look(); for (let w = 0; w < 14 && o.bad.length; w++) { await ph.wait(80); o = await look(); } if (o.i !== i - 1 || o.bad.length || o.task && !o.off) bad.push(`${start} on ${open}, back to ${i}: ${JSON.stringify([o.i, o.at, o.bad, o.off])}`); }
    } expect(bad).toEqual([]);
  }, 180000);
  test("contacts: he opens a client, points at the two tags, you practice on them, and Cancel leaves everything as it was", async () => {
    ph = await Phone.open("iPhone SE"); await js(`tab("people");tourStart("page","c-open")`); await ph.wait(300); const was = await js(`JSON.stringify(D.clients)`), seen: string[] = []; const r = await run("contacts", async o => { seen.push(o.at); }); expect(r.bad).toEqual([]);
    expect(seen.join(" ")).toMatch(/#c_ct\+\.card \.row .*Primary.*Invoicing.*\.shtop \.back/); expect(r.said.join(" ")).toMatch(/invoices go to this person by default/); expect(await js(`JSON.stringify(D.clients)`)).toBe(was);
    await js(`D.clients.forEach(c=>c.contacts=[]);tab("people");tourStart("page","c-open")`); await ph.wait(300); const e = await run("no contacts"); expect(e.bad).toEqual([]); expect(e.said.join(" ")).toMatch(/There's nobody yet, so tap \+ Add/);
  });
  test("a card on the page: basics can't be dismissed, doing it puts it away, others can go; startup ends by saying where he is", async () => {
    ph = await Phone.open(); const card = () => js(`(document.querySelector(".gtip .tip")||{dataset:{}}).dataset.tip||""`); await js(`D.settings.pickyBtn=false;D.settings.plays="leader";tab("gigs")`); expect(await card()).toBe("g-open"); expect(await js(`[...document.querySelectorAll(".gtip button")].map(b=>b.textContent)`)).toEqual(["Show me", "Not now"]);
    await js(`document.querySelector(".gtip .tipgo").click()`); await ph.wait(300); expect((await run("card")).bad).toEqual([]); expect(await card()).toBe("g-cal"); await js(`[...document.querySelectorAll(".gtip button")].at(-1).click()`); expect(await card()).toBe("g-filter");
    await js(`tourStart("bye")`); await ph.wait(300); expect(await say()).toMatch(/top of every page/); expect((await look()).bad).toEqual([]);
  });
});
test("no gigs yet: the tour still works by hand and ends where you add the first one; every tab has something to say", async () => {
  ph = await Phone.open("iPhone 14", true); await js(`wizClose();D.setup.done=1;tab("home");tourStart("full")`); await ph.wait(300); expect((await run("empty tour")).bad).toEqual([]); expect(await at()).toBe("gigs"); expect(await js(`!!document.querySelector(".fgig")`)).toBe(true);
  const bad: string[] = []; for (const t of ["home", "gigs", "people", "money", "more", "admin", "flyers", "marketing", "coach", "profile", "settings", "options"]) { await js(`tourEnd(1);closeSheet();tab("${t}");tourStart("page")`); await ph.wait(200); const r = await run("empty " + t); bad.push(...r.bad); if (!r.said.length) bad.push(t + ": nothing"); } expect(bad).toEqual([]);
}, 120000);
describe("Who owes you", () => {
  const n = () => js(`VG().filter(g=>owed(g)>0).length`), first = () => js(`document.querySelector("#owl .ow").dataset.id`);
  const open = async () => { ph = await Phone.open(); await js(`D.gigs.filter(g=>g.date<today()&&g.status==="paid").slice(0,3).forEach(g=>{g.payments=[];g.status="invoiced";g.invoice={number:1,sentAt:g.date,terms:14}});save();tab("money")`); await js(`document.querySelector("#owes").scrollIntoView({block:"start"});scrollBy(0,-120)`); await ph.wait(200); };
  const row = (id: string) => ph.box(`#owl [data-id="${id}"]`);
  test("Mark paid on the row: it turns green where it is, Undo puts it back, and it's gone after you leave", async () => {
    await open(); const was = await n(), id = await first(), st = await js(`gig("${id}").status`), y = (await row(id)).y; expect(was).toBeGreaterThan(3); await tapOn(`#owl [data-id="${id}"] .ow-b`); expect(await n()).toBe(was - 1); expect(Math.abs((await row(id)).y - y)).toBeLessThan(2); expect(await js(`document.querySelector('#owl [data-id="${id}"]').className`)).toBe("ow paid"); expect(await js(`gig("${id}").status`)).toBe("paid");
    await tapOn(`#owl [data-id="${id}"] .lnk`); expect(await n()).toBe(was); expect(await js(`gig("${id}").status`)).toBe(st); await tapOn(`#owl [data-id="${id}"] .ow-b`); await js(`tab("home");tab("money")`); expect(await js(`!!document.querySelector('#owl [data-id="${id}"]')`)).toBe(false);
  });
  test("swiping rows left, one after another: the button grows with your finger, far enough marks it paid, a short one springs back, and the view never switches", async () => {
    await open(); const was = await n(), ids: string[] = await js(`[...document.querySelectorAll("#owl .ow")].slice(0,3).map(e=>e.dataset.id)`); let b = await row(ids[0]);
    await ph.down([330, b.cy]); for (const x of [320, 300, 280]) { await ph.move([x, b.cy]); await ph.wait(16); } const w = (await ph.box(`#owl [data-id="${ids[0]}"] .ow-b`)).w; expect(Math.round(w)).toBe(134); expect(await js(`document.querySelector('#owl .go .ow-b').textContent.trim()`)).toBe("Mark paid"); await ph.up(); await ph.wait(350); expect(await n()).toBe(was); expect(Math.round((await ph.box(`#owl [data-id="${ids[0]}"] .ow-b`)).w)).toBe(84);
    await ph.down([330, b.cy]); for (const x of [300, 250, 200]) { await ph.move([x, b.cy]); await ph.wait(16); } expect(await js(`document.querySelector('#owl .sure .ow-b').textContent.trim()`)).toBe("Let go: paid"); await ph.cancel(); await ph.wait(300); expect(await n()).toBe(was);
    for (const id of ids) { b = await row(id); await ph.swipe(330, b.cy, 120, b.cy, 6, 6); await ph.wait(60); } await ph.wait(450); expect(await n()).toBe(was - 3); expect(await js(`ui.moneyAct`)).toBe("all"); expect(await at()).toBe("money"); expect(await js(`document.querySelectorAll("#owl .ow.paid").length`)).toBe(3);
    const y0 = await js(`scrollY`); b = await row(ids[0]); await ph.swipe(200, b.cy, 204, b.cy + 120, 6, 10); await ph.wait(300); expect(await js(`scrollY`)).not.toBe(y0); expect(await ph.sideways()).toEqual({ wider: 0, scrolledX: 0, canPan: 0 });
  });
  test("its heading goes to the unpaid gigs, already ticked; the odd note about cash is gone; the late pop-up can mark it paid", async () => {
    await open(); expect(await js(`document.querySelector("#app").textContent`)).not.toMatch(/cash that night|dismiss it/); await tapOn("#owes .seeall"); expect(await at()).toBe("gigs"); expect(await js(`[ui.gf.owed,SEL.for,SEL.ids.size===VG().filter(g=>owed(g)>0).length]`)).toEqual([true, "gigs", true]);
    await js(`tab("money");needOpen(Object.keys(NEEDS).find(k=>k.startsWith("late:")||k.startsWith("inv:")))`); await ph.wait(350); const was = await n(); expect(await js(`document.querySelector("#sheet .btn").textContent`)).toMatch(/^Mark paid/); await tapOn("#sheet .btn"); expect(await n()).toBe(was - 1); expect(await sheets()).toBe(0);
  });
});
test("a tap while he's still moving the page never lands on something else", async () => {
  ph = await Phone.open("iPhone SE"); await js(`openPeople("client",D.clients[0].id)`); const was = await js(`JSON.stringify(D.clients)+nav.stack.length`);
  for (const k of ["k-camp", "k-gigs", "k-sent"]) { await js(`scrollTo(0,0);tourStart("page","${k}")`); for (let i = 0; i < 7; i++) { await ph.down([160, 90 + i * 25]); await ph.wait(12); await ph.up(); await ph.wait(12); } await ph.wait(500); await js(`closeSheet()`); expect([k, await js(`JSON.stringify(D.clients)+nav.stack.length`) === was]).toEqual([k, true]); await js(`tourEnd(1)`); }
});
