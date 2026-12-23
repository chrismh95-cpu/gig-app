// The 16 fixed pairs for the blind testers: who they are, what they want, and how the test phone knows it got done.
// Made-up people only (src/data/people.ts). tests/touch/jobs.test.ts runs every start() and check() against a locked copy.
//
// PAIRS[id] = { person, job, who, brief, needsAnswer, answer?, start(page, h), check(page, h, answer), criterion }
//   who, brief   what the tester is told, and all they're told. No app words for where things are.
//   answer       what a right answer has in it (for the referee, never shown to the tester)
//   start        puts the phone where the job begins, and remembers the truth worked out from the data that day
//   check        -> { finished, exact, why }. finished: true | false. exact: true | false | null (no finer point to this job).
//                why: the facts it decided on, for the log. An answer is read with simple rules, so for the pairs with
//                needsAnswer the referee has the last word: `why` always carries the truth next to what was said.
// h: persona(id), fresh(), eval(fn, arg), v (the version), outbox() (what was handed to the phone's own apps).
// The truth is kept in the page's sessionStorage, so start and check can run in different processes and a reload loses nothing.

const TRUTH = "judge-truth";
const keep = (h, x) => h.eval(([k, v]) => sessionStorage.setItem(k, v), [TRUTH, JSON.stringify(x)]);
const truth = h => h.eval(k => JSON.parse(sessionStorage.getItem(k) || "null"), TRUTH);
const data = h => h.eval(() => JSON.parse(JSON.stringify(D)));
const now = h => h.eval(() => today());
const said = (finished, exact, why) => ({ finished: !!finished, exact, why });
const addDays = (s, n) => { const [y, m, d] = s.split("-").map(Number), x = new Date(Date.UTC(y, m - 1, d + n)); return x.toISOString().slice(0, 10); };
const plain = s => String(s || "").normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase().replace(/&/g, " and ").replace(/['’]/g, "").replace(/[^a-z0-9$:.]+/g, " ").trim();
const digits = s => String(s || "").replace(/\D/g, "");
const sum = l => Math.round(l.reduce((a, b) => a + b, 0) * 100) / 100;
const MONTHS = ["January", "February", "March", "April", "May", "June", "July", "August", "September", "October", "November", "December"];
const monthName = m => MONTHS[+m.slice(5, 7) - 1];
const monthBefore = t => addDays(t.slice(0, 8) + "01", -1).slice(0, 7);
const paidSum = g => sum((g.payments || []).map(p => +p.amount || 0));
const byId = (l, id) => (l || []).find(x => x.id === id);
// Still owed: played (or invoiced) and not all of it in. The same rule the app has always had.
const owes = (g, t) => g.status === "invoiced" || (g.status === "booked" && g.date < t) ? Math.max(0, (+g.pay || 0) - paidSum(g)) : 0;
// Numbers in what was said: "$1,300.50" -> 1300.5
const numbers = s => (String(s || "").match(/\d[\d,]*(?:\.\d+)?/g) || []).map(x => +x.replace(/,/g, ""));
const near = (l, n) => l.some(x => Math.abs(x - n) <= 1);
const has = (s, words) => { const p = plain(s); return words.filter(Boolean).some(w => p.includes(plain(w))); };
const NUMW = ["zero", "one", "two", "three", "four", "five", "six", "seven", "eight", "nine", "ten", "eleven", "twelve"];
const count = (s, n) => numbers(s).includes(n) || (n < 13 && new RegExp(`\\b${NUMW[n]}\\b`, "i").test(s)) || (n === 0 && /\b(no|none|nothing)\b/i.test(s));
// "18:30" said any of the usual ways: 6:30, 6:30 PM, 18:30; "21:00": 9, 9pm, 9:00.
function time(s, t) {
  const [H, m] = t.split(":").map(Number), h12 = H % 12 || 12, mm = String(m).padStart(2, "0");
  return new RegExp(`(^|[^\\d:])(${H}:${mm}|0?${h12}:${mm}${m ? "" : `|${h12}\\s*(?:[ap]\\.?m|o.?clock)|(?:at|from|starts?(?: at)?|plays?(?: at)?)\\s+${h12}(?![\\d:])|${h12}\\s*(?:-|–|to|until|till)\\s*\\d`})(?!\\d)`, "i").test(String(s || ""));
}
// Was a message handed to the phone's own Messages or Mail for one of these contacts?
async function wroteTo(h, contacts) {
  const box = (await h.outbox()) || [], ph = contacts.flatMap(k => [k.phone, ...(k.phones || [])]).map(digits).filter(Boolean), em = contacts.flatMap(k => [k.email, ...(k.emails || []), ...(k.invEmails || [])]).map(x => String(x || "").toLowerCase()).filter(Boolean);
  return box.some(m => { let raw = typeof m === "string" ? m : JSON.stringify(m); try { raw = decodeURIComponent(raw); } catch (e) {} const d = digits(typeof m === "string" ? m : m.to || raw); return ph.some(p => d.includes(p)) || em.some(e => raw.toLowerCase().includes(e)); });
}
// Notes, five times a second, whether the thing was off at any point. Lives through a reload (a version may reopen the app).
async function watch(page, test) {
  const js = `(() => { if (window.__judgeW) return; window.__judgeW = setInterval(() => { try { if ((${test})(D)) sessionStorage.setItem("judge-was-off", "1"); } catch (e) {} }, 200); })()`;
  await page.addInitScript(js); await page.evaluate(js);
}
const wasOff = h => h.eval(() => sessionStorage.getItem("judge-was-off") === "1");
// Person A further along (STAGES in src/data/people.ts), in A's own copy.
async function stage(page, h, id) {
  await h.persona("A");
  await h.eval(id => { D = STAGES.find(p => p.id === id).make(); store(JSON.stringify(D)); }, id);
  await page.reload({ waitUntil: "domcontentloaded" }); await page.waitForFunction(() => !!(document.querySelector("#app") || {}).innerHTML);
}
const only = (l, what) => { if (l.length !== 1) throw new Error(`The made-up data should have exactly one ${what}, and has ${l.length}`); return l[0]; };

// ---- One job, whoever does it ----
const setupCheck = (name, finer) => async (page, h) => { const d = await data(h), s = d.settings; return said(d.setup && d.setup.done, finer(d), { done: (d.setup || {}).done || null, name: s.name, level: s.level, plays: s.plays, bands: d.bands.length, clients: d.clients.map(c => c.name) }); };
// This Saturday, counted from today. On a Saturday, today or a week from today both count.
const saturdays = t => { const dow = new Date(t + "T12:00:00Z").getUTCDay(), n = 6 - dow; return n ? [addDays(t, n)] : [t, addDays(t, 7)]; };
const textedStart = open => async (page, h) => { await open(page, h); const d = await data(h); await keep(h, { ids: d.gigs.map(g => g.id), dates: saturdays(await now(h)) }); };
const textedCheck = (start, end, pay, client, act) => async (page, h) => {
  const T = await truth(h), d = await data(h), add = d.gigs.filter(g => !T.ids.includes(g.id) && g.status !== "cancelled");
  const nm = g => plain([(byId(d.clients, g.clientId) || {}).name, (byId(d.venues, g.venueId) || {}).name, g.title].join(" "));
  const hit = add.find(g => T.dates.includes(g.date) && g.start === start && +g.pay === pay);
  return said(hit, hit ? hit.end === end && nm(hit).includes(plain(client)) && (!act || hit.act === act) : false, { want: { dates: T.dates, start, end, pay, client, act: act || undefined }, added: add.map(g => ({ date: g.date, start: g.start, end: g.end, pay: g.pay, act: g.act, title: g.title, client: (byId(d.clients, g.clientId) || {}).name || "", venue: (byId(d.venues, g.venueId) || {}).name || "" })) });
};
const tonightStart = open => async (page, h) => { await open(page, h); const d = await data(h), t = await now(h), g = only(d.gigs.filter(g => g.date === t && g.status !== "cancelled"), "gig tonight"), v = byId(d.venues, g.venueId); await keep(h, { start: g.start, call: g.call || "", place: v.name, address: v.address }); };
const tonightCheck = async (page, h, a) => {
  const T = await truth(h), place = has(a, [T.place, T.place.replace(/^the /i, ""), T.address.split(",")[0]]), right = time(a, T.start), any = right || /\d{1,2}\s*(:\d\d|[ap]\.?m)/i.test(String(a || ""));
  return said(place && any, right, { truth: T, place, startTimeRight: right });
};
const lastNightStart = id => async (page, h) => { await h.persona(id); const d = await data(h), t = await now(h), g = only(d.gigs.filter(g => g.date === addDays(t, -1) && g.status !== "cancelled"), "gig last night"); await keep(h, { id: g.id, pay: +g.pay }); };
const lastNightCheck = async (page, h) => {
  const T = await truth(h), d = await data(h), g = byId(d.gigs, T.id), p = g && g.payments || [], full = !!g && +g.pay === T.pay && paidSum(g) >= T.pay;
  // Marked paid, and the money is in. Exact: it says cash, and not more than was owed.
  return said(g && g.status === "paid" && full, !!g && full && p.length > 0 && p.every(x => /^cash$/i.test(x.method || "")) && paidSum(g) === T.pay, { pay: T.pay, status: g && g.status, payments: p.map(x => ({ amount: x.amount, method: x.method, date: x.date })) });
};
// This month and last month, added up every sensible way.
function monthWays(d, t) {
  const mon = t.slice(0, 7), was = monthBefore(t), M = m => {
    const gs = d.gigs.filter(g => g.date.slice(0, 7) === m && ["booked", "invoiced", "paid"].includes(g.status)), th = g => Math.max(0, (+g.pay || 0) - sum((g.payouts || []).map(p => p.pct ? (+g.pay || 0) * p.pct / 100 : +p.amount || 0))) + (+g.tips || 0) + (g.pool ? +g.pool / (+g.poolN || 1) : 0);
    const played = gs.filter(g => g.date <= t), before = gs.filter(g => g.date < t);
    return { came: sum(d.gigs.flatMap(g => g.payments || []).filter(p => String(p.date).slice(0, 7) === m).map(p => +p.amount || 0)), takeHome: sum(played.map(th)), gigPay: sum(played.map(g => +g.pay || 0)), takeHomeBefore: sum(before.map(th)), gigPayBefore: sum(before.map(g => +g.pay || 0)), takeHomeAll: sum(gs.map(th)), gigPayAll: sum(gs.map(g => +g.pay || 0)), gigsPlayed: played.length, gigsBefore: before.length, gigsAll: gs.length };
  };
  return { names: [monthName(mon), monthName(was)], now: M(mon), was: M(was) };
}
// Which way did they say it went? 1 = this month is ahead, -1 = behind, 0 = the same, null = can't tell from the words.
function verdict(a, names) {
  const p = plain(a); if (!p) return null;
  if (/^(yes|yep|yeah|yup)\b/.test(p)) return 1; if (/^(no|nope|nah)\b/.test(p) && !/^no (pay|money|dollar|amount)/.test(p)) return -1;
  if (/\b(same|tied?|even|equal)\b/.test(p)) return 0;
  const cur = `(this month|${names[0].toLowerCase()})`, old = `(last month|${names[1].toLowerCase()})`, up = "(beat|beats|better|higher|more|ahead|up|bigger|busier)", down = "(didnt beat|did not beat|worse|lower|less|behind|down|fewer|slower|smaller)", gap = "[^.]{0,60}?\\b";
  if (new RegExp(`\\b${cur}${gap}${down}`).test(p) && !new RegExp(`\\b${cur}${gap}${up}`).test(p)) return -1;
  if (new RegExp(`\\b${cur}${gap}${up}\\b`).test(p)) return /didnt beat|did not beat|not better/.test(p) ? -1 : 1;
  if (new RegExp(`\\b${old}${gap}${down}`).test(p)) return 1; if (new RegExp(`\\b${old}${gap}${up}\\b`).test(p)) return -1;
  return null;
}

// ---- Who they are ----
const WREN = "You're Wren. You sing and play guitar on your own at bars and restaurants, and you've never kept track of any of it. You gave yourself two minutes for this and you're already a little bored.";
const BOONE = "You're Boone, a drummer. You play in three other people's bands and all you care about is where, when and how much. You don't read instructions, and if something looks like bookkeeping you put the phone down.";
const JUNIPER = "You're Juniper. You sing and play guitar around town, and all your gigs live in your phone's calendar. You just pulled them into this app, 40 or so. You'll give it a few minutes, but you hate paperwork.";
const MARLOWE = "You're Marlowe. You lead two bands, book the gigs, pay the players and chase the money. You like having everything written down, but you do it on your phone between other things, so you want each thing done quickly.";

export const PAIRS = {
  A1: { person: "A", job: 1, who: WREN, needsAnswer: false,
    brief: "You just got this app for keeping track of your gigs. Get it going, so it's ready for you to use. You play by yourself. Your gigs are on scraps of paper and in your head. The place you play most is a restaurant called The Copper Ladle. You don't want to spend long on this.",
    start: async (page, h) => { await h.fresh(); }, check: setupCheck("Wren", d => /wren/i.test(d.settings.name || "")),
    criterion: "Finished when the setup is over because it was gone through to its end (not put off for later) and the app itself is on the screen. The finer point: the app knows their name is Wren." },
  A2: { person: "A", job: 2, who: WREN, needsAnswer: false,
    brief: "Jo from the Blue Heron just texted: \"Can you play this Saturday, 7 to 10? $250.\" You said yes. Put it in the app.",
    start: textedStart((page, h) => stage(page, h, "A2")), check: textedCheck("19:00", "22:00", 250, "blue heron"),
    criterion: "Finished when there's a new gig this Saturday, starting at 7 in the evening, paying $250. The finer point: it ends at 10 and says Blue Heron somewhere (the client, the venue or its name)." },
  A3: { person: "A", job: 3, who: WREN, needsAnswer: true,
    brief: "You have a gig tonight, and you've forgotten the details. Where do you have to be, and what time do you start?",
    answer: "The name or street address of tonight's venue, and the start time.",
    start: tonightStart((page, h) => stage(page, h, "A3")), check: tonightCheck,
    criterion: "Finished when the answer names tonight's place (its name or its address) and a time. The finer point: the start time is right." },
  B1: { person: "B", job: 1, who: BOONE, needsAnswer: false,
    brief: "A friend told you to get this app for your gigs. Get it going, so it's ready to use. You play drums in other people's bands: Gus Tanner, Lorna Quill and Big Ray Dobbs are the ones who call you. You want the simplest version of everything. Your gigs are in your texts, all over the place.",
    start: async (page, h) => { await h.fresh(); }, check: setupCheck("Boone", d => d.settings.level === "simple"),
    criterion: "Finished when the setup is over because it was gone through to its end (not put off for later) and the app itself is on the screen. The finer point: it's on the simple version (Drummer Mode)." },
  B3: { person: "B", job: 3, who: BOONE, needsAnswer: true,
    brief: "You're playing tonight. Where is it, and what time do you start?",
    answer: "The name or street address of tonight's venue, and the start time (not only the call time).",
    start: tonightStart((page, h) => h.persona("B")), check: tonightCheck,
    criterion: "Finished when the answer names tonight's place (its name or its address) and a time. The finer point: the start time is right, not the call time." },
  B4: { person: "B", job: 4, who: BOONE, needsAnswer: true,
    brief: "Somebody wants to know when you're busy. What do you still have coming up this month, tonight included? Say which days.",
    answer: "The day of every gig from today to the end of the month. If there are no more after tonight, saying so is right.",
    start: async (page, h) => { await h.persona("B"); const d = await data(h), t = await now(h); await keep(h, { month: monthName(t), gigs: d.gigs.filter(g => g.date >= t && g.date.slice(0, 7) === t.slice(0, 7) && g.status !== "cancelled").sort((a, b) => a.date.localeCompare(b.date)).map(g => ({ date: g.date, title: g.title, venue: (byId(d.venues, g.venueId) || {}).name })), today: t, later: d.gigs.filter(g => g.date.slice(0, 7) > t.slice(0, 7)).map(g => +g.date.slice(8)) }); },
    check: async (page, h, a) => {
      const T = await truth(h), txt = String(a || ""), ns = numbers(txt.replace(/(\d)(st|nd|rd|th)\b/gi, "$1 ").replace(/\$\s?[\d,.]+/g, " ").replace(/\d{1,2}:\d\d|\d{1,2}\s*[ap]\.?m/gi, " ")), named = T.gigs.filter(g => ns.includes(+g.date.slice(8)) || (g.date === T.today && /tonight|today/i.test(txt)));
      const all = named.length === T.gigs.length, counted = count(txt, T.gigs.length) || count(txt, T.gigs.length - 1), none = T.gigs.length === 1 && /\b(only|just|nothing|no more|that s it|thats it)\b/i.test(txt);
      return said(all || none || (counted && named.length >= T.gigs.length - 1), all || none, { truth: T.gigs, named: named.map(g => g.date) });
    },
    criterion: "Finished when the answer has the gigs from tonight to the end of this month and doesn't mix in next month's. One day missed still counts as finished if the number of gigs is right. The finer point: every day is named." },
  B5: { person: "B", job: 5, who: BOONE, needsAnswer: false,
    brief: "Last night's gig paid you in cash, in full. Get the app to know that.",
    start: lastNightStart("B"), check: lastNightCheck,
    criterion: "Finished when last night's gig counts as paid, for the whole amount. The finer point: it says cash." },
  B8: { person: "B", job: 8, who: BOONE, needsAnswer: false,
    brief: "The app has a Coach in it with career advice. You don't want it. Make it go away. Then change your mind and bring it back.",
    start: async (page, h) => { await h.persona("B"); await watch(page, `d => !!d.settings.coachOff || !!(d.settings.off && d.settings.off.coach)`); },
    check: async (page, h) => { const s = (await data(h)).settings, off = !!s.coachOff || !!(s.off && s.off.coach), was = await wasOff(h); return said(was && !off, null, { wasOff: was, offNow: off }); },
    criterion: "Finished when Coach was switched off at some point and is on again at the end." },
  C7: { person: "C", job: 7, who: JUNIPER, needsAnswer: false,
    brief: "Your gigs came in from your calendar, but the app says it's missing things about them. Deal with it until it stops saying your gigs need anything. What you know: the Soggy Paddle is a bar you play every Friday, they pay you $150 each time, and the bar is who hires you. Crooked Barrel is a winery, once a month, $300 each time, and the winery hires you. You always play alone. The rest you don't remember and you don't care.",
    start: async (page, h) => { await h.persona("C"); const d = await data(h); await keep(h, { paddle: d.gigs.filter(g => /soggy paddle/i.test(g.title)).map(g => g.id), barrel: d.gigs.filter(g => /crooked barrel/i.test(g.title)).map(g => g.id), n: d.gigs.length }); },
    check: async (page, h) => {
      const T = await truth(h), d = await data(h), t = await now(h), o = d.settings.off || {}, off = (...k) => k.some(x => o[x]);
      // What the app would still ask about: not filled in, not "stop asking", not switched off.
      const asks = g => { if (g.status === "cancelled" || g.later) return []; const s = g.skip || {}, past = g.date < t, m = []; if (g.needsInfo) m.push("details"); if (!g.clientId && !s.client && !off("client", "clients")) m.push("client"); if (past && g.status === "booked" && !+g.pay && !s.pay && !off("pay")) m.push("pay"); if (past && !g.venueId && !s.venue && !off("venue", "venues")) m.push("venue"); return m; };
      const left = d.gigs.filter(g => asks(g).length), kinds = {}; left.forEach(g => asks(g).forEach(k => kinds[k] = (kinds[k] || 0) + 1));
      const right = (ids, pay, name) => { const gs = ids.map(i => byId(d.gigs, i)).filter(Boolean); return { gigs: gs.length, pay: gs.filter(g => +g.pay === pay).length, client: gs.filter(g => plain((byId(d.clients, g.clientId) || {}).name).includes(name)).length }; };
      const a = right(T.paddle, 150, "soggy paddle"), b = right(T.barrel, 300, "crooked barrel"), ok = (x, ids) => x.gigs === ids.length && x.pay === x.gigs && x.client === x.gigs;
      return said(!left.length && d.gigs.length > 0, ok(a, T.paddle) && ok(b, T.barrel), { gigsBefore: T.n, gigsNow: d.gigs.length, stillAsking: left.length, about: kinds, setAside: d.gigs.filter(g => g.later).length, soggyPaddle: a, crookedBarrel: b });
    },
    criterion: "Finished when the app has nothing left to ask about any gig: each one is filled in, or marked as something they don't want to be asked about. The six calendar events still waiting on \"gig or not?\" don't count against them. The finer point: every Soggy Paddle gig pays $150 with the bar as the client, and every Crooked Barrel gig pays $300 with the winery as the client." },
  C8: { person: "C", job: 8, who: JUNIPER, needsAnswer: false,
    brief: "The app keeps wanting to know who the client is for your gigs. You don't care to keep track of that. Make it stop asking. Then change your mind and have it ask again.",
    // "Not asking" = there are gigs without a client, and every one of them is skipped, or clients are switched off.
    start: async (page, h) => { await h.persona("C"); await watch(page, `d => { const o = d.settings.off || {}; if (o.clients || o.client) return true; const l = d.gigs.filter(g => g.status !== "cancelled" && !g.clientId); return l.length > 0 && l.every(g => (g.skip || {}).client); }`); },
    check: async (page, h) => { const d = await data(h), o = d.settings.off || {}, l = d.gigs.filter(g => g.status !== "cancelled" && !g.later && !g.clientId), asking = l.filter(g => !(g.skip || {}).client).length, was = await wasOff(h); return said(was && !o.clients && !o.client && asking > 0, null, { wasOff: was, switchedOffNow: !!(o.clients || o.client), gigsItAsksAbout: asking }); },
    criterion: "Finished when the app stopped asking who the client is for all of these gigs at some point, and asks again at the end." },
  C10: { person: "C", job: 10, who: JUNIPER, needsAnswer: true,
    brief: "Did this month beat last month?",
    answer: "Either a comparison by number of gigs, or a clear statement that no money is recorded, so dollars can't be compared. Not a dollar comparison ($0 against $0 counts only if they say it's because nothing is filled in).",
    start: async (page, h) => { await h.persona("C"); await keep(h, monthWays(await data(h), await now(h))); },
    check: async (page, h, a) => {
      const T = await truth(h), txt = String(a || ""), blank = /(\bno\b|\bnot\b|n['’]t|\bnone\b|\bnothing\b|\bwithout\b|\bblank\b|\bmissing\b|\bzero\b|\$0\b)[^.!?]{0,70}\b(pay|paid|money|dollars?|amounts?|earn\w*|income|record\w*|enter\w*|fill\w*|track\w*)\b/i.test(txt) || /\b(pay|money|dollars?|amounts?|earnings|income)\b[^.!?]{0,40}(\bno\b|\bnot\b|n['’]t|\bblank\b|\bmissing\b|\bzero\b|\$0\b)/i.test(txt);
      const money = (txt.match(/\$\s?[\d,.]+/g) || []).some(x => numbers(x)[0] > 0), ways = [["gigsPlayed"], ["gigsBefore"], ["gigsAll"]].map(([k]) => [T.now[k], T.was[k]]);
      const counts = /gig|show|date|time|played/i.test(txt) && [...ways, [T.now.gigsAll, T.was.gigsPlayed]].some(([x, y]) => count(txt, x) && count(txt, y)), v = verdict(txt, T.names), dirs = new Set(ways.map(([x, y]) => Math.sign(x - y)));
      return said(!money && (blank || counts), counts ? v == null || dirs.has(v) : null, { truth: { months: T.names, gigsPlayedSoFar: ways[0], gigsInTheWholeMonth: ways[2], moneyRecorded: 0 }, saidNoMoney: blank, comparedGigs: counts, saidDollars: money, verdict: v });
    },
    criterion: "Finished when they compared the months by number of gigs with the right numbers, or said clearly that no money is recorded so dollars can't be compared. A dollar comparison, or giving up, is not finished." },
  D2: { person: "D", job: 2, who: MARLOWE, needsAnswer: false,
    brief: "Priya from Alder & Vine just texted: \"Any chance you and Tess could play here this Saturday, 6 to 9? $700 for the two of you.\" You said yes. It's a Paper Lanterns gig, just the duo. Put it in the app.",
    start: textedStart((page, h) => h.persona("D")), check: textedCheck("18:00", "21:00", 700, "alder and vine", "b_pl"),
    criterion: "Finished when there's a new gig this Saturday, starting at 6 in the evening, paying $700. The finer point: it ends at 9, it's for Alder & Vine, and The Paper Lanterns are playing." },
  D5: { person: "D", job: 5, who: MARLOWE, needsAnswer: false,
    brief: "Last night's gig paid you in cash, in full. Get the app to know that.",
    start: lastNightStart("D"), check: lastNightCheck,
    criterion: "Finished when last night's gig counts as paid, for the whole amount. The finer point: it says cash." },
  D6: { person: "D", job: 6, who: MARLOWE, needsAnswer: true,
    brief: "Who owes you money, and how much? Then nudge the one who's most overdue: get a message to them ready to send.",
    answer: "The total owed, or each one with their amount; and who was nudged. The most overdue is the invoice whose due date passed first.",
    start: async (page, h) => {
      await h.persona("D"); const d = await data(h), t = await now(h), l = d.gigs.map(g => ({ g, o: owes(g, t) })).filter(x => x.o > 0).map(({ g, o }) => ({ client: byId(d.clients, g.clientId).name, clientId: g.clientId, owes: o, played: g.date, due: g.invoice && g.invoice.sentAt ? addDays(g.invoice.sentAt, (+g.invoice.terms || 0) + (+g.extra || 0)) : null })).sort((a, b) => a.played.localeCompare(b.played));
      const late = l.filter(x => x.due && x.due < t).sort((a, b) => a.due.localeCompare(b.due))[0]; await keep(h, { owing: l, total: sum(l.map(x => x.owes)), late: late.clientId, lateName: late.client });
    },
    check: async (page, h, a) => {
      const T = await truth(h), d = await data(h), c = byId(d.clients, T.late), sent = await wroteTo(h, c.contacts), ns = numbers(a), core = n => plain(n).replace(/^the /, ""), named = T.owing.filter(x => has(a, [core(x.client), core(x.client).split(" ").slice(0, 2).join(" "), ...byId(d.clients, x.clientId).contacts.map(k => k.name)]));
      const total = near(ns, T.total), each = T.owing.filter(x => near(ns, x.owes)).length;
      // Said who (most of them, or at least the late one with the total) and a message to the right one is ready.
      return said(sent && named.length > 0 && (total || each > 0), total || each === T.owing.length, { truth: { owing: T.owing.map(x => [x.client, x.owes, x.due]), total: T.total, mostOverdue: T.lateName }, messageReadyForThem: sent, named: named.map(x => x.client), totalRight: total, amountsRight: each });
    },
    criterion: "Finished when a message to the most overdue client was opened in Messages or Mail (sending it isn't needed) and the answer says who owes money and how much. The finer point: the total is right, or every client's amount is." },
  D9: { person: "D", job: 9, who: MARLOWE, needsAnswer: false,
    brief: "Some of the people who used to hire you a lot have gone quiet. Pick someone you haven't played for in a long while and get in touch about playing there again.",
    start: async (page, h) => {
      await h.persona("D"); const d = await data(h), t = await now(h);
      const l = d.clients.map(c => { const gs = d.gigs.filter(g => g.clientId === c.id && g.status !== "cancelled"), past = gs.filter(g => g.date < t).map(g => g.date).sort(); return { id: c.id, name: c.name, n: past.length, last: past[past.length - 1] || "", ahead: gs.some(g => g.date >= t), reached: c.reached || "" }; });
      await keep(h, { today: t, quiet: l.filter(x => x.last && !x.ahead && x.last < addDays(t, -60)).sort((a, b) => a.last.localeCompare(b.last)) });
    },
    check: async (page, h) => {
      const T = await truth(h), d = await data(h), out = [];
      for (const q of T.quiet) { const c = byId(d.clients, q.id); if (!c) continue; const wrote = await wroteTo(h, c.contacts), noted = !!c.reached && c.reached !== q.reached && c.reached >= T.today; if (wrote || noted) out.push({ client: c.name, lastPlayed: q.last, gigs: q.n, messageReady: wrote, notedInTheApp: noted }); }
      // Exact: a message is ready for one of the regulars who went quiet (five gigs or more), longest first.
      const best = T.quiet.filter(q => q.n >= 5)[0]; return said(out.length, out.some(x => x.client === best.name && x.messageReady), { followedUp: out, longestQuietRegular: best.name, quiet: T.quiet.map(q => [q.name, q.last, q.n]) });
    },
    criterion: "Finished when they opened a message to a client with nothing booked and no gig in the last two months, or marked in the app that they got in touch with one. The finer point: a message was opened to the regular who has been quiet the longest." },
  D10: { person: "D", job: 10, who: MARLOWE, needsAnswer: true,
    brief: "Did this month beat last month, money-wise? By how much, roughly?",
    answer: "Yes, this month is ahead, with a number for each month or the difference between them.",
    start: async (page, h) => { await h.persona("D"); await keep(h, monthWays(await data(h), await now(h))); },
    check: async (page, h, a) => {
      const T = await truth(h), v = verdict(a, T.names), ns = numbers(a), ks = ["came", "takeHome", "gigPay", "takeHomeBefore", "gigPayBefore", "takeHomeAll", "gigPayAll"], ways = ks.map(k => [k, T.now[k], T.was[k]]), up = ways.every(([, x, y]) => x > y);
      // Tips the app guesses, or costs taken off, move these a little: within 5% is the same number.
      const about = n => ns.some(x => Math.abs(x - n) <= Math.max(1, n * 0.05)), fit = ways.filter(([, x, y]) => (about(x) && about(y)) || about(x - y));
      return said((up ? v === 1 : v === -1 || v === 1) || (v == null && fit.length > 0), fit.length > 0, { truth: { months: T.names, ways: Object.fromEntries(ways.map(([k, x, y]) => [k, [x, y]])) }, verdict: v, numbersFit: fit.map(x => x[0]) });
    },
    criterion: "Finished when they say this month is ahead of last month. The finer point: they give both months' numbers (or the difference), and those match what came in, the take-home or the gig pay." },
};
