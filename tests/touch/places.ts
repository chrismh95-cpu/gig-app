// Every page and pop-up with a text box or a frozen button, and how to open it. Shared by the keyboard tests and the crowding test.
// W = the whole version: "0" (the pages from before v0.58), "a", "b", "c", "f" (the pages that ship).
// "Tonight" and the pages that ship tidy up on one screen first; the old details pop-up is one tap in.
export const pileOf = (W: string) => W === "a" ? "ra_pileOdd(0);" : W === "f" ? "fk_pileOdd(0);" : "";
export const fresh = `D.gigs.filter(g=>g.date<"2026-12-01").slice(0,2).forEach(g=>{g.needsInfo=true;g.title="Same"})`;
export function places(W: string): [string, string][] {
const pile = pileOf(W);
const only = (w: string, l: [string, string][]) => W === w ? l : [];
const G = `D.gigs.find(g=>g.act!=="solo"&&g.date<"2026-12-01").id`, C = `D.clients[0].id`, V = `D.venues[0].id`, M = `D.musicians[0].id`, B = `D.bands[0].id`;
// Today's screens that "One thing at a time" (rival C) replaces with its own question cards: not there to type in.
const NOT_C = /^(Import details|Stop asking|Startup)/;
return ([
  ["Profile", `tab("profile")`], ["Options", `tab("options")`], ["Campaign", `campForm()`], ["Default campaign", `campDefForm()`], ["Lead source", `leadSheet()`], ["Flyer", `tab("flyers");flyNew("dates")`],
  ...only("a", [...["day", "time", "place", "pay", "client", "who"].map(k => ["Say a gig, " + k, `gigForm();ra_addOpen("${k}")`] as [string, string]), ["Say a gig, all the details", `gigForm();ra_addAll()`], ["Nudge", `ra_nudge(${G})`], ["Say hi", `ra_hello(${C})`], ["Tidy up", `${fresh};batchFill()`]]),
  ...only("f", [
    ["Startup name, sideman", 'D.setup={at:"name"};D.settings.plays="hired";setupOpen()'],
    ["Got paid, no pay yet", 'const g=D.gigs.find(g=>g.date<"2026-12-01"&&g.status!=="cancelled");g.status="booked";g.pay=0;g.payments=[];rb_paid(g.id)'],...["day", "time", "place", "pay", "client", "who"].map(k => ["Say a gig, " + k, `gigForm();fk_addOpen("${k}")`] as [string, string]), ["Say a gig, all the details", `gigForm();fk_addAll()`], ["Tidy up", `${fresh};batchFill()`]]),
  ...only("b", [["New gig, the rest", `gigForm();document.querySelector("#sheet details.rb-more").open=true`]]),
  ["Search", `searchSheet()`], ["New gig", `gigForm()`], ["Filter", `tab("gigs");filterForm()`],
  ...["title", "pay", "notes"].map(p => ["Gig " + p, `gigEdit(${G},"${p}")`] as [string, string]),
  ["Tips", `tipsForm(${G})`], ["Payment", `payForm(${G})`], ["Pay split", `payoutForm(${G})`], ["Template", `tplForm()`],
  ["Gigs that need pay", `D.gigs.filter(g=>g.date<"2026-12-01").slice(0,3).forEach(g=>{g.pay=0;g.status="booked";delete g.skip});needSheet("pay")`],
  ["Import details", `${fresh};batchFill();${pile}`], ["Import details, rename", `${fresh};batchFill();${pile}document.querySelector("#b_ren").style.display="flex"`],
  ["Import details, some different and new names", `${fresh};batchFill();${pile}document.querySelectorAll("#b_diff,#b_newc,#b_newv,#b_roomf").forEach(e=>e.style.display="block");document.querySelectorAll("[id^=b_dx_]").forEach(e=>e.style.visibility="visible")`],
  ["Stop asking", `dismissForm(Object.keys(NEEDS).find(k=>!k.startsWith("need:")),true)`],
  ["New client", `clientForm()`], ["Several clients", `quickClients()`], ["Client name", `clientEdit(${C},"name")`], ["Client notes", `clientEdit(${C},"notes")`], ["Contact", `contactForm(${C})`],
  ["New venue", `venueForm()`], ["Venue notes", `venueEdit(${V},"notes")`], ["Room", `roomForm(${V})`],
  ["New musician", `musicianForm()`], ["Musician phone", `musEdit(${M},"phone")`], ["New band", `bandForm()`], ["Band wizard", `groupWizard()`], ["Lineup", `lineupForm(${B})`], ["Split rule", `ruleForm(${B});RF.kind="between";rfKind();rfAdd("oth");rfWho(0,"__name");rfAdd("sp");rfRest($("#rf_seg").children[1])`],
  ["Add an expense", `tab("money");expForm()`], ["Gear", `gearForm();document.querySelector("#gr_nb").style.display="block"`], ["Vehicle", `tab("money");go("car")`], ["Gig expenses", `D.settings.travel="drive";openMoney("gigexp",${G})`],
  ["Invoice settings", `tab("money");go("invset")`],
  ["Sign up", `accountSheet("signup")`], ["Reset", `resetSheet()`], ["Password", `passwordSheet()`],
  ["Ask for a gig", `saySheet()`], ["Songs", `songSheet()`], ["Rate", `rateSheet()`], ["Packing", `packSheet()`],
  ...(W === "0" ? ["you", "bands", "clients"] : W === "a" || W === "f" ? ["name"] : [""]).map(p => ["Startup " + p, p ? `D.setup={at:"${p}"};D.settings.plays="leader";setupOpen()` : `D.setup={};setupOpen()`] as [string, string]),
] as [string, string][]).filter(p => W !== "c" || !NOT_C.test(p[0]));
}
