// What Picky shows you, all written ahead (no AI). The engine is ui/tour.js: read the top of it for what a step can hold.
// WALKS: one per tab or page, a list of parts. A part: { k (saved when done, never rename), t (its name in his pop-up), steps,
//   card? (it also gets a card on the tab: his one line), must? (a basic: the card only goes away by doing it), from? (PLAYS level), under? (where the card sits, if not at the first thing) }.
// "Show me around this page" runs every part. "Tour the whole app" (tourFull) is only the basics: how to get around, and what matters most.
// Rules: a step points at the exact thing his words are about. If there's something to tap, tapping it is the task. Tab names go in {}.
// Upkeep: when a page, a button or a pop-up changes, read its part here in the same commit. tests/touch/walks.test.ts taps through all of it.
const DOES = { searchSheet: "h-find", needsGo: "h-needs", openGig: "g-open", calJump: "g-cal", filterForm: "g-filter", selLink: "g-select", saveContact: "c-open", rb_hi: "c-quiet", rb_flip: "mo-track", rb_prePick: "mo-track", oweSet: "m-owes", rb_paidBy: ["m-owes", "h-just"], seeUnpaid: "m-owes", carSave: "x-car", expSave: "x-add", campSave: "k-camps", leadSave: "k-leads", flyNew: "f-pick", addCal: "s-cal", saveProfile: "p-you" };

// ---- Small builders ----
const outL = () => { const b = topLayer() && topLayer().querySelector(".shtop .back"); return b ? b.textContent.trim() : "Close"; };
// Open a pop-up, look around in it, close it again. is = something only that pop-up has. see = [[at, words, more?]].
function peek(p, at, say, is, open, see = [], out) {
  const pop = { is, open }, q = { ...p, pop };
  return [{ p, at, say, done: () => popIs(pop) }, ...see.map(([a, w, x]) => ({ p: q, at: a, say: w, ...x })),
    { p: q, at: ".shtop .back", say: () => out ? out.replace("CLOSE", `<b>${outL()}</b>`) : `Tap <b>${outL()}</b> to go back. ${outL() === "Cancel" ? "Nothing gets changed." : ""}`, done: () => !popIs(pop) }];
}
// Go to another page, look around, come back.
const hop = (p, at, say, q, see, back, backSay) => [{ p, at, say, done: () => navHere(q) }, ...see.map(([a, w, x]) => ({ p: q, at: a, say: w, ...x })), { p: q, at: back, say: backSay, done: () => navHere(p) }];
const pillBack = "Now tap the [[back button]]. It always knows where you came from.";
const gigAt = id => ({ tab: "gigs", stack: [{ view: "gig", id }] });
const nextGig = () => homeSeq().find(g => g.date >= today()) || null;
// The gig on Home's top card: the next one that's really on (booked, invoiced or paid).
const homeNext = () => { const t = today(), g = D.gigs.filter(g => g.date >= t && ["booked", "invoiced", "paid"].includes(g.status)).sort((a, b) => (a.date + a.start).localeCompare(b.date + b.start))[0]; return g && homeSeq().includes(g) ? g : null; };
// The + and its pop-up: say the gig like you'd text it.
const sayIt = (p, at) => peek(p, at, "The <b>+</b> adds a gig. Tap it.", "#fk_say_note", () => gigForm(), [
  ["#fk_say_note", "Type the gig the way you'd text it to a bandmate: the place, the day, the time. I sort it out as you type."],
  ["#fk_got", "What I caught lands in these. Tap one to fix it, or to add what I missed."],
  [".ra-all", "Rather fill in every box yourself? <b>All the details</b> is the long form."]]);
// Tap Got paid, look at the question, close it: practice, nothing is written down.
function gotPaid(p, at) {
  const how = { is: ".rb-how", open: () => { const e = $("#app " + at), r = e && e.closest("[data-id]"), id = r ? r.dataset.id : e && (e.getAttribute("onclick").match(/'([^']+)'/) || [])[1]; if (id) rb_paid(id); } }, q = { ...p, pop: how };
  return [{ p, at, say: "Got the money? Tap <b>Got paid</b>.", done: () => popIs(how) },
    { p: q, at: ".rb-how", say: "One tap on how they paid and it's written down. If you slip, <b>Undo</b> stays up for a few seconds." },
    { p: q, at: ".shtop .back", say: "That was practice, so tap <b>Close</b>. Nothing gets written down.", done: () => !popIs(how) }];
}
// Where you are now, as a place to come back to.
function pageBase() {
  if (nav.stack.length) return { tab: nav.tab, stack: nav.stack.map(x => ({ ...x })), o: ui.origin };
  return { tab: nav.tab, o: ui.origin, set: nav.tab === "home" ? { homeGig: "" } : nav.tab === "gigs" ? { gigWhen: "up" } : nav.tab === "people" ? { people: ui.people } : nav.tab === "money" ? { moneySide: ui.moneySide, moneyAct: "all" } : {} };
}
function pageWalk(b) { const v = (b.stack || []).at(-1), k = v ? v.view : b.tab === "people" ? "people_" + ui.people : b.tab === "money" ? "money_" + (rb_on("pay") ? ui.moneySide : "exp") : b.tab, w = WALKS[k]; return w ? w(b, v && v.id).filter(l => l && l.steps.length) : []; }

// The big + and the magnifying glass: try one, then he sends you to the other.
function plusAndFind(p) {
  const f = {};
  return { p, enter() { f.add = f.find = false; }, watch() { const o = topLayer(); if (o && o.querySelector("#sq")) f.find = true; if (o && o.querySelector("#g_rep,#fk_say_note") || topIs("gig")) f.add = true; },
    at: () => f.find === f.add ? "[data-guide]" : f.find ? "[data-guide] .plus.big" : "[data-guide] .plus.alt",
    say: () => f.find ? "Great job. Now try adding a new gig with the big <b>+</b>. You don't have to add one for real. If you do, it's easy to delete." : f.add ? "Great. Now try the <b>magnifying glass</b>. Part of a name is enough, and I forgive spelling." : "The big <b>+</b> adds a gig and the <b>magnifying glass</b> finds one. Give either one a try.",
    done: () => f.add && f.find && !layers().length, then: "That's both. You'll use those two more than anything else up here.",
    go() { if (!f.find) searchSheet(); else gigForm(); }, mood: "hi" };
}
// ---- A gig's page (the one that ships: rivals/f/4-gig.js) ----
// The gig that's showing. Its neighbours wait off each side with the same rows in them, so anything on the card is found through this.
const wk_gHero = "#hsw>.fk-hero ";
const wk_gHas = s => !!$("#app " + s);
const wk_gList = (l, w = "and") => { l = l.filter(Boolean); return l.length > 1 ? l.slice(0, -1).join(", ") + " " + w + " " + l.at(-1) : l[0] || ""; };   // "a, b and c"
// The stages on the status row as it's drawn for this person: no Invoiced without invoices, no Paid without pay.
const wk_gStages = () => { const l = [...document.querySelectorAll("#app " + wk_gHero + ".stbar button")].map(e => e.textContent.trim().toLowerCase()).filter(x => x && x !== "cancelled"); return l.length ? l.join(", ") : "inquiry, booked, paid"; };
// The lines that fold shut on a gig's page (fk_fold): "split", "who", "stats". Only how the page looks, nothing is saved.
function wk_gFold(pre, on, id) { const k = pre + ":" + id, e = $(`#app details[data-k="${k}"]`); (ui.fkOpen = ui.fkOpen || {})[k] = on; if (e && e.open !== on) e.open = on; }
const wk_gOpen = pre => { const e = $(`#app details[data-k^="${pre}:"]`); return !!e && e.open; };
const wk_gFoldAt = pre => `details[data-k^="${pre}:"]` + (wk_gOpen(pre) ? "" : ">summary");
// Back on the gig a walk is about, if a tap on Next or a swipe of the card left the page on another one. Never under a pop-up.
function wk_gOn(id) { const t = nav.stack.at(-1); if (!t || t.view !== "gig" || t.id === id || !gig(id) || layers().length) return; t.id = id; ui.focus = id; render(); }
const statusStep = p => ({ p, at: wk_gHero + ".stbar .on", tap: 1, say: () => `This row says where the gig is at: ${wk_gStages()}. The one that's filled in is where it is now. Tap that one. It won't change anything.`, then: () => "When it moves along, tap the next one." + (rb_on("pay") ? " The reminders and the money keep up on their own." : "") });
const ghero = p => ({ p, at: wk_gHero + ".ghero", say: () => `Everything about the night is on this card, one line each: ${wk_gList(["when", rb_on("clients") && (rb_simple() ? "who booked it" : "the client"), "where", rb_on("bands") && "who's playing", rb_on("pay") && "how much"])}. If you can read it, you can tap it.` });
const editPay = p => peek(p, wk_gHero + "[data-r=pay]", "Say the pay changed. Tap <b>Pay</b>.", "#g_pay", () => gigEdit(nav.stack.at(-1).id, "pay"), [], "Type the new number and tap Save, and that's it. The time, the place and the rest work the same way. For now, tap CLOSE and nothing changes.");
// Contacts and their tags, on a client's page. No invoices = nobody to bill, so the Invoicing tag is left out.
function contactSteps(p, cid) {
  const c = client(cid), k = c && c.contacts[0], inv = rb_on("invoices"), who = inv ? "the people you call, text and bill" : "the people you call and text", pop = { is: "#k_tags", practice: 1, open: () => contactForm(cid, k && k.id) }, q = { ...p, pop }, tag = v => `#k_tags label:has(input[value="${v}"])`;
  return [{ p, at: k ? "#c_ct+.card .row" : "#c_ctadd", say: k ? `These are your <b>contacts</b> here: ${who}. Tap this one.` : `This is where your <b>contacts</b> go: ${who}. There's nobody yet, so tap <b>+ Add</b>.`, done: () => popIs(pop) },
    { p: q, at: tag("Primary"), tap: 1, say: "<b>★ Primary</b> is your main person. Calls and texts go to them. Try it: tap the tag.", then: "One Primary per client. Give it to someone else and it moves." },
    inv && { p: q, at: tag("Invoicing"), tap: 1, say: "<b>$ Invoicing</b> is whoever pays you, like a bookkeeper. Tick it and their invoices go to this person by default. Give it a tap.", then: "One person can have both tags. If nobody has Invoicing, invoices go to your Primary." },
    { p: q, at: ".shtop .back", say: "That was practice, so tap <b>Cancel</b> and it all goes back how it was. When you mean it, tap Save.", done: () => !popIs(pop) }].filter(Boolean);
}
// {People} only has the lists this phone keeps (rb_lists, rivals/b/07-money-people.js).
const pplOn = k => rb_lists().some(x => x[0] === k);
// One list kept: there's no switch and the title is that list's name. Where the others are.
function pplOne(b) {
  const L = rb_lists(); if (L.length !== 1 || !$("#app .nh h1")) return null;
  const off = ["clients", "venues", "bands"].filter(k => !rb_on(k)).map(k => `<b>${rb_thing(k)[2]}</b>`);
  return { k: "c-lists", t: "Your other lists", steps: [{ p: b, at: ".nh h1", say: `It says ${L[0][1]} up here because that's the one list you keep. Turn on ${off.join(" or ")} in {What I track} and they show up here too.` }] };
}
// A client's page tucks its last sections behind "More about them" (rivals/f/6-rest.js). Open the row before pointing at anything in it.
const cMoreOpen = () => { const d = $("#app #c_more"); if (d && !d.open) d.open = true; };
const cInMore = steps => { steps[0].enter = cMoreOpen; return steps; };
// Is it on the page right now, where you can see it? The same test the engine makes before it points (tourEl).
// What I track hides single boxes (Profile) and leaves whole sections and cards out (Options, More), so these pages ask before they point.
const wk_onPage = at => { const e = $("#app " + tval(at)); return !!e && e.getClientRects().length > 0; };
// A page's own steps, minus any whose thing isn't there. Only for steps on the page the walk starts from: not inside a pop-up, not after a hop, not "#tabs …".
const wk_only = steps => steps.filter(s => s && wk_onPage(s.at));

// ---- The whole app ----
// The taskbar only has the tabs you use (rb_tabs), and {People} only the lists you keep, so both tours ask before they go anywhere.
const tourHas = t => !!$(`#tabs [data-t="${t}"]`);
const tourLists = () => { const L = rb_lists(); return L.length > 1 ? ["#w-people", `${rb_list(L.map((x, i) => i ? x[1].toLowerCase() : x[1]))}. This bar switches between them.`] : [".nh h1", `You keep one list here: <b>${L[0][1]}</b>.`]; };
const tourMoney = () => rb_on("pay") && rb_on("expenses") ? ["#w-side", "What came in on one side, what it cost you on the other."] : rb_on("pay") ? [".nh h1", "Who owes you, and what's come in."] : ["#x_add", "What gigging costs you."];
function tourFull() {
  const G = nextGig(), H = { tab: "home", set: { homeGig: "" } }, T = t => ({ tab: t, ...(t === "gigs" ? { set: { gigWhen: "up" } } : t === "money" ? { set: { moneySide: "in", moneyAct: "all" } } : {}) }), tabBtn = t => `#tabs [data-t="${t}"]`, to = (p, t, say, x) => ({ p, at: tabBtn(t), say, done: () => navHere({ tab: t }), ...x }), who = G && rb_on("clients") && client(G.clientId), g = G && gigAt(G.id);
  const cl = who && { tab: "people", stack: [{ view: "client", id: who.id }], open() { nav = { tab: "gigs", stack: [{ view: "gig", id: G.id }] }; openPeople("client", who.id); } };
  const S = [{ p: H, at: "#tabs", say: "This is {Home}. The dark strip at the bottom is the [[taskbar]]. It's there wherever you go. See how that word is underlined? <b>Tap it</b> for a picture. I do that with every word worth knowing." },
    to(H, "gigs", "Your turn. Tap {Gigs} on the [[taskbar]].")];
  let here = T("gigs");
  const people = () => { if (!tourHas("people")) return; const [at, say] = tourLists(); S.push(to(here, "people", "Now tap {People} on the [[taskbar]]."), { p: T("people"), at, say }); here = T("people"); };
  if (G) {
    const pick = { p: g, at: ".pkbtn", say: "There's a lot more on a gig's page, and I won't bore you with it now. See the little pick up here? That's me, and I'm on every page. Tap me any time and I'll walk you through that page in detail." };
    S.push({ p: T("gigs"), at: `.glist [data-id="${G.id}"]`, say: "Every gig lives here, the next one on top. Tap it.", done: () => topIs("gig"), yes: "yay" }, ghero(g), ...(rb_on("pay") ? editPay(g) : []));
    here = g;
    if (who) S.push({ p: g, at: wk_gHero + "[data-r=client] .dl", say: rb_simple() ? "Whoever booked you has a [[page]] of their own, over in {People}. Tap the name and we'll go there." : "Every client has a [[page]] of their own, over in {People}. Tap the client's name and we'll go there.", done: () => topIs("client") },
      { p: cl, at: ".opill", say: "This is the client's [[page]]. Look at the [[taskbar]]: {People} is lit up now, because that's where clients live. This [[back button]] always knows where you came from. Tap it.", done: () => topIs("gig"), yes: "yay" }, pick);
    else { S.push(pick); people(); }
  } else { S.push({ p: T("gigs"), at: D.gigs.length ? ".glist,#app .empty" : ".rb-first1", say: "Every gig lives here, the next one on top. Nothing's coming up yet, so this is where you'll start when we're done." }); people(); }
  if (tourHas("money")) {
    S.push(to(here, "money", "Next up, {Money}. Tap it on the [[taskbar]].")); here = T("money");
    if (rb_on("pay") && rb_owing().length) S.push({ p: here, at: "#owes+.card .ow", say: "Whoever owes you is right at the top. When the money lands, <b>Got paid</b> on their row writes it down." });
    if (rb_on("pay") && rb_on("expenses")) S.push({ p: here, at: "#w-side button:nth-of-type(2)", say: "{Money} has two sides. You're on Income. Tap <b>Expenses</b>.", done: () => ui.moneySide === "exp", then: "This side is what it cost you to earn it. Gas and miles mostly fill themselves in." });
    else if (!rb_on("pay")) S.push({ p: here, at: "#x_add", say: "This is where you write down what gigging costs you. Gas and miles mostly fill themselves in." });
  }
  S.push(to(here, "more", "Everything that didn't fit on the [[taskbar]] is under {More}. Tap it."),
    { p: T("more"), at: ".rb-door", say: "Each [[card]] here opens a whole [[tab]], just like the buttons on the [[taskbar]]. Start with the big one: tap {What I track}.", done: () => navHere({ tab: "track" }) },
    { p: T("track"), at: "#tr_pay", say: "This is where you tell me what you keep track of, and what you don't. Every line is a switch. Flip them any time. Nothing gets deleted." },
    { p: T("track"), at: ".moretop .back", say: "{More} stays lit on the [[taskbar]], because that's where you are. Tap <b>‹ More</b> to go back to the cards.", done: () => navHere({ tab: "more" }), yes: "yay" },
    { p: T("more"), at: ".mt-admin", say: "And {Needs you} is your to-do list, all of it in one place." },
    to(T("more"), "home", "Nearly done. Tap {Home} on the [[taskbar]]."),
    plusAndFind(H),
    { p: H, at: ".pkbtn", say: "And that's me. Lost? Tap me on any page and pick <b>Show me around this page</b>. It goes into a lot more detail than this did. That's the whole place. Go play.", mood: "yay" });
  return S;
}
const tourQuick = () => [["home", "#tabs", "This is the [[taskbar]]. It's always there. This one's {Home}: your next gig and what needs you."], ["gigs", "#tabs [data-t=gigs]", "{Gigs}. All of them, the next one on top. Tap one to open its [[page]]."],
  tourHas("people") && ["people", tourLists()[0], "{People}. " + tourLists()[1]], tourHas("money") && ["money", tourMoney()[0], "{Money}. " + tourMoney()[1]],
  ["more", ".rb-door", "{More}. Everything that didn't fit on the [[taskbar]]. This first one is where you switch things on and off."], ["home", ".pkbtn", "And me. Tap me on any page and I'll walk you through that one, step by step."]]
  .filter(Boolean).map(([t, at, say]) => ({ p: { tab: t }, at, say }));
// For anyone who skips the tours: where he is when they want him.
const tourBye = () => [{ p: { tab: nav.tab }, at: ".pkbtn", say: "One thing before you go. This little pick is me, and I'm at the top of every page. Tap me when you're stuck and I'll walk you through that page, step by step.", mood: "wink" }];

// ---- Every page ----
const WALKS = {
  home(b) {
    if (!D.gigs.length) return [{ k: "h-first", t: "Your first gig", steps: [{ p: b, at: ".rb-first1", say: "Nothing here yet, so this is where it starts. Add your first gig, or bring in the calendar you already use. Everything else on {Home} fills in from there." }] }];
    const nx = homeNext(), seq = homeSeq(), later = nx && seq.indexOf(nx) < seq.length - 1, N = { tab: "admin", open: () => { nav = { tab: "home", stack: [] }; needsGo(); } };
    const S = k => `.rb-s[data-s=${k}]`, has = k => !!$("#app " + S(k)), dots = ".rb-s .rb-sec .rb-dots", owe = "#owes+.card .ow", nudge = !!$("#app " + owe + " .btn2");
    const P = {
      just: has("just") && { k: "h-just", t: "Just played", card: "Played it? Tell me when the money lands. It's one tap.", steps: [
        { p: b, at: S("just") + " .rb-just", say: "You played this one in the last few days. It waits here until you say you got paid." },
        ...gotPaid(b, S("just") + " .rb-just .btn")] },
      owed: has("owed") && $("#app " + owe) && { k: "h-owes", t: "Who owes you", steps: [
        { p: b, at: owe, say: `Who still owes you, and since when. Tap the name and you're on that gig.${nudge ? " <b>Nudge</b> writes a friendly reminder for you to send." : ""}` },
        ...(has("just") ? [{ p: b, at: owe + " .ow-go", say: "<b>Got paid</b> works the same way here. The shortcut: swipe the row to the left and let go." }] : [...gotPaid(b, owe + " .ow-go"), { p: b, at: owe, say: "The shortcut: swipe a row to the left and let go. It asks the same question." }]),
        rb_on("pay") && $("#tabs [data-t=money]") && { p: b, at: "#owes", say: "The whole list, and everything else about getting paid, is in {Money}." }].filter(Boolean) },
      up: has("up") && { k: "h-up", t: "What's coming up", steps: [{ p: b, at: S("up") + " .gcards", say: "What's coming up after your next gig. Tap one to open it. The full list is in {Gigs}." }] },
      needs: $("#app #needs+.card .row") && { k: "h-needs", t: "What needs you", must: 1, from: 1, under: "#needs", card: "<b>Needs you</b> is your to-do list. Want to see how it works?", steps: [
        { p: b, at: "#needs+.card .row", say: "<b>Needs you</b> is your to-do list: what's waiting on you. Every row has its own button to deal with it." },
        ...($("#app #needs .seeall") ? hop(b, "#needs .seeall", "{Home} only shows the top of the list. Tap <b>See all</b>.", N, [[() => $("#app section[id^=ny_]") ? "section[id^=ny_]" : ".rb-pile", "Everything that's waiting on you is on this page. Start at the top and stop when you've had enough."]], ".opill", pillBack) : [])] },
      quiet: has("quiet") && { k: "h-quiet", t: "Been a while", steps: [{ p: b, at: S("quiet") + " .rb-q", say: "A client you haven't played for in a while. <b>Say hi</b> writes a friendly text for you to send. Tap the name to see everything about them." }] },
      month: has("month") && { k: "h-money", t: "This month", steps: [{ p: b, at: S("month") + " .rb-vs", say: $("#app " + S("month") + " .rb-vs-n") && /take-home/.test($("#app " + S("month") + " .rb-vs-n").textContent) ? "What you made this month against last month, by the night you played. Tap it for the whole year in {Money}." : "How many gigs this month against last month. Tap it and you're in {Gigs}." }] },
    };
    return [
      nx && $("#app .nclip") && { k: "h-next", t: "Your next gig", must: 1, card: "Your next gig is always right here on {Home}. Let me show you what this card can do.", steps: [
        later && { p: b, at: ".nclip", swipe: 1, say: "Your next gig is always up here. <b>Swipe the card to the left</b> to see the one after it.", done: () => !!ui.homeGig, go: () => homeStep(1), then: "Swipe right to come back. {Home} always opens on the next one, so you can't get lost." },
        { p: b, at: ".hsw>.ngig .ng-t", say: "Now tap the gig to open its [[page]].", done: () => topIs("gig") },
        { p: { ...gigAt(nx.id), open() { nav = { tab: "home", stack: [] }; openGig(nx.id); } }, at: ".opill", say: "Here's the whole night. Tap me up top while you're on a gig and I'll go through it with you. For now, tap the [[back button]].", done: () => navHere(b) },
      ].filter(Boolean) },
      { k: "h-find", t: "Add a gig, find a gig", card: "Got the call? The big <b>+</b> puts a gig in before you forget. Try it with me.", steps: [plusAndFind(b)] },
      ...[...document.querySelectorAll("#app .rb-s")].map(e => P[e.dataset.s]),
      $("#app " + dots) && { k: "h-hide", t: "Hide what you don't use", steps: peek(b, dots, "See the three dots? Every part of {Home} has them. Tap these.", ".rb-menu", () => rb_menuOf($("#app " + dots)), [[".rb-menu", () => `<b>Not now</b> puts this part of {Home} away for a week.${$("#app " + dots).dataset.k ? " If it's about something you don't keep track of at all, you can switch that off for good here." : ""}`]], "Tap CLOSE and nothing gets hidden. Anything you do hide comes back from {What I track}, in {More}.") },
    ];
  },
  gigs(b) {
    if (!D.gigs.length) return [{ k: "h-first", t: "Your first gig", steps: [{ p: b, at: ".rb-first1", say: "Every gig will live here, the next one on top. Start by adding one, or bring in your calendar." }] }];
    const G = VG().filter(g => g.date >= today() && g.status !== "cancelled").sort((a, c) => (a.date + (a.start || "")).localeCompare(c.date + (c.start || "")))[0], past = VG().some(g => g.date < today()), sel = { ...b, sel: 1 };
    return [
      G && { k: "g-open", t: "Open a gig and change it", must: 1, card: "Your next gig is always on top. Tap <b>Show me</b> and we'll open it together.", steps: [
        { p: b, at: `.glist [data-id="${G.id}"]`, say: "Your next gig is always on top. Tap it to open its [[page]].", done: () => topIs("gig"), yes: "yay" }, ghero(gigAt(G.id)), ...(rb_on("pay") ? editPay(gigAt(G.id)) : []), statusStep(gigAt(G.id)),
        { p: gigAt(G.id), at: ".nh .back", say: "There's more on this page. Tap me up top while you're on a gig and I'll show you the rest. Now tap <b>‹ Gigs</b> to go back to the list.", done: () => navHere(b) }] },
      { k: "g-add", t: "Add a gig", steps: sayIt(b, ".nh .plus:last-of-type") },
      { k: "g-cal", t: "See which days are taken", card: "“Are you free on the 14th?” There's a quick way to tell.", under: ".gchips", steps: peek(b, "#g_cal", "“Are you free on the 14th?” Tap the little calendar.", ".cj-g", () => calJump(), [[".cj-g", "Days with a dot have a gig on them. Tap any day and the list jumps there."], [".cj-h", "The arrows go a month at a time."]]) },
      { k: "g-filter", t: "Sort and filter", card: "Looking for one client's gigs, or the ones that paid best? That's <b>Sort &amp; filter</b>.", steps: peek(b, "#g_filt", "This narrows the list down. Tap <b>Sort &amp; filter</b>.", "#f_when", () => filterForm(), [["#f_when", "Coming up, past, or both."], ...(rb_on("clients") ? [["#f_client", () => `Pick one ${wk_gList(["client", rb_on("venues") && "venue", rb_on("bands") && "band"], "or")} and the list shows only theirs.`]] : []), ["#f_owed", "Or only the ones you're still waiting to be paid for.", { at: "label:has(#f_owed)" }]]) },
      G && { k: "g-select", t: "Change a bunch at once", from: 1, card: "Got ten gigs to mark paid? Don't open ten gigs. Let me show you <b>Select</b>.", steps: [
        { p: b, at: "#g_sel", say: "Tap <b>Select</b> to change a bunch of gigs in one go.", done: () => SEL.for === "gigs" },
        { p: sel, at: ".glist .tl-i .row", say: "Every gig gets a box now. Tick this one.", enter() { if (SEL.ids.size) { SEL.ids = new Set(); render(); } }, done: () => SEL.ids.size > 0 },
        { p: sel, at: ".selfix", say: () => { const on = q => { const e = $(".selfix " + q); return !!e && getComputedStyle(e).display !== "none"; }; return `Whatever you tap down here happens to every gig you ticked: mark them paid${on("[onclick^=selInvoiced]") ? " or invoiced" : ""}, or set where they're at.${on("[onclick^=selLink]") ? " <b>Link</b> is for the same gig over and over. Change one and they can all follow." : ""}`; } },
        { p: sel, at: "#g_sel", say: "Tap <b>Done</b> to go back to the normal list.", done: () => SEL.for !== "gigs" }] },
      past && G && { k: "g-past", t: "Find old gigs", steps: [{ p: b, at: () => ui.gigWhen === "past" ? "#c_past" : "#g_past", say: "The list only shows what's coming up. Tap <b>Show past gigs</b> for the ones you've played.", done: () => ui.gigWhen === "past", go: () => gigsWhen("past"), then: "Your past gigs, newest first. Tap this to go back to what's coming up." }] },
    ];
  },
  gig(b, id) {
    const g = gig(id); if (!g) return [];
    const H = wk_gHero, has = wk_gHas, G = () => topIs("gig") ? nav.stack.at(-1).id : id, seq = gigSeq(), at = seq.findIndex(x => x.id === id), bandGig = rb_on("bands") && !!band(g.act), simple = rb_simple();
    const NY = H + '[onclick^="fk_notyet"]', PAYS = '.card>.row[onclick^="payForm"]', SEND = '.card .row>[onclick^="quickInvoice"]', GOT = '.btns>[onclick^="rb_paid"]', PART = '.btns>[onclick^="fk_partPay"]', SPLIT = 'details[data-k^="split:"]', ADD = '.card>.row[onclick^="payoutForm"]', TIPS = '.card>.row[onclick^="tipsForm"]:not(:has(+[onclick^="tipsForm"]))';
    // Every step starts on this gig: a tap on Next or a swipe of the card may have left the page on a neighbour.
    const own = s => ({ ...s, enter() { wk_gOn(id); if (s.enter) s.enter(); } });
    // A line that's folded shut. It's shut again when its step starts, so opening it is yours to do. Once it's open, the line goes around all of it.
    const fold = (pre, say, then) => ({ p: b, at: () => wk_gFoldAt(pre), enter() { wk_gFold(pre, false, id); }, say, done: () => wk_gOpen(pre), go: () => wk_gFold(pre, true, id), ...(then ? { then } : {}) });
    const edit = has(SPLIT) ? peek(b, SPLIT + " .more", "There's everyone and what they get. Paid someone differently that night? Tap <b>Edit split</b>.", "#po_lines", () => payoutForm(G()), [["#po_lines", bandGig && !g.splitLock && !g.cx && g.date >= today() ? "The band's usual split is already in here. Change it, and it stays on this gig." : "Each person and what they get, in dollars or a percent. What you change stays on this gig."]]) : [];
    if (edit[0]) edit[0].enter = () => wk_gFold("split", true, id);   // Edit split is inside the fold
    const paid = [
      has(PAYS) && { p: b, at: PAYS, say: "What's come in is written down here: how much, how and when. Tap it if something's off." },
      ...(has(SEND) ? peek(b, SEND, () => g.invoice && g.invoice.sentAt ? "You've invoiced this one. <b>Resend</b> gets it ready to go again. Tap it." : "Ready to bill them? Tap <b>Send</b>. You get to look it over first.", "#qi_paper", () => quickInvoice(G()), [["#qi_paper", "This is what they'll get, already filled in from the gig."], [".sbtn", "This opens your email with the PDF attached. Nothing goes out until you press send there."]], "Tap CLOSE to go back. Nothing was sent.") : []),
      ...(has(GOT) ? peek(b, GOT, "Got all of it? Tap <b>Got paid</b>. Nothing's marked until you say how.", ".rb-how", () => rb_paid(G()), [[".rb-how", "One tap on how they paid and it's marked paid. You get a few seconds to undo it."]], "For now, tap CLOSE and nothing gets marked.") : []),
      has(PART) && { p: b, at: PART, say: "Got part of it, or a deposit? <b>Part of it</b> keeps track of how much, when and how." },
      has("#g_ext") && { p: b, at: "#g_ext", say: "They need more time? This gives them 30 more days, on this gig only." }].filter(Boolean);
    // To the next gig and back again, so the walk ends on the gig it started on. The button first, the swipe second.
    const swipe = at >= 0 && seq.length > 1 && (() => {
      let from = id, d = at < seq.length - 1 ? 1 : -1; const way = () => { const q = gigSeq(), i = q.findIndex(x => x.id === from); return i >= 0 && i < q.length - 1 ? 1 : -1; }, nm = x => x > 0 ? "Next" : "Previous";
      return { k: "p-swipe", t: "The next gig, and the one before", steps: [
        own({ p: b, at: () => `#gwheel [data-p="${d}"]`, enter() { from = G(); d = way(); }, say: () => `You can go from gig to gig without the list. Tap <b>${nm(d)}</b>, or swipe the card ${d > 0 ? "left" : "right"}.`, done: () => topIs("gig") && G() !== from, go: () => gigStep(d) }),
        { p: b, at: () => `#gwheel [data-p="${-d}"]`, enter() { if (topIs("gig") && G() === from) gigStep(d); }, say: () => `You're on a different gig now, so mind which one you're changing. It works the same the other way. Tap <b>${nm(-d)}</b> to go back.`, done: () => topIs("gig") && G() === from, go: () => gigStep(-d) }] };
    })();
    return [
      { k: "p-read", t: "Read it, tap it, change it", steps: [
        { p: b, at: H + ".ra-card", say: () => `The card on top is the night at a glance: the day, when you start${has(H + ".ra-pay:not(.fk-nopay)") ? ", where and the money" : " and where"}.${has(H + ".ra-foot a.btn2") ? " <b>Directions</b> opens the route in your maps app." : ""}` },
        ghero(b), ...peek(b, H + "[data-r=when]", "Try it. Tap <b>When</b>.", "#g_date", () => gigEdit(G(), "when"), [["#g_loadIn", rb_on("stats") ? "Load-in time goes here too. It counts when I work out what you made per hour." : "Load-in time goes here too. Before the gig, it shows on the card on top."]])] },
      has(NY) ? { k: "p-ask", t: "Did you get paid?", steps: [
        { p: b, at: H + ".ra-q", say: "Once you've played, the card asks one thing: did you get paid? <b>Cash</b>, <b>Venmo</b> or <b>Check</b> marks it paid in one tap, and there's an <b>Undo</b> if you slip. No need to tap one now." },
        ...peek(b, NY, "Still waiting on the money? Tap <b>Not yet</b>.", '[onclick^="rb_nudge"]', () => fk_notyet(G()), [['[onclick^="rb_nudge"]', "<b>Nudge</b> writes a friendly reminder and opens it as a text, or an email if that's all you have for them. Nothing goes out until you press send."]], "Tap CLOSE to go back. Nothing was sent.")] }
        : g.status === "inquiry" && has(H + ".ra-q:not(.done)") && { k: "p-ask", t: "Is it a yes?", steps: [{ p: b, at: H + ".ra-q", say: ra_played(g) ? "This one was still an inquiry when its night came, so the card asks if you played it. <b>Yes</b> marks it booked. <b>No</b> marks it cancelled. No need to tap one now." : "An inquiry asks one thing: is it a yes? <b>Book it</b> when it is. <b>Turn it down</b> marks it cancelled. Either way you get an <b>Undo</b>. No need to tap one now." }] },
      { k: "p-status", t: "Where the gig is at", steps: [statusStep(b)] },
      has(H + "[data-r=client] .dchg") && { k: "p-links", t: simple ? "Who booked it" : (s => s[0].toUpperCase() + s.slice(1))(wk_gList(["client", rb_on("venues") && "venue", rb_on("bands") && "band"])), steps: [
        { p: b, at: H + "[data-r=client] .dl", say: () => { const l = [rb_on("venues") && "venue", rb_on("bands") && "band"].filter(Boolean), tel = rb_on("contacts"); return l.length ? `Rows with a <b>›</b> open that ${wk_gList([simple ? "booker" : "client", ...l], "or")}.${tel ? " Their phone numbers and addresses live there, not here." : rb_on("venues") ? " The address lives there, not here." : ""}` : `The <b>›</b> means this row opens ${simple ? "whoever booked you" : "that client"}.${tel ? " Their phone number lives there, not here." : ""}`; } },
        ...peek(b, H + "[data-r=client] .dchg", "The pencil is for when it's the wrong one. Tap it.", "#g_client", () => gigEdit(G(), "client"), [["#g_client", simple ? "Pick somebody else, or add someone new right here." : "Pick somebody else, or make a new client right here."]])] },
      { k: "p-notes", t: "Notes", steps: [{ p: b, at: H + "[data-r=notes]", say: "Notes are for this night only: the dress code, who has the stage key, what they asked you to play." }] },
      paid.length && { k: "p-paid", t: "Getting paid", steps: paid },
      edit.length ? { k: "p-split", t: "Who gets what", steps: [fold("split", "What the band gets out of this is folded up in this line. Tap it."), ...edit] }
        : has(ADD) && { k: "p-split", t: "Who gets what", steps: peek(b, ADD, "Paying anybody out of this? Tap here.", "#po_lines", () => payoutForm(G()), [[".btns>.btn2", "Add each person and what they get, in dollars or a percent."]]) },
      has(TIPS) && { k: "p-tips", t: "Tips", steps: peek(b, TIPS, "Made some tips? Tap <b>Tips</b>.", "#tp_amt", () => tipsForm(G()), [bandGig ? ["#tp_pool", "If the band shares a jar, put the whole jar here and it splits it for you."] : ["#tp_amt", "What you made in tips goes here, and it's added to your take-home."]]) },
      has("#g_exp") && { k: "p-exp", t: "What it cost you", steps: hop(b, "#g_exp", "Parking, gas, that sad gas station sandwich. Tap <b>Expenses</b>.", { tab: "money", stack: [{ view: "gigexp", id }], open: () => { nav = { tab: b.tab, stack: b.stack.map(x => ({ ...x })) }; openMoney("gigexp", id); } }, [["#ge_left+.card", "What this gig cost comes off your take-home, down here."]], ".opill", pillBack) },
      has('details[data-k^="who:"]') && { k: "p-who", t: "Who's playing", steps: [fold("who", "Who's on this gig is folded up in this line. Tap it.", "Everyone on this gig. Tap a name for their phone number.")] },
      has('details[data-k^="stats:"]') && { k: "p-fun", t: "What you made per hour", steps: [fold("stats", () => `What you really made per hour, ${/driving/.test(($('#app details[data-k^="stats:"] .fk-pad') || {}).textContent || "") ? "load-in and driving included" : "load-in and pack-out included"}. Tap it to see how it's worked out.`, "There's where the hours went. Any number with a little ⓘ explains itself when you tap it.")] },
    ].filter(Boolean).map(l => ({ ...l, steps: l.steps.filter(Boolean).map(own) })).concat(swipe ? [swipe] : []);
  },
  people_clients(b) {
    if (!pplOn("clients")) return [];
    const L = rb_lists(), row = `.row[onclick^="go('client'"]`, el = $("#app " + row), id = el && (el.getAttribute("onclick").match(/'client','([^']+)'/) || [])[1], P = id && { tab: "people", stack: [{ view: "client", id }], open: () => { nav = { tab: "people", stack: [] }; ui.people = "clients"; go("client", id); } };
    const ct = rb_on("contacts"), inv = ct && rb_on("invoices"), pay = rb_on("pay"), chips = !!$("#app .chips"), rest = L.slice(1).map(x => x[1].toLowerCase()), Rest = rb_list(rest).replace(/^./, x => x.toUpperCase());
    return [
      !id && { k: "c-first", t: "Your first client", steps: [{ p: b, at: ".nh .plus:last-of-type", say: "A client is whoever pays you. Tap the <b>+</b> when you're ready to add one." }] },
      id && { k: "c-open", t: ct ? "Open a client, and who to call" : "Open a client", must: ct, under: chips ? ".chips" : "", card: inv ? "Let's open a client and set up who you call and who gets the invoice." : ct ? "Let's open a client and set up who you call." : "Let's open a client and see what's on their page.", steps: [
        { p: b, at: row, say: inv ? "A client is whoever pays you. Let's open one and see who you call and who gets the invoice. Tap this one." : ct ? "A client is whoever pays you. Let's open one and see who you call. Tap this one." : "A client is whoever pays you. Let's open one. Tap this one.", done: () => topIs("client"), yes: "yay" },
        ...(ct ? contactSteps(P, id) : [{ p: P, at: "#c_gigs+.seg", say: "Every gig you've played for them is on their page, and the ones coming up." }]),
        { p: P, at: ".nh .back", say: "There's plenty more on this page. Tap me up top while you're on a client and I'll go through it. Now tap back to the list.", done: () => navHere(b) }] },
      $("#app .rb-q") && { k: "c-quiet", t: "Who's gone quiet", card: "Somebody here hasn't booked you in a while. Want to see the quick way to say hi?", steps: [
        { p: b, at: ".rb-q", say: "Clients you haven't played for in a while turn up here, the longest wait on top. How long is a while? You set that in {Follow-up}." },
        { p: b, at: ".rb-q .btn.sm", say: "<b>Say hi</b> opens a message to them with the words already written. You still press send. It counts as being in touch, so they drop off this list. No need to tap it now." }] },
      id && chips && { k: "c-sort", t: "Who's worth your time", from: 1, under: ".chips", card: pay ? "Curious who pays you the most? One tap sorts that out." : "Curious who books you the most? One tap sorts that out.", steps: [{ p: { ...b, set: { people: "clients", clientSort: "az" } }, at: `.chips [onclick*="'${pay ? "earned" : "gigs"}'"]`, say: pay ? "Want to see who pays you the most? Tap <b>Earned</b>." : "Want to see who books you the most? Tap <b>Gigs</b>.", done: () => ui.clientSort === (pay ? "earned" : "gigs"), then: (pay ? "Your best payers are on top." : "Your regulars are on top.") + " <b>Active</b> is good too: it puts the ones you've worked with lately first" + (rb_on("marketing") ? "." : ", so you see who's gone quiet.") }] },
      { k: "c-add", t: "Add clients", steps: peek(b, ".nh .plus:last-of-type", "Tap the <b>+</b> to add a client.", "#c_name", () => clientForm(), [["#c_name", "The name is all you need. The rest can wait."], [".sheet>.btn2", "Got a whole list? This lets you put in several at once."]]) },
      L.length > 1 ? { k: "c-seg", t: Rest, steps: [{ p: { ...b, set: { people: "clients" } }, at: "#w-people button:nth-of-type(2)", say: `{People} is ${["", "", "two", "three", "four"][L.length]} lists. You're on Clients. Tap <b>${L[1][1]}</b>.`, done: () => ui.people === L[1][0], then: rest.length > 1 ? `${Rest} each get their own list. Tap me while you're on one and I'll show you around it.` : `${Rest} get their own list. Tap me while you're on it and I'll show you around.` }] } : pplOne(b),
    ];
  },
  people_venues(b) {
    if (!pplOn("venues")) return [];
    const row = `.row[onclick^="go('venue'"]`, el = $("#app " + row), id = el && el.getAttribute("onclick").match(/'venue','([^']+)'/)[1], P = id && { tab: "people", stack: [{ view: "venue", id }], open: () => { nav = { tab: "people", stack: [] }; ui.people = "venues"; go("venue", id); } };
    return [id ? { k: "v-open", t: "Open a venue", card: rb_on("contacts") ? "Where to load in, where the outlets are, who has the key. Venues remember it so you don't have to." : "Where to load in, where the outlets are, whether there's a PA. Venues remember it so you don't have to.", steps: hop(b, row, rb_on("clients") ? "A venue is where you play. The client is who pays, and sometimes they're the same place. Tap this one." : "A venue is where you play. Tap this one.", P, [["#v_there+.card", "Load-in, power, the stage, whether they have a PA. Fill it in once and you'll never have to ask again."]], ".nh .back", "Tap me up top on a venue for the rest of it. Now tap back.") } : { k: "v-first", t: "Your first venue", steps: [{ p: b, at: ".nh .plus:last-of-type", say: "A venue is where you play. Tap the <b>+</b> when you're ready to add one." }] }, pplOne(b)];
  },
  people_musicians(b) {
    if (!pplOn("musicians")) return [];
    const row = "#muslist .row", el = $("#app " + row), id = el && el.getAttribute("onclick").match(/'musician','([^']+)'/)[1], P = id && { tab: "people", stack: [{ view: "musician", id }], open: () => { nav = { tab: "people", stack: [] }; ui.people = "musicians"; go("musician", id); } };
    return [{ k: "mu-find", t: "Find a player", steps: [{ p: b, at: "#musq", say: "Drummer bailed? Type “drums” in here and everyone who plays them comes up. It looks through your notes too." }] },
      id && $("#app .chips") && { k: "mu-sort", t: "Sort them", steps: [{ p: { ...b, set: { people: "musicians", musSort: "role" } }, at: `.chips [onclick*="'az'"]`, say: "They're grouped by what they do. Tap <b>A–Z</b> for a plain list.", done: () => ui.musSort === "az", then: "Tap <b>By role</b> to group them again." }] },
      id && { k: "mu-open", t: "Open one", steps: hop(b, row, "Tap a name for their page.", P, [[`[onclick*="'inst'"]`, "What they play. This is what puts them in the right group."]], ".nh .back", "Now tap back to the list.") }];
  },
  people_bands(b) {
    if (!pplOn("bands")) return [];
    const row = `[onclick^="go('band'"]`, el = $("#app " + row), id = el && el.getAttribute("onclick").match(/'band','([^']+)'/)[1], bd = id && band(id), sp = rb_on("splits"), P = bd && { tab: "people", stack: [{ view: "band", id }], open: () => { nav = { tab: "people", stack: [] }; ui.people = "bands"; go("band", id); } };
    return [bd ? { k: "b-open", t: "Open a band", card: sp ? "Who's in it, who fills in, and who gets paid what. It all lives on the band's page." : "Who's in it and who fills in. It all lives on the band's page.", steps: hop(b, row, "Every band you play with, even a duo. Tap this one.", P, [sp ? ["#b_split+.card", "How the money gets split. Set it here and every gig coming up with this band fills itself in."] : ["#b_bk+.card", bd.backups.length ? "Your backups, in the order you'd call them. When someone can't make it, you already know who's next." : "This is where your backups go: who you call first when someone can't make it."]], ".nh .back", "Tap me up top on a band for the rest. Now tap back.") } : { k: "b-first", t: "Your first band", steps: [{ p: b, at: ".nh .plus:last-of-type", say: "A duo counts as a band. Tap the <b>+</b> when you're ready to add yours." }] }];
  },
  client(b, id) {
    const c = client(id); if (!c) return [];
    const C = () => nav.stack.at(-1).id, has = s => !!$("#app " + s), t = today(), mine = VG().filter(g => g.clientId === id), n = mine.filter(g => g.date >= t).length, hist = mine.length - n, ct = rb_on("contacts"), bt = w => [...document.querySelectorAll("#app .cbtns>*")].some(e => e.textContent.trim() === w), call = bt("Call"), mail = bt("Email");
    return [
      ct && { k: "c-open", t: rb_on("invoices") ? "Contacts, and who gets what" : "Contacts, and who to call", steps: contactSteps(b, id) },
      has("#c_mail") && { k: "k-mail", t: "Who gets which emails", steps: peek(b, "#c_mail", "Want to split it finer than that? Tap this.", "#ms_inv0", () => mailSheet(C()), [["label:has(#ms_inv0)", "Tick what each address gets. Invoices can go to the bookkeeper while everything else goes to your friend at the bar."]]) },
      has(".stat[onclick*=c30]") && { k: "k-stats", t: "What they're worth to you", steps: [{ p: { ...b, set: { help: "" } }, at: ".stat[onclick*=c30]", say: "What their gigs were worth lately and this year, and what they still owe. Tap the first one to see what it means.", done: () => ui.help === "c30", then: "Every number with an ⓘ does that." }] },
      has("label:has([onchange*=setAutoInv])") && { k: "k-auto", t: "Clients who don't need an invoice", steps: [{ p: b, at: "label:has([onchange*=setAutoInv])", say: "Some places pay you on their own. Turn on <b>Auto invoice</b> and I'll stop asking you to bill them. After a gig it just says it's waiting on the money." }] },
      has("#c_due") && { k: "k-due", t: "How long they have to pay", steps: peek(b, "#c_due", "How long do they get to pay you? Tap <b>Payment due</b>.", "#c_terms", () => clientEdit(C(), "terms"), [["#c_terms", "Every gig with them follows this. You can still change it on one gig."]]) },
      has(".metal-card [onclick^=rb_hi]") && { k: "k-hi", t: "Say hi", steps: [{ p: b, at: ".metal-card [onclick^=rb_hi]", say: `Nothing's booked with them right now, so <b>Say hi</b> shows up. It opens a message${ct && primary(c) ? " to your Primary contact" : ""} with the words already written. You still press send. No need to tap it now.` }] },
      has(".cbtns") && { k: "k-reach", t: call ? "Call, text, or book again" : "Book them again", steps: [{ p: b, at: call || mail ? ".cbtns" : ".cbtns [onclick^=gigForm]", say: (call ? (ct ? "Call and Text go to your Primary contact. " : "Call and Text reach them in one tap. ") : mail ? "Email opens your mail with their address filled in. " : "") + "<b>New gig</b> starts one with this client already filled in." }] },
      { k: "k-gigs", t: "Your gigs with them", steps: [n ? { p: { ...b, set: {} }, at: "#c_gigs+.seg button:nth-child(2)", enter() { if (ui.cseg[id] === "up") { delete ui.cseg[id]; render(); } }, say: (hist ? "What you've played for them." : "Nothing played for them yet.") + " Tap <b>Upcoming</b> to see what's next.", done: () => ui.cseg[C()] === "up", then: "Tap a gig to open it, or go to {Gigs} for the whole list." } : { p: b, at: "#c_gigs+.seg+*", say: hist ? "What you've played for them. Tap a gig to open it, or go to {Gigs} for the whole list." : "No gigs with them yet. They'll show up here, the latest on top." }] },
      has("#c_more") && { k: "k-more", t: "The rest, one row away", steps: [{ p: b, at: "#c_more>summary", tap: 1, enter: cMoreOpen, say: "I keep this page short. The rest of what you know about them is one row away, under <b>More about them</b>. The row says what's in there. It's open for the walk, so tap it to fold it away.", then: "That's the short page. Tap the row again and it all comes back." }] },
      has("#c_vn") && { k: "k-venues", t: "Where they book you", steps: cInMore([{ p: b, at: "#c_vn+.card", say: "The places you play for them. An agency might have ten. It fills in from your gigs." }]) },
      has("#c_sent .back") && { k: "k-sent", t: "Who they sent your way", steps: cInMore(peek(b, "#c_sent .back", "Did they send someone your way? That's worth writing down. Tap here.", "#pc_box", () => leadSheet(null, "c:" + C()), [["#pc_box", "Tick who came from them. Those are the clients you buy a drink."]])) },
      has("#c_camp") && { k: "k-camp", t: "When to check in", steps: cInMore(peek(b, "#c_camp", "This decides when I remind you to check in with them. Tap <b>Campaign</b>.", "[onclick*=campMove]", () => campPick(C()), [["[onclick*=campMove]", "Most clients follow the default. Seasonal, or just high maintenance? Give them a schedule of their own."]])) },
    ];
  },
  venue(b, id) {
    if (!venue(id)) return []; const V = () => nav.stack.at(-1).id, n = VG().filter(g => g.venueId === id).length;
    return [
      { k: "ve-addr", t: "The address", steps: peek(b, "[onclick*=\"'address'\"]", "Start with the address. Tap it.", "#v_address", () => venueEdit(V(), "address"), [["#v_address", rb_on("expenses") ? "One address gives every gig here directions, a drive time, and the miles for your taxes." : "One address gives every gig here directions and a drive time."]]) },
      { k: "ve-there", t: "What's there", steps: [{ p: b, at: "#v_there+.card", say: "Everything you'd ask when you walk in the door, so you don't have to ask twice." },
        ...peek(b, "[onclick*=\"'pa'\"]", "Do they have a sound system? Tap <b>House PA</b>.", "#v_pa", () => venueEdit(V(), "pa"), [["#v_paNote", "Say what's there and what you still have to bring."]]),
        ...peek(b, "[onclick*=\"'loadIn'\"]", "Now tap <b>Load-in</b>.", "#v_loadIn", () => venueEdit(V(), "loadIn"), [["#v_loadIn", "Which door, where to park, who lets you in. Future you says thanks."]])] },
      { k: "ve-rooms", t: "More than one room", steps: [{ p: b, at: "#v_rm", say: "A hotel with a bar and a ballroom is one venue with two rooms. Tap <b>+ Add</b> for each one, and gigs can say which." }] },
      rb_on("contacts") && { k: "ve-ct", t: "People at the venue", steps: [{ p: b, at: "#v_ct", say: "The sound guy, the bar manager, whoever has the stage key. These are people at the place. Whoever books and pays you goes on the client." }] },
      rb_on("clients") && $("#v_cl") && { k: "ve-cl", t: "Who books you here", steps: [{ p: b, at: "#v_cl+.card", say: "Who's booked you at this place. Tap one to open that client." }] },
      { k: "ve-gigs", t: "Gigs here", steps: [{ p: b, at: "#v_gigs+*", say: n ? "Your gigs here, newest first. Tap one to open it, or go to {Gigs} for the whole list." : "No gigs here yet. Book one at this place and it shows up right here." }] },
    ];
  },
  musician(b, id) {
    const m = mus(id); if (!m) return []; const M = () => nav.stack.at(-1).id, me = !!m.me;
    return [
      { k: "mp-inst", t: me ? "What you play" : "What they play", steps: peek(b, "[onclick*=\"'inst'\"]", me ? "What do you play? Tap <b>Plays</b>." : "What do they play? Tap <b>Plays</b>.", "#m_inst", () => musEdit(M(), "inst"), [["#m_ichips", me ? "Tap everything you play. It shows under your name in every lineup." : "Tap everything they can cover. That's how they show up when you need a sub."]]) },
      !me && { k: "mp-reach", t: "How to reach them", steps: [{ p: b, at: "[onclick*=\"'phone'\"]", say: m.phone ? "Tap the number to change it. The Call and Text buttons use this one." : "Put their number in and you get Call and Text buttons right here." }] },
      !me && { k: "mp-notes", t: "Notes", steps: [{ p: b, at: "[onclick*=\"'note'\"]", say: "Reads charts. Has a van. Always late. Write down what you'd want to remember before you call them." }] },
      rb_on("bands") && $("#mu_bands") && { k: "mp-bands", t: me ? "Your bands" : "Their bands", steps: [{ p: b, at: "#mu_bands+.card", say: me ? "The bands you're in. Tap one to open it." : "Which of your bands they're in, and whether they're a regular or a backup." }] },
    ];
  },
  band(b, id) {
    const bd = band(id); if (!bd) return []; const B = () => nav.stack.at(-1).id;
    return [
      { k: "bp-lus", t: "Lineups", steps: [{ p: b, at: "#b_lus", say: "Sometimes a duo, sometimes the full band? Each one is a lineup. Tap one to see who's in it, or add another." }, $("#b_start") && { p: b, at: "#b_start+.card", say: "Who plays in this lineup. Tap a name for their page." }].filter(Boolean) },
      { k: "bp-backup", t: "Who to call when someone cancels", steps: peek(b, "#b_bkadd", "Your drummer will cancel one day. Tap <b>+ Add</b> next to Backups.", "#x_part", () => backupForm(B()), [["#x_part", "Say which part they'd cover."], ["#pick", "Then tap people in the order you'd call them."]]) },
      rb_on("splits") && { k: "bp-split", t: "Who gets paid what", steps: [{ p: b, at: "#b_split+.card", say: "This is how the pay gets split. Every gig coming up with this band uses it. The ones you've played keep the split they had." },
        ...peek(b, "#b_rule", "Bigger gig, different split? Tap <b>+ Rule</b>.", "#rf_kseg", () => ruleForm(B()), [["#rf_kseg", "A rule can be for every gig, or only ones that pay above or below a number."], [".rf-s:has(#rf_oth)", "First comes anyone who isn't in the band, like the sound guy."], [".rf-s:has(#rf_sp)", "Then a bandmate with a deal of their own."], [".rf-s:has(#rf_seg)", "Everyone else splits what's left, evenly or by percent."]])] },
      rb_on("invoices") && { k: "bp-inv", t: "The name on the invoice", steps: [{ p: b, at: "[onclick*=\"'inv'\"]", say: "Invoices for this band go out under this name. Tap it if the check should be made out to something else." }] },
      { k: "bp-gigs", t: "The band's gigs", steps: [{ p: b, at: "[onclick*=\"seeGigs('act'\"]", say: "This opens {Gigs} with only this band's gigs in it." }] },
    ];
  },
  money_in(b) {
    if (!rb_on("pay")) return [];
    const M = { ...b, set: { moneySide: "in", moneyAct: "all" } }, row = "#owes+.card .ow", owes = !!$("#app " + row), S = { tab: "gigs", sel: 1, open: () => { nav = { tab: "money", stack: [] }; seeUnpaid("all"); } };
    return [
      owes && { k: "m-owes", t: "Who owes you", must: 1, under: "#owes", card: "Here's everyone who owes you money. Let me show you the quick way to clear this list.", steps: [
        { p: M, at: row, say: "Everyone who owes you is on this list. Tap a name and you're on that gig." },
        ...gotPaid(M, row + " .ow-go"),
        { p: M, at: row, say: "The shortcut: swipe a row to the left and let go. It asks the same question." },
        ...($("#app .rb-mid[onclick^=seeUnpaid]") ? [{ p: M, at: ".rb-mid[onclick^=seeUnpaid]", say: "Got paid for a bunch? Tap <b>Mark a few paid at once</b>.", done: () => navHere(S) && !!ui.gf.owed },
          { p: S, at: ".glist .tl-i", say: "This is {Gigs}, showing only the unpaid ones, and they're all ticked. Untick any you're still waiting on." },
          { p: S, at: "#selP", say: "Then this marks all the ticked ones paid at once. It asks you first. No need to tap it now." }, { p: S, at: ".opill", say: pillBack, done: () => navHere(M) }] : [])] },
      rb_on("expenses") && { k: "m-side", t: "Money in, money out", must: 1, card: "{Money} has two sides, and this bar flips between them. Try it with me.", steps: [{ p: M, at: "#w-side button:nth-of-type(2)", say: "You're looking at what came in. Tap <b>Expenses</b> for what went out.", done: () => ui.moneySide === "exp", then: "Everything gigging costs you is on this side. Tap me while you're on it and I'll walk you through it." }] },
      $("#w-money button:nth-of-type(2)") && { k: "m-act", t: "One band at a time", steps: [{ p: M, at: "#w-money button:nth-of-type(2)", say: "This bar narrows the whole page to one band, or just your solo gigs. Tap this one.", done: () => ui.moneyAct !== "all", then: "Every number below is only for that now. <b>Everything</b> puts it back." }] },
      $("#app #m_year .bars") && { k: "m-year", t: "Your year, month by month", card: "Good month or bad month? The bars know.", steps: [{ p: M, at: "#m_year .fk-mon-t", say: "This month against last month, in one line. It counts a gig on the night you played it, paid or not." },
        { p: { ...M, set: { ...M.set, moneyMonth: "" } }, at: "#m_year .bars", say: "And a bar for each of the last 12 months. Tap any bar.", done: () => !!ui.moneyMonth, go: () => monthTap(today().slice(0, 7)), then: "There's how that month went. Tap <b>Go to</b> under it, or the same bar again, to go through it gig by gig." }] },
      rb_on("invoices") && $("#m_inv") && { k: "m-inv", t: "Invoices", steps: hop(M, "#m_inv", "Every invoice is behind this one: to send, waiting, and paid. Tap it.", { tab: "money", stack: [{ view: "invoices" }] }, [["#in_send+.card", "Everything you've played and haven't billed. Tap <b>Invoice</b> and it's ready to send."]], ".nh .back", "Tap back to {Money}.") },
      $("#m_tiles") && { k: "m-tiles", t: "The big numbers", steps: [{ p: M, at: "#m_tiles", say: "What's come in this year, and what's booked but not in yet." }] },
      $("#m_pays") && { k: "m-pays", t: "What came in lately", steps: [{ p: M, at: "#m_pays+.card", say: "The last payments you wrote down. Tap one to go to its gig." }] },
      $("#m_tax") && { k: "m-tax", t: "For your taxes", steps: peek(M, "#m_tax", "Tax time. Tap this for a list your accountant can use.", "[onclick*=exportCSV]", () => exportAsk(), [["[onclick*=exportCSV]", "It's a spreadsheet of every payment in a year, this one or last. You choose whether tips go in."]]) },
    ];
  },
  money_exp(b) {
    const M = { ...b, set: { moneySide: "exp" } };
    return [
      { k: "x-add", t: "Add an expense", card: "Strings, parking, that new pedal. Let me show you where it goes.", steps: peek(M, "#x_add", "Bought strings? Paid for parking? Tap <b>Add an expense</b>.", "#x_amt", () => expForm(), [["#x_name", "What it was, so you know at tax time."], ["#x_cat", "And what kind. Gear goes on your gear list too."]]) },
      { k: "x-car", t: "Your car and your miles", card: "Tell me what you drive once and I'll fill in the gas and miles for every gig.", steps: hop(M, "#x_car", "The miles alone can knock a lot off your taxes. Tap <b>Vehicle and travel</b>.", { tab: "money", stack: [{ view: "car" }] }, [["#v_mpg", "Tell me what you drive and how far it goes on a gallon. After that, any gig with an address works out its own gas and miles."]], ".nh .back", "Tap back to {Money}.") },
      { k: "x-where", t: "Where it goes", steps: [{ p: M, at: "#x_where+.card", say: "Four piles: gear, the car, marketing, and everything else. Tap one to see what's in it." }] },
      $("#x_gigs+.card .row") && { k: "x-gigs", t: "What each gig cost", steps: hop(M, "#x_gigs+.card .row", "This is what each gig cost you to play. Tap one.", { tab: "money", stack: [{ view: "gigexp", id: (($("#app #x_gigs+.card .row") || { getAttribute: () => "" }).getAttribute("onclick").match(/'gigexp','([^']+)'/) || [])[1] }] }, [["#ge_also+*", "Food, parking, a hotel. Add what you spent on that night here."]], ".nh .back", "Tap back to {Money}.") },
      { k: "x-tax", t: "For your taxes", steps: [{ p: M, at: "#x_tax", say: "At tax time, this makes a spreadsheet of everything you spent, with your miles in it." }] },
    ];
  },
  month: b => [{ k: "mo-1", t: "A month, start to finish", steps: [{ p: b, at: ".tiles", say: rb_on("expenses") ? "What came in this month, and what went out." : "What came in this month." }, { p: b, at: "#mo_step", say: "These go to the month before and the month after." }, $("#mo_pays") && { p: b, at: "#mo_pays+.card", say: "Payments count in the month they came in, not the month you played. Clients take their time." }].filter(Boolean) }],
  gigexp(b, id) {
    const t = tripOf(gig(id) || {});
    return [{ k: "ge-trip", t: "Getting there", steps: [{ p: b, at: "label:has(#x_drove)", say: "Did you drive? If your profile says you usually do, this is on already. Turn it off when someone else drove." }, t.drove && { p: b, at: "#x_miles", say: "Miles come from the map. Took the long way for tacos? Type your own number." }].filter(Boolean) },
      { k: "ge-also", t: "Everything else that night", steps: peek(b, ".ichips .chip", "Paid for parking? Tap it.", "#x_amt", () => expForm(null, { gigId: nav.stack.at(-1).id, quick: 0 }), [["#x_amt", "The name's filled in. Just put in what it cost."]]) },
      { k: "ge-left", t: "What you're left with", steps: [{ p: b, at: "#ge_left+.card", say: "Your take-home minus what the night cost you. That's the real number." }] }];
  },
  expcat: b => [{ k: "xc-1", t: "One kind of expense", steps: peek(b, "#x_cadd", "Everything you spent on this, this year. Tap here to add to it.", "#x_amt", () => expForm(null, { cat: nav.stack.at(-1).id }), []) }],
  gear: b => [{ k: "gr-add", t: "Add your gear", steps: peek(b, "#gr_add", "Start with what you'd cry about losing. Tap <b>Add gear</b>.", "#gr_name", () => gearForm(), [["#gr_price", "What you paid, and when. It counts as an expense in the year you bought it."], ["#gr_bag", "Say which bag it lives in, and you'll know what to grab."]]) },
    $("#w-gear") && { k: "gr-bag", t: "By type, or by bag", steps: [{ p: { ...b, set: { gearBy: "kind" } }, at: "#w-gear button:nth-of-type(2)", say: "Tap <b>By bag</b> to see it the way you pack it.", done: () => ui.gearBy === "bag", then: "Handy when you're standing at the car wondering what you forgot." }] }],
  car: b => [{ k: "ca-car", t: "What you drive", steps: [{ p: b, at: "#v_find", say: "Fill in the year, make and model above, and this looks up your miles per gallon. Or type it in below." }, { p: b, at: "#v_mpg", say: "How far you go on a gallon. That's how I work out the gas for each gig." }] },
    { k: "ca-miles", t: "Your miles", steps: [{ p: b, at: "#v_miles+.tiles", say: "Miles to gigs this year, and what they're worth at tax time. Even with no gas price, the miles are what count." }] }],
  invoices: b => [{ k: "in-list", t: "To send, waiting, paid", steps: [{ p: b, at: "#in_send+.card", say: "Everything you've played and haven't billed yet. Tap <b>Invoice</b> on one and it's ready to go." }, { p: b, at: "#in_wait+.card", say: "Sent, but not paid. Tap one to look at it or send it again." }] },
    { k: "in-cog", t: "How your invoices look", steps: hop(b, "#i_cog", "Tap the cog to change what's on every invoice.", { tab: "money", stack: [{ view: "invoices" }, { view: "invset" }] }, [["#iv_business", "Have an LLC? Your invoices can carry a different name than you do."]], ".nh .back", "Tap back to your invoices.") }],
  invset: b => [{ k: "is-1", t: "How your invoices go out", steps: [{ p: b, at: "#iv_business", say: "The name on your invoices. It starts out as the one in your {Profile}. Change it here and only invoices change." }, { p: b, at: "#iv_venmo", say: "How people can pay you. Whatever you fill in gets printed on the invoice." }, { p: b, at: "#iv_note", say: "A line at the bottom of every invoice. “Thanks for having us” never hurt anybody." }] }],
  admin(b) {
    const pile = $("#app .rb-pile"), fill = pile && pile.querySelector("button[onclick^=batchFill]"), head = $("#app section[id^=ny_] .sec"), row = $("#app .rb-pull");
    if (!pile && !head) return [{ k: "a-tiles", t: "All caught up", steps: [{ p: b, at: ".card", say: "Nothing needs you. When something does, it shows up here and on {Home}." }] }];
    const key = row && ((row.querySelector(".row[data-key]") || {}).dataset || {}).key || "";   // a row with a key opens its own pop-up on a tap, except the need: kind, which goes straight to the answers
    return [
      pile && { k: "a-pile", t: "From your calendar", steps: fill
        ? peek(b, ".rb-pile button[onclick^=batchFill]", "These came in from your calendar, and I don't know much about them yet. Tap <b>Fill in</b>.", ".ra-pl", () => batchFill(), [[".ra-pl", "One line for each kind of gig, however many dates it has. Put in what you remember. Blank is fine."]], "<b>Save</b> at the bottom keeps what you typed. For now, tap CLOSE and nothing changes.")
        : [{ p: b, at: ".rb-pile", say: "These came in from your calendar, and I don't know much about them yet. This card is where you tell me what each one was, or that they're fine as they are." }] },
      head && { k: "a-tiles", t: "How it's sorted", under: ".nh", card: "Everything waiting on you is on this one page. Let me show you how it's sorted.", steps: [{ p: b, at: "section[id^=ny_] .sec", say: "Everything waiting on you, in piles. This is the first one, and the number is how many are left in it. Inside a pile, the most pressing is on top. Rows go away by themselves once the thing is done." }] },
      row && { k: "a-row", t: "Do it, or put it off", steps: [
        { p: b, at: ".rb-pull", say: key && !key.startsWith("need:") ? "The button does the thing. Tap anywhere else on the row for more choices, and that's where <b>Dismiss</b> is, if you don't want to be asked again." : "The button does the thing. Once it's done, the row goes away by itself." },
        ...peek(b, ".rb-pull .rb-dots", "Not today? Tap the three dots.", ".rb-menu", () => rb_menuOf($("#app .rb-pull .rb-dots")), [[".rb-menu", "<b>Not now</b> hides it for a week, then it comes back by itself. Some rows have more to pick from here."]], "Pulling a row to the left opens this same menu. For now, tap CLOSE and nothing changes.")] }];
  },
  more(b) {
    const tiles = [["coach", ".rb-tile.wide"], ["flyers", ".mt-flyers"], ["marketing", ".mt-marketing"]].filter(([k, at]) => rb_on(k) && wk_onPage(at)).map(x => x[0]), n = allNeeds().length;
    const dots = k => tiles[0] === k ? " Not for you? The three dots can hide it, and {What I track} brings it back." : "";   // said once, on the first card that has them
    return [
      { k: "mo-track", t: "What I track", under: ".nh", card: "You decide what this app keeps track of. Let me show you where.", steps: hop(b, ".rb-door", "{What I track} is where you tell the app what you keep track of, and what you don't. Tap it.", { tab: "track" }, [[".rb-sw", "Every line here is a switch. Off hides that thing on every page, and nothing you had is deleted. On brings it right back."]], ".moretop .back", "Each of the [[card|cards]] on {More} opens a [[tab]] like this one. Tap <b>‹ More</b> to go back.") },
      tiles.includes("coach") && { k: "mo-coach", t: "Coach", steps: [{ p: b, at: ".rb-tile.wide", say: "{Coach} is me in a hat. One thing at a time, from your first gig to getting asked back." + dots("coach") }] },
      { k: "mo-mk", t: "Getting more gigs", steps: [tiles.includes("flyers") && { p: b, at: ".mt-flyers", say: "{Flyers} makes a flyer out of a gig that's already in the app. It gets people to the show." + dots("flyers") }, tiles.includes("marketing") && { p: b, at: ".mt-marketing", say: "{Follow-up} tells you who you haven't talked to in a while. It gets you the next show." + dots("marketing") }].filter(Boolean) },
      { k: "mo-need", t: "Needs you", steps: [{ p: b, at: ".mt-admin", say: n ? "{Needs you} is your whole to-do list. The red number is how much is on it." : "{Needs you} is your whole to-do list. Right now there's nothing on it." }] },
      { k: "mo-you", t: "You and the app", steps: [{ p: b, at: ".mt-profile", say: ["invoices", "tips", "stats"].some(rb_on) ? "{Profile} is you: your name, how you get paid, and your usual numbers." : "{Profile} is you: your name, how you get paid, and where home is." }, { p: b, at: ".mt-options", say: "{Options} is how the app looks and acts. Dark mode is in there. So is the switch that turns me off, if you must." }, { p: b, at: ".mt-settings", say: "{Settings} is your sign-in, your calendar and your backups." }] }];
  },
  flyers: b => [
    $("#fl_need+.card .row") && { k: "f-pick", t: "A flyer for one gig", card: "Pick a gig and the flyer's half done. Want to see where?", steps: [{ p: b, at: "#fl_need+.card .row", say: "These gigs could use a flyer. Tap one and you get a flyer with the name, the place and the time already on it. You can change every word." }] },
    { k: "f-dates", t: "All your dates on one", steps: [{ p: b, at: "#fl_dates", say: "One flyer with all your next dates. Good for the first of the month." }] }],
  flyer: b => [{ k: "fy-1", t: "Make it yours", steps: [{ p: b, at: "#fl_look+.card", say: "Pick a look and a color. The picture changes as you go." }, { p: b, at: "#fl_words+.card", say: "Every word on it is yours to change. It saves itself." }, { p: b, at: "#fl_send", say: "Then send it to your friends, or save the picture and post it." }] }],
  marketing: b => [
    { k: "k-need", t: "Who to check in with", steps: [{ p: b, at: "#mk_need+.card", say: "Clients who've gone quiet show up here. <b>Text</b> starts a message for you. You still press send." }] },
    { k: "k-best", t: "Your best clients", steps: [{ p: b, at: "#mk_best+.card", say: "The ones who paid you the big bucks this past year. Don't let them slip through the cracks." }] },
    { k: "k-camps", t: "Set a reminder schedule", card: "A campaign is my nagging schedule. Let's look at one.", under: "#mk_camps", steps: peek(b, "#mk_camps .back", "A campaign is my nagging schedule. Everyone starts on <b>Steady clients</b>. Tap <b>+ New</b> to see how to make one.", "#cp_name", () => campForm(), [["#cp_kind", "Say when I should remind you: when they've gone quiet, every so often, or once a year."], ["#pc_box", "Then tick who it's for. The patio can sleep all winter while I chase the hotel."]]) },
    { k: "k-leads", t: "Where the work comes from", card: "Website? Word of mouth? Find out what's paying off.", under: "#mk_lead", steps: peek(b, "#mk_lead", "A website, a fair, a client who talks you up. Tap here to add one.", "#ls_name", () => leadSheet(), [["#pc_box", "Tick who came from it, and the page adds up what it's been worth."]]) }],
  coach: b => [
    { k: "co-next", t: "What to work on", steps: [{ p: b, at: ".nh+.card", say: D.coach && D.coach.quiz ? "What I'd work on next. One thing at a time." : "Answer a few questions and I'll tell you what to work on first." }] },
    { k: "co-set", t: "The set list", steps: [{ p: b, at: ".setl", say: "The first three go in order. The encore goes in any order. Lines get crossed off as you finish them." }] },
    { k: "co-tools", t: "Small tools", steps: [{ p: b, at: "#co_tools+.card", say: "How many songs you need, the least you should take, a packing list, and the words to ask for a gig." }] }],
  coachstep: b => [{ k: "cs-1", t: "One step", steps: [{ p: b, at: ".cgoal", say: "How you'll know you're done with this one." }, { p: b, at: ".chead~.card", say: "A few short checklists. Tap one and do what you can." }] }],
  coachtopic: b => [{ k: "ct-1", t: "One topic", steps: [{ p: b, at: ".card", say: "Everything I've got on this, easiest first. Tap one to open its checklist." }] }],
  coachmod: b => [{ k: "cm-1", t: "A checklist", steps: [{ p: b, at: ".card .ci", say: "Tick things off as you do them. Some tick themselves, from what's already in the app." }, { p: b, at: "#cm_end>*", say: "Not feeling it? Skip it. Your ticks stay where they are." }] }],
  profile(b) {
    const inv = rb_on("invoices"), exp = rb_on("expenses");
    return [
      { k: "p-you", t: inv ? "You and your invoices" : "You", card: inv && "Fill this in once and it's on every invoice.", steps: wk_only([inv ? { p: b, at: "#s_business", say: "The name that goes on your solo invoices. Your phone, Venmo and the rest get printed there too. Everything on this page saves when you leave the box." }
        : rb_on("pay") ? { p: b, at: "#s_venmo", say: "Your Venmo, and Zelle next to it. When you nudge someone who owes you, these go in the message, so they know how to pay. Everything on this page saves when you leave the box." }
        : { p: b, at: "#s_name", say: "This page is about you. Everything on it saves when you leave the box." }]) },
      { k: "p-home", t: "Your home address", steps: wk_only([{ p: b, at: "#s_home", say: (exp ? "This gives you drive times, miles and gas." : "This gives you drive times: how long it takes to get to a gig, and when to leave.") + (inv ? " It isn't on your invoices." : "") }, exp && { p: b, at: "#s_travel", say: "Say “I drive” and your gigs count the miles on their own." }]) },
      { k: "p-usual", t: "Your usual numbers", steps: wk_only([inv && { p: b, at: "#s_terms", say: rb_on("clients") ? "How long people normally get to pay you. A client or a gig can still have its own." : "How long people normally get to pay you. A gig can still have its own." }, rb_on("tips") && { p: b, at: "#s_tipFloor", say: "Forgot to write down your tips? I'll use this as a guess until you do." }]) }];
  },
  settings: b => [
    { k: "s-on", t: "Your online copy", steps: [PREVIEW ? { p: b, at: "#s_online+*", say: "This is a preview, so what you add stays on this phone. In the real app, an account keeps a copy online too. Lose your phone and you still have your gigs." } : { p: b, at: "#s_online+*", say: "With an account, your gigs are saved online too. Lose your phone and you still have your gigs." }] },
    { k: "s-cal", t: "Link your calendar", under: "#s_cal", card: "Already keep gigs in a calendar? I can pull them in.", steps: [PREVIEW ? { p: b, at: "#s_cal+*", say: "The real app links to the calendar you already use, and helps you sort the gigs from the dentist. This preview can't link, but it can read a calendar file." } : { p: b, at: "#s_cal+*", say: "Link the calendar you already use and I'll help you sort the gigs from the dentist." }] },
    { k: "s-data", t: "Backups", steps: [{ p: b, at: "#s_back", say: "A backup is one file with everything in it. Make one before you try anything drastic." }] }],
  options: b => [
    { k: "o-look", t: "Light, dark and looks", steps: [lookNow() && lookNow().dark === "always" ? { p: b, at: "#o_look+.card", say: "This look is always dark, so there's nothing to pick here." } : { p: b, at: "#o_look+.card", say: "Light, dark, or whatever your phone does." }, ...wk_only([{ p: b, at: "#o_looks+.card", say: "Four outfits for the whole app. Tap one and it changes on the spot. Everything stays where it is, and <b>Standard</b> brings this one back." }])] },
    { k: "o-me", t: "Me", steps: wk_only([{ p: b, at: "#o_picky+.card", say: "This is how much you hear from me. The tours start here too." }, { p: b, at: "#s_plays", say: "Tell me how you play, and I'll pick which tips to show you. It doesn't hide anything." }]) },
    { k: "o-tiers", t: "Bronze, silver and gold", steps: wk_only([rb_on("tiers") && { p: b, at: "#o_tiers+.card", say: "These go by your take-home. If $250 is a great night where you are, move the lines." }]) },
    { k: "o-fine", t: "The fine print", steps: wk_only([rb_on("splits") && { p: b, at: "#o_fine+.card", say: "Small rules most people never touch. Good to know they're here." }]) }],
  track(b) {
    const s = D.settings, clean = !Object.keys(s.off || {}).length && !Object.keys(s.on || {}).length;   // the same test rb_prePick makes: only then does a tap on the lit mode change nothing
    const dep = [...document.querySelectorAll("#app .rb-sw")].find(e => e.id !== "tr_pay" && /Off takes/.test(e.textContent));
    const modes = "<b>Drummer Mode</b> keeps the gig, the pay and who called. <b>Manager Mode</b> keeps everything. ";
    return [
      { k: "tr-mode", t: "Drummer or Manager", steps: wk_only([clean
        ? { p: b, at: ".rb-pre.on", tap: 1, say: modes + "The filled-in one is yours. Tap it. It won't change anything.", then: "Tap the other one and a whole set of switches flips at once. If that wasn't the plan, there's an <b>Undo</b>." }
        : { p: b, at: ".rb-pre.on", say: modes + "You've flipped switches of your own since. Tapping either one puts them all back its way, and there's an <b>Undo</b>." }]) },
      { k: "tr-off", t: "What's turned off", steps: wk_only([{ p: b, at: "#rb_offs+.card", say: "Everything that was off when you came in waits up here. Each line is a switch. Turn one on and it's back on every page, with whatever you had in it." }]) },
      { k: "tr-later", t: "Hidden for now", steps: wk_only([{ p: b, at: "#rb_hid+.card", say: "These are things you told <b>Not now</b>. Each one says the day it comes back. <b>Show now</b> brings it back today." }]) },
      { k: "tr-sw", t: "The switches", steps: wk_only([{ p: b, at: "#tr_pay", say: "Every line is one thing the app can keep track of. Off hides it on every page, and nothing you had is deleted. On brings it all back." },
        dep && { p: b, at: "#" + dep.id, say: "Some go together. This one says what it takes along when it goes off. When that happens, an <b>Undo</b> shows up at the bottom for a few seconds." }]) },
      { k: "tr-ask", t: "Not asking about", steps: wk_only([{ p: b, at: "#rb_sk+.card", say: "These are things you told me to stop asking about. <b>Ask again</b> puts them back on {Needs you}, and there's an Undo for that too." }]) },
      { k: "tr-me", t: "Me", steps: wk_only([{ p: b, at: "#tr_picky", say: "And this one is me. Switch it off and I'm gone until you switch it back on. I won't take it personally." }]) }];
  },
};
