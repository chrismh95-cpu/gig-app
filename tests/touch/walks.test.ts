// Picky's walkthroughs (ui/tour.js, ui/walks.js), done with a real finger. Every step of every page: he's in the right place, the line is
// exactly on the thing he's talking about, you can see it, his card isn't on top of it, and doing what he says is what moves it on.
import { afterAll, afterEach, beforeAll, describe, expect, test } from "vitest";
import { Phone, startAll, stopAll } from "./phone";
Phone.picks = null;   // he only talks in the app exactly as it ships: his words are written for those pages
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
  if(p.hidden) return o; if(T.lost) o.bad.push("lost");
  const names=Object.values(TABNAME), plain=[...p.querySelector("p").childNodes].filter(n=>n.nodeType===3||n.nodeName==="B"&&!n.classList.contains("tn")).map(n=>n.nodeName==="B"?" ":n.textContent).join(""), bare=names.filter(n=>new RegExp("(^|[^\\w‹])"+n+"(?!\\w)").test(plain)); if(bare.length) o.bad.push("a tab's name doesn't stand out: "+bare.join(", ")); if(/—/.test(plain)) o.bad.push("a dash in his words");
  const offw=[["invoices",/invoic/i],["expenses",/expens/i],["flyers",/flyer/i],["tiers",/\\btiers?\\b/i],["splits",/\\bsplit/i]].filter(([k,re])=>!rb_on(k)&&re.test(plain)).map(x=>x[0]); if(offw.length) o.bad.push("he talks about something that's switched off: "+offw.join(", "));
  if(!e){o.bad.push("nothing there: "+o.at);return o}
  const r=e.getBoundingClientRect(), g=q&&q.getBoundingClientRect(), pad=e.closest("#tabs")?0:e.matches(".stbar button,.segbar button,.seg button")?2:e.getBoundingClientRect().height<34?7:4; if(n!==1) o.bad.push(n+" lines"); else if(Math.abs(g.left-(r.left-pad))>1.5||Math.abs(g.top-(r.top-pad))>1.5||Math.abs(g.width-r.width-pad*2)>1.5||Math.abs(g.height-r.height-pad*2)>1.5) o.bad.push("line is off by "+[g.left-r.left,g.top-r.top,g.width-r.width,g.height-r.height].map(Math.round));
  // The line never runs through words (a label on a card's top edge is drawn again on top of it: .tr-tag).
  if(g&&!e.closest("#tabs,.selfix")){const w=4,E=[[g.left,g.top,g.right,g.top+w],[g.left,g.bottom-w,g.right,g.bottom],[g.left,g.top,g.left+w,g.bottom],[g.right-w,g.top,g.right,g.bottom]],T=document.createTreeWalker(e.closest(".sheet")||document.querySelector("#app"),NodeFilter.SHOW_TEXT),R=document.createRange(),hits=[];
    while(T.nextNode()){const t=T.currentNode;if(!t.nodeValue.trim()||t.parentElement.closest(".tring,style,script,option"))continue;R.selectNodeContents(t);for(const c of R.getClientRects()){const k=c.height*.24;if(E.some(z=>Math.min(z[2],c.right)-Math.max(z[0],c.left)>2&&Math.min(z[3],c.bottom-k)-Math.max(z[1],c.top+k)>1&&(h=>h&&(h===t.parentElement||t.parentElement.contains(h)))(document.elementFromPoint((Math.min(z[2],c.right)+Math.max(z[0],c.left))/2,(Math.min(z[3],c.bottom)+Math.max(z[1],c.top))/2)))){hits.push(t.nodeValue.trim().slice(0,30));break}}} if(hits.length) o.bad.push("the line runs through: "+hits.slice(0,3).join(" / "));}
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
// Everything that's yours: gigs, people, money, settings. Not what the app keeps for itself (drive times it looked up, when things were last saved).
const MINE = `JSON.stringify(Object.fromEntries(Object.entries(D).filter(([k])=>!["drive","saved"].includes(k))))`;
const past = `D.gigs.find(g=>g.act!=="solo"&&owed(g)>0&&g.date<today()).id`, up = `D.gigs.find(g=>g.act!=="solo"&&g.date>today()&&g.status==="booked").id`, solo = `D.gigs.find(g=>g.status==="paid"&&g.act==="solo").id`, pastG = past.slice(0, -3), upG = up.slice(0, -3);
// Every page he walks through, as the app ships, and the same pages with things switched off in What I track (Drummer Mode, or one switch): he only
// ever points at what's there. Each line runs after a reset to the sample data in Manager Mode.
const PAGES: Record<string, string[]> = {
  one: [`tab("home")`, `rb_preset("simple");rb_tabs();tab("home")`, `rb_put("pay",false);rb_tabs();tab("home")`, `tab("gigs")`, `rb_preset("simple");rb_tabs();tab("gigs")`],
  two: [`openGig(${past})`, `openGig(${up})`, `openGig(${solo})`, `openGig(D.gigs.find(g=>g.status==="inquiry").id)`, `(g=>{g.pool=120;g.poolN=4;openGig(g.id)})(${pastG})`, `(g=>{g.payouts=[];g.splitLock=true;openGig(g.id)})(${upG})`],
  three: [`rb_preset("simple");openGig(${past})`, `rb_preset("simple");openGig(${up})`, `rb_preset("simple");openGig(${solo})`, `rb_put("pay",false);openGig(${past})`],
  four: [`tab("people")`, `tab("people");ui.people="venues";render()`, `tab("people");ui.people="musicians";render()`, `tab("people");ui.people="bands";render()`, `rb_preset("simple");rb_tabs();tab("people")`, `rb_put("invoices",false);tab("people")`, `rb_put("contacts",false);tab("people")`, `rb_put("pay",false);rb_tabs();tab("people")`, `rb_put("splits",false);tab("people");ui.people="bands";render()`, `rb_put("venues",false);rb_put("bands",false);rb_tabs();tab("people")`, `rb_put("clients",false);rb_tabs();tab("people")`, `D.clients=D.clients.slice(0,3);D.gigs=D.gigs.filter(g=>!g.clientId||client(g.clientId));D.links=[];tab("people")`],
  five: [`openPeople("client",D.clients[0].id)`, `openPeople("client",D.clients.at(-1).id)`, `rb_preset("simple");rb_tabs();openPeople("client",D.clients[0].id)`, `rb_preset("simple");rb_tabs();openPeople("client",D.clients.at(-1).id)`, `rb_put("invoices",false);openPeople("client",D.clients[0].id)`, `rb_put("contacts",false);openPeople("client",D.clients[0].id)`, `rb_put("pay",false);rb_tabs();openPeople("client",D.clients[0].id)`, `D.clients[0].contacts.forEach(k=>{k.phone="";k.phones=[]});openPeople("client",D.clients[0].id)`, `D.clients.push({id:"c_new",name:"Blue Heron",contacts:[]});openPeople("client","c_new")`],
  six: [`openPeople("venue",D.venues[0].id)`, `openPeople("musician",D.musicians[1].id)`, `openPeople("band",D.bands[0].id)`, `openPeople("musician",D.musicians.find(m=>m.me).id)`, `rb_put("contacts",false);rb_put("expenses",false);openPeople("venue",D.venues[0].id)`, `rb_put("clients",false);openPeople("venue",D.venues[0].id)`, `D.venues.push(newVenue({name:"Side Room"}));openPeople("venue",D.venues.at(-1).id)`, `rb_put("splits",false);rb_put("invoices",false);openPeople("band",D.bands[0].id)`, `rb_preset("simple");rb_put("venues",true);openPeople("venue",D.venues[0].id)`, `rb_preset("simple");rb_put("bands",true);openPeople("band",D.bands[0].id)`, `rb_preset("simple");rb_put("bands",true);openPeople("musician",D.musicians[1].id)`, `rb_preset("simple");openPeople("venue",D.venues[0].id)`, `rb_preset("simple");openPeople("band",D.bands[0].id)`, `rb_preset("simple");openPeople("musician",D.musicians[1].id)`],
  seven: [`tab("money")`, `rb_preset("simple");rb_tabs();tab("money")`, `tab("money");ui.moneySide="exp";render()`, `openMoney("month",today().slice(0,7))`, `rb_put("expenses",false);openMoney("month",today().slice(0,7))`, `rb_put("pay",false);rb_tabs();tab("money")`, `rb_put("invoices",false);tab("money")`, `D.settings.travel="drive";openMoney("gigexp",${past})`, `openMoney("expcat","mkt")`, `openMoney("expcat","other")`, `openMoney("gear","")`, `D.gear=[{id:"k1",name:"Mic",price:100,kind:"sound",bag:"Bucket",date:"",note:""}];openMoney("gear","")`, `openMoney("car","")`, `openMoney("invoices","")`, `openMoney("invset","")`, `rb_preset("simple");rb_put("expenses",true);rb_tabs();tab("money");ui.moneySide="exp";render()`],
  eight: [`tab("flyers")`, `tab("marketing")`, `tab("coach")`, `tab("coach");go("coachstep",CSTEPS[0].id)`, `tab("coach");go("coachtopic",CTOPICS[0].id)`, `tab("coach");go("coachmod",CMODS[0].id)`, `tab("flyers");flyNew("dates")`, `rb_preset("simple");rb_put("coach",true);rb_tabs();tab("coach")`, `rb_preset("simple");rb_put("flyers",true);rb_tabs();tab("flyers")`, `rb_preset("simple");rb_put("marketing",true);rb_tabs();tab("marketing")`],
  nine: [`tab("admin")`, `tab("more")`, `tab("profile")`, `tab("settings")`, `tab("options")`, `tab("track")`, `rb_preset("simple");rb_tabs();tab("admin")`, `rb_preset("simple");rb_tabs();tab("more")`, `rb_preset("simple");rb_tabs();tab("profile")`, `rb_preset("simple");rb_tabs();tab("options")`, `rb_preset("simple");rb_tabs();tab("track")`, `rb_preset("simple");rb_tabs();tab("settings")`, `D.gigs.filter(g=>g.date<today()&&g.status!=="cancelled").slice(0,3).forEach(g=>{g.needsInfo=true});tab("admin")`, `rb_put("flyers",false);tab("more")`, `rb_put("flyers",false);tab("track")`, `rb_put("coach",false);tab("more")`, `rb_put("invoices",false);tab("profile")`, `rb_put("pay",false);rb_tabs();tab("profile")`, `rb_put("pay",false);rb_tabs();tab("options")`, `D.settings.notNow={"home:up":addD(today(),7)};tab("track")`, `D.dismissed["lock:x:2027-01-01"]={at:today(),reason:""};tab("track")`],
};
// TRY='["tab(\"home\")"]' on the command line: just those pages, as a group of their own (for working on one walkthrough).
if (process.env.TRY) { for (const k of Object.keys(PAGES)) delete PAGES[k]; PAGES.try = JSON.parse(process.env.TRY); }
describe.each(Object.keys(PAGES))("pages, group %s", g => {
  test.each(["iPhone 14", "iPhone SE"])("every step points at the right thing, and doing it moves on (%s)", async dev => {
    ph = await Phone.open(dev as any); const bad: string[] = [], all: string[] = [], keep = await js(`JSON.stringify(D)`);
    for (const open of PAGES[g]) {
      await js(`tourEnd(1);closeSheet();D=JSON.parse(${JSON.stringify(keep)});ui.people="clients";rb_tabs();${open};rb_tabs();render()`); await ph.wait(200); await js(`scrollTo(0,0)`); const was = await at(), data = await js(MINE);   // the Gigs list can open on the gig you were just on: the pick is at the top
      await tapOn(".pkbtn"); await ph.wait(150); if (!(await js(`!!document.querySelector("#pk_page")`))) { bad.push(open + ": nothing to show" + await js(`(()=>{const b=document.querySelector(".pkbtn");if(!b)return " (no pick on the page)";const r=b.getBoundingClientRect(),e=document.elementFromPoint(r.left+r.width/2,r.top+r.height/2);return " (pick at "+Math.round(r.left)+","+Math.round(r.top)+", under the finger: "+(e?e.tagName+"."+e.className+"#"+e.id:"nothing")+", pop-ups "+layers().length+", tour "+!!TOUR+", scrollY "+scrollY+")"})()`)); continue; }
      await tapOn("#pk_page"); const r = await run(open); bad.push(...r.bad); all.push(open, ...r.said);
      if (await at() !== was) bad.push(`${open}: ended on ${await at()}`); if (await sheets()) bad.push(open + ": left a pop-up open"); if (await js(MINE) !== data) { const nu = await js(MINE); let i = 0; while (nu[i] === data[i]) i++; bad.push(`${open}: changed your data: ${data.slice(i - 60, i + 80)} → ${nu.slice(i - 20, i + 80)}`); }
      const sw = await ph.sideways(); if (sw.wider || sw.canPan) bad.push(open + ": page can move sideways");
    }
    if (process.env.SAID) (await import("node:fs")).writeFileSync(`${process.env.SAID}/${g}-${dev.replace(/ /g, "")}.txt`, all.join("\n")); expect(bad).toEqual([]);
  }, 240000);
});
test("every tab and page in the app has a walkthrough, and tab names always stand out", async () => {
  ph = await Phone.open(); expect(await js(`Object.keys(VIEWS).filter(v=>!WALKS[v]&&!["people","money","templates"].includes(v))`)).toEqual([]); expect(await js(`!!WALKS.track&&MORETABS.includes("track")`)).toBe(true);
  const src = (await import("node:fs")).readFileSync("src/ui/walks.js", "utf8"), said = [...src.matchAll(/(?:say|then|card): (?:\(\) => )?(["`])((?:(?!\1)[^\\]|\\.)*)\1/g)].map(m => m[2]); expect(said.length).toBeGreaterThan(150);
  const names = await js(`Object.values(TABNAME)`); expect(said.filter(t => names.some((n: string) => new RegExp(`(^|[^{\\w‹ ]|[^‹] )${n}(?![}\\w])`).test(t.replace(/<b>[^<]*<\/b>/g, "").replace(/\{[^}]*\}/g, ""))))).toEqual([]);
  expect(said.filter(t => /—/.test(t))).toEqual([]);
});

const T = { said: [] as string[] };
describe("the whole-app tour", () => {
  // The tour only goes where this phone's app goes: the tabs on its taskbar, the lists it keeps, the money it tracks.
  const WORLDS: [string, string, string, RegExp[], RegExp][] = [
    ["iPhone 14", "Manager Mode", "", [/Look at the taskbar: People is lit/, /Got paid/, /You're on Income. Tap Expenses/, /Every client has a page of their own/], /look down|down there/i],
    ["iPhone SE", "Manager Mode", "", [/Look at the taskbar: People is lit/, /You're on Income. Tap Expenses/], /look down|down there/i],
    ["iPhone SE", "Drummer Mode", `rb_preset("simple")`, [/Whoever booked you has a page of their own/, /Got paid/], /Expenses|invoic|Every client has/i],
    ["iPhone 14", "no money at all", `rb_put("pay",false);rb_put("expenses",false)`, [/Look at the taskbar: People is lit/], /Money|Got paid|Tap Pay/],
    ["iPhone SE", "nothing coming up", `D.gigs=D.gigs.filter(g=>g.date<today())`, [/Nothing's coming up yet/, /This bar switches between them/], /Tap Pay|Every client has/],
    ["iPhone 14", "only what gigs cost, one list in People, no clients", `rb_put("pay",false);rb_put("clients",false);rb_put("bands",false)`, [/what gigging costs you/, /You keep one list here: Venues/], /Got paid|Tap Pay|Income/],
  ];
  test.each(WORLDS)("tour the whole app on an %s, by hand, every step (%s)", async (dev, name, set, yes, no) => {
    ph = await Phone.open(dev as any); await js(`${set};rb_tabs();tab("home")`); const was = await js(MINE); await js(`tourStart("full")`); const r = await run("tour"); expect(r.bad).toEqual([]); expect(await at()).toBe("home"); expect(await js(MINE)).toBe(was);
    const all = r.said.join("\n"); if (process.env.SAID) (await import("node:fs")).writeFileSync(`${process.env.SAID}/tour-${name.replace(/\W+/g, "-")}-${dev.replace(/ /g, "")}.txt`, all);
    for (const w of [/Tap Gigs on the taskbar/, /More stays lit on the taskbar/, /on (every|any) page/, /Show me around this page/, /What I track/, ...yes]) expect(all).toMatch(w); expect(all).not.toMatch(no);
  }, 120000);
  test.each(WORLDS.slice(1))("the quick look on an %s: he does the tapping, and only goes where this phone goes (%s)", async (dev, name, set) => {
    ph = await Phone.open(dev as any); await js(`${set};rb_tabs();tab("home")`); const was = await js(MINE), tabs = await js(`TABS.map(t=>t[0])`); await js(`tourStart("quick")`); const r = await run("quick"); expect(r.bad).toEqual([]); expect(await js(MINE)).toBe(was);
    expect(r.said.length).toBe(tabs.length + 1); if (process.env.SAID) (await import("node:fs")).writeFileSync(`${process.env.SAID}/quick-${name.replace(/\W+/g, "-")}-${dev.replace(/ /g, "")}.txt`, r.said.join("\n"));
  }, 60000);
  test("the + and the magnifying glass, in either order: Next stays gray until you've tried both", async () => {
    ph = await Phone.open(); for (const [a, b, re] of [[".plus.alt", ".plus.big", /Great job. Now try adding/], [".plus.big", ".plus.alt", /Great. Now try the magnifying/]] as any) {
      await js(`tab("home");tourStart("full");tourTo(TOUR.steps.length-2)`); await ph.wait(300); expect((await look()).off).toBe(true); await tapOn(`[data-guide] ${a}`); expect(await sheets()).toBe(1); expect(await say()).toBe(""); await js(`closeSheet()`); await ph.wait(200); expect(await say()).toMatch(re);
      const o = await look(); expect([o.off, o.at]).toEqual([true, `[data-guide] ${b}`]); await tapOn(`[data-guide] ${b}`); await js(`closeSheet()`); await ph.wait(200); expect(await say()).toMatch(/That's both/); expect((await look()).off).toBe(false); await js(`tourEnd(1)`);
    }
  });
});
describe("how he behaves", () => {
  test("a pop-up is never asked to scroll past its own ends, and what's already in view stays put", async () => {
    for (const dev of ["iPhone 14", "iPhone SE"]) {
      ph = await Phone.open(dev as any); await js(`window.__far=[];(()=>{const was=Element.prototype.scrollBy;Element.prototype.scrollBy=function(o){const w=this.scrollTop+o.top;if(w<-1||w>this.scrollHeight-this.clientHeight+1)__far.push([TOUR&&TOUR.i,this.scrollTop,o.top]);return was.apply(this,arguments)};const wb=window.scrollBy;window.scrollBy=function(o){const w=scrollY+(o&&o.top||0),m=document.scrollingElement.scrollHeight-innerHeight;if(o&&(w<-1||w>m+1))__far.push([TOUR&&TOUR.i,scrollY,o.top]);return wb.apply(window,arguments)}})()`);
      await js(`window.__top=[];setInterval(()=>{const o=topLayer();if(TOUR&&o)__top.push([TOUR.i,o.querySelector(".sheet").scrollTop])},30);tab("gigs");tourStart("page")`); await ph.wait(300); const top: any[] = []; const r = await run("gigs", async o => { if (/cj-h|f_when/.test(o.at)) { // it may glide back up from the step before; it never pulls further down, and ends at the top
        top.push(await js(`(l=>l.reduce((a,x,i)=>a+(i&&x[1]>l[i-1][1]?x[1]-l[i-1][1]:0),0)+topLayer().querySelector(".sheet").scrollTop)(__top.filter(x=>x[0]===TOUR.i))`)); } });
      expect(r.bad).toEqual([]); expect(top).toEqual([0, 0]); expect(await js(`__far`)).toEqual([]); if (dev === "iPhone 14") await ph.close();
    }
  }, 120000);
  test("the line never crosses out a label: it goes behind the words on a card's top edge", async () => {
    ph = await Phone.open(); await js(`tab("gigs");tourStart("page","g-open")`); await ph.wait(400);
    expect(await js(`(()=>{const e=tourEl(tstep()),t=document.querySelector(".tring .tr-tag"),c=getComputedStyle(e,"::before"),b=e.getBoundingClientRect(),r=t.getBoundingClientRect();return [t.textContent===e.dataset.call,Math.abs(r.top-b.top-parseFloat(c.top))<1.5,Math.abs(r.left-b.left-parseFloat(c.left))<1.5,getComputedStyle(t).backgroundColor===c.backgroundColor]})()`)).toEqual([true, true, true, true]);
  });
  test("the pick, tapped during the tour: the step's done, and he never loses your place", async () => {
    ph = await Phone.open(); await js(`tab("home");tourStart("full");tourTo(TOUR.steps.findIndex((s,i)=>i>1&&s.at===".pkbtn"))`); await ph.wait(400); const i = await js(`TOUR.i`); await tapOn(".pkbtn"); expect([await js(`!!TOUR&&TOUR.i`), await sheets()]).toEqual([i + 1, 0]);
    await ph.wait(300); await tapOn(".pkbtn"); expect([await js(`!!TOUR&&TOUR.i`), await sheets()]).toEqual([i + 1, 0]);   // not what he's on about: he just wiggles
  });
  test("a tap on the very thing he's talking about is never a wrong turn: he says so, and Next goes on", async () => {
    ph = await Phone.open(); await js(`tab("more");tourStart("page","mo-you")`); await ph.wait(400); await tapOn(".mt-profile"); await ph.wait(200); expect(await at()).toBe("profile"); expect(await say()).toMatch(/that's the one: Profile/); await next(); await ph.wait(300); expect([await at(), await js(`TOUR.i`)]).toEqual(["more", 1]);
  });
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
  ph = await Phone.open("iPhone 14", true); await js(`wizClose();D.setup.done=1;tab("home");tourStart("full")`); await ph.wait(300); expect((await run("empty tour")).bad).toEqual([]); expect(await at()).toBe("gigs"); expect(await js(`!!document.querySelector("#app .rb-first1")`)).toBe(true);
  const bad: string[] = []; for (const t of ["home", "gigs", "people", "money", "more", "admin", "flyers", "marketing", "coach", "profile", "settings", "options", "track"]) { await js(`tourEnd(1);closeSheet();tab("${t}");tourStart("page")`); await ph.wait(200); const r = await run("empty " + t); bad.push(...r.bad); if (!r.said.length) bad.push(t + ": nothing"); } expect(bad).toEqual([]);
}, 120000);
test("a tap while he's still moving the page never lands on something else", async () => {
  ph = await Phone.open("iPhone SE"); await js(`openPeople("client",D.clients[0].id)`); const was = await js(`JSON.stringify(D.clients)+nav.stack.length`);
  for (const k of ["k-camp", "k-gigs", "k-sent"]) { await js(`scrollTo(0,0);tourStart("page","${k}")`); for (let i = 0; i < 7; i++) { await ph.down([160, 90 + i * 25]); await ph.wait(12); await ph.up(); await ph.wait(12); } await ph.wait(500); await js(`closeSheet()`); expect([k, await js(`JSON.stringify(D.clients)+nav.stack.length`) === was]).toEqual([k, true]); await js(`tourEnd(1)`); }
});
