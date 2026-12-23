// The test phone's service. node tools/judge/server.mjs --port 4777 --runs <dir> --copies <copies.json>
// Each session is one person doing one job on one built copy. The phone counts everything; the tester only looks and taps.
import { createServer } from "node:http";
import { appendFileSync, existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";
import { aim, eyes } from "./eyes.mjs";
import { getBrowser, openPhone, serve, sleep, stopBrowser } from "./phone.mjs";

const here = dirname(fileURLToPath(import.meta.url)), arg = (k, d) => { const i = process.argv.indexOf("--" + k); return i > 0 ? process.argv[i + 1] : d; };
const PORT = +arg("port", 4777), RUNS = resolve(arg("runs", "judge-runs")), COPIES = resolve(arg("copies", "copies.json")), MAXC = +arg("max", 70), MAXM = +arg("minutes", 12);
mkdirSync(RUNS, { recursive: true });
const jobsFile = arg("jobs", existsSync(join(here, "jobs.mjs")) ? join(here, "jobs.mjs") : join(here, "jobs.sample.mjs"));
const { PAIRS } = await import(pathToFileURL(resolve(jobsFile)).href);

const sites = new Map(), sessions = new Map();   // letter → { url, v }; id → session
async function site(letter) {
  if (sites.has(letter)) return sites.get(letter);
  const c = JSON.parse(readFileSync(COPIES, "utf8"))[letter]; if (!c) throw new Error(`No copy called ${letter} in ${COPIES}`);
  const p = serve(c.dist, c.v).then(s => ({ ...s, v: c.v })); sites.set(letter, p); p.catch(() => sites.delete(letter)); return p;
}
const words = s => (String(s).match(/[\p{L}\p{N}][\p{L}\p{N}'’.,:%-]*/gu) || []).length;
const visWords = st => st.lines.reduce((a, l) => a + words(l.words), 0);

// ---- looking ----
const see = s => s.ph.page.evaluate(eyes);
const face = st => JSON.stringify([st.sig, st.kind, st.lines.map(l => l.text)]);
// Wait until the screen has stopped changing (slides, pop-ups coming up), a second and a half at most.
async function settle(s, first = 260) {
  await sleep(first); let was = null, st = null;
  for (let i = 0; i < 9; i++) { try { st = await see(s); } catch (e) { was = null; await sleep(200); if (i > 6) throw e; await s.ph.ready().catch(() => {}); continue; } const f = face(st) + st.y; if (f === was) break; was = f; await sleep(130); }
  return st;
}
const REMOTE_NOTE = { "pop-up": "A pop-up is open", "pick list": "A list to pick from is open", question: "The app is asking a question", "full screen": "A full-screen page is open, over everything" };
function print(st, shot) {
  const L = [], n = i => String(i + 1).padStart(2) + "  ";
  if (st.layer) L.push(`(${REMOTE_NOTE[st.kind]}: “${st.layer}”. You see only this.)`);
  if (st.typing) L.push("(The keyboard is up, over the bottom of the screen. “enter” presses its return key, “hide” puts it away.)");
  if (st.less) L.push("   ^ more above");
  // Short things side by side on the screen (switch bars, the taskbar, days on a calendar) share a line, so it reads the way it looks.
  let bar = false, last = null; const short = l => l.text.length <= 22 && !l.note;
  st.lines.forEach((l, i) => {
    if (l.end && !bar) { if (st.more) L.push("   v more below"); L.push("   ---- always at the bottom of the screen ----"); bar = true; last = null; }
    if (last && short(l) && short(last) && l.d === last.d && Math.abs(l.y - last.y) < Math.min(l.h, last.h) / 2 && L[L.length - 1].length + l.text.length < 110) L[L.length - 1] += `    ${i + 1}  ${l.text}`;
    else L.push(n(i) + "   ".repeat(l.d) + (l.note ? "(a note over the page) " : "") + l.text);
    last = l;
  });
  if (st.more && !bar) L.push("   v more below");
  if (st.peek) L.push(`   (the edge of another card shows at the ${st.peek})`);
  if (!st.lines.length) L.push("(nothing to read on the screen)");
  if (shot) L.push("Screenshot: " + shot);
  return L.join("\n");
}
async function shoot(s) { const f = join(RUNS, s.id, String(++s.shotN).padStart(3, "0") + ".png"); try { await s.ph.page.screenshot({ path: f }); s.shots.push(f); return f; } catch (e) { return ""; } }
// What the tester has been shown: each screen's words count once, however often they see it; scrolling or changing a line adds only the new lines.
function showed(s, st) {
  s.last = st; s.sigs.add(st.sig); let m = s.read.get(st.sig); if (!m) s.read.set(st.sig, m = new Set());
  st.lines.forEach(l => { const w = l.words.trim(); if (w && !m.has(w)) { m.add(w); s.words += words(w); } });
}
async function show(s, st, head = "") { showed(s, st); await s.ph.page.evaluate(() => { window.__shown = window.__eyes; }).catch(() => {}); return (head ? head + "\n\n" : "") + print(st, await shoot(s)); }

const HAND = o => {
  const q = t => t ? `“${t.length > 400 ? t.slice(0, 400) + "…" : t}”` : "", to = o.to ? " to " + o.to : "";
  return { sms: `Your phone opens Messages, a new text${to || " with no number filled in"}${o.text ? ", with the words filled in: " + q(o.text) : ", empty"}. (You send it, and come back to the app.)`, mail: `Your phone opens Mail, a new email${to || " with no address filled in"}${o.subject ? ", subject " + q(o.subject) : ""}${o.text ? ", saying: " + q(o.text) : ""}. (You send it, and come back to the app.)`, call: `Your phone offers to call ${o.to}. (You're back in the app.)`, maps: "Your phone opens Maps with directions. (You're back in the app.)", share: `Your phone's share sheet opens${o.files && o.files.length ? " with " + o.files.join(", ") : ""}${o.text ? ": " + q(o.text) : ""}. (You send it on, and come back to the app.)`, copy: "Copied: " + q(o.text), file: `Your phone saves a file: ${o.text}`, print: "Your phone opens its print page. (You're back in the app.)", "asks for a file": "Your phone asks you to pick a file or photo. You don't have one, so you close that.", link: `Your phone opens a web page: ${o.url}. (You're back in the app.)` }[o.kind] || `Your phone opens: ${o.kind}`;
};
function whatChanged(a, b, handed, i = -1) {
  const h = handed.map(HAND); let c = "";
  const name = st => st.page || "another page";
  if (a.layer !== b.layer || a.kind !== b.kind) {
    if (b.layer && !a.layer) c = `${REMOTE_NOTE[b.kind]}: ${b.layer}`;
    else if (!b.layer) c = `the ${a.kind === "question" ? "question" : a.kind === "full screen" ? "full-screen page" : a.kind} closed; you're on the page: ${name(b)}`;
    else c = `${b.kind === "full screen" ? "the screen now says" : b.kind === "question" ? "the app asks" : "you now see the " + b.kind}: ${b.layer}`;
  } else if (a.where !== b.where || a.page !== b.page) c = `the page changed to: ${name(b)}`;
  else if (face(a) !== face(b)) {
    const old = new Set(a.lines.map(l => l.text)), nw = b.lines.map((l, j) => ({ ...l, j })).filter(l => !old.has(l.text)).sort((x, y) => i < 0 ? 0 : Math.abs(x.j - i) - Math.abs(y.j - i)), note = nw.find(l => l.note);
    c = b.typing && !a.typing ? "the cursor is in the box" : note ? `a note shows: ${note.text}` : nw.length ? `something on the screen changed: ${nw.slice(0, 2).map(l => l.text).join("  /  ").slice(0, 200)}` : "something went away";
  } else if (Math.abs(a.y - b.y) > 20) c = "the page moved";
  if (b.typing && !a.typing && !/cursor/.test(c)) c += (c ? "; " : "") + "the cursor is in the box";
  return [...h, c].filter(Boolean).join("\n") || "nothing changed";
}

// ---- ending ----
const strip = p => ({ who: p.who, brief: p.brief, needsAnswer: !!p.needsAnswer });
async function finish(s, how, why = "") {
  if (s.result) return s.result; clearTimeout(s.timer); s.result = {};
  let check = null; try { check = await Promise.race([s.pair.check(s.ph.page, s.ph.h, s.answer), sleep(15000).then(() => { throw new Error("the check took too long"); })]); } catch (e) { check = { finished: null, exact: null, detail: "The check itself failed: " + String(e.message || e).split("\n")[0] }; }
  const app = await s.ph.h.appOutbox().catch(() => []);
  s.result = {
    copy: s.copy, pair: s.pairId, person: s.pair.person, job: s.pair.job, finished: how === "done" ? check.finished : false, exact: check.exact ?? null, detail: (how === "done" ? "" : why + " / the check says: ") + (check.detail || ""), ended: how, why, check,
    answer: s.answer || "", taps: s.taps, typed: { commands: s.typedN, chars: s.typedC }, scrolls: s.scrolls, commands: s.commands, screens: s.sigs.size, words: s.words, nothingChanged: s.nothing,
    outbox: { phone: s.ph.log.handed, app }, errors: s.ph.log.errors, blockedRequests: s.ph.log.blocked, seconds: Math.round((Date.now() - s.t0) / 1000), says: s.says, log: s.logFile, shots: s.shots,
  };
  writeFileSync(join(RUNS, s.id + ".result.json"), JSON.stringify(s.result, null, 2)); await s.ph.close(); return s.result;
}

async function open({ copy, pair }) {
  const p = PAIRS[pair]; if (!p) throw new Error(`No pair called ${pair}. There are: ${Object.keys(PAIRS).join(", ")}`);
  const st = await site(copy), id = Array.from({ length: 5 }, () => "abcdefghjkmnpqrstuvwxyz23456789"[Math.floor(Math.random() * 31)]).join("");
  mkdirSync(join(RUNS, id), { recursive: true });
  const ph = await openPhone(st, st.v);
  try { await p.start(ph.page, ph.h); } catch (e) { await ph.close(); throw new Error(`${pair}.start failed: ${e.message}`); }
  const s = { id, copy, pairId: pair, pair: p, ph, line: Promise.resolve(), t0: Date.now(), logFile: join(RUNS, id + ".jsonl"), taps: 0, typedN: 0, typedC: 0, scrolls: 0, commands: 0, nothing: 0, words: 0, sigs: new Set(), read: new Map(), shots: [], shotN: 0, says: [], answer: "", last: null, result: null };
  s.last = await settle(s, 400); sessions.set(id, s);
  s.timer = setTimeout(() => { s.line = s.line.then(() => finish(s, "time", `Not finished: ran out of time (${MAXM} minutes)`)).catch(() => {}); }, MAXM * 60000);
  return { session: id, copy, pair, ...strip(p) };
}

const HELP = "Commands: look · tap <n> · type <n> <words> · clear <n> · set <n> <YYYY-MM-DD or HH:MM> · enter · hide · swipe <n> left|right · scroll down|up · say <words> · answer <words> · done · giveup <why>";
async function run(s, cmd, args) {
  const rest = args.join(" "), n = parseInt(args[0], 10) - 1, line = s.last && s.last.lines[n], page = s.ph.page;
  if (cmd === "say") { s.says.push(rest); return "Noted."; }
  if (cmd === "answer") { if (!rest.trim()) return "Say your answer after the word answer."; s.answer = rest; return `Your answer is: ${rest}\nSay "done" when you're finished.`; }
  if (cmd === "done") { if (s.pair.needsAnswer && !s.answer) return 'The job asks a question. Give your answer first: answer <words>. Then "done".'; await finish(s, "done"); return "That's the end. Thank you. Write your report now."; }
  if (cmd === "giveup") { await finish(s, "giveup", "Gave up: " + (rest || "no reason given")); return "That's the end. Thank you. Write your report now."; }
  if (cmd === "look") return show(s, await settle(s, 0));
  if (cmd === "scroll") {
    if (!/^(up|down)$/.test(args[0])) return "scroll up or scroll down";
    const a = await see(s), top = a.area.top + (a.layer ? 70 : 40), bottom = Math.min(a.area.bottom, a.H - (a.lines.some(l => l.end) ? 130 : 24)), d = Math.min(a.H * .6, bottom - top), up = args[0] === "up"; s.scrolls++;
    // Start on something that isn't a sideways strip or a text box, a bit off the middle like a thumb.
    const x = a.W * .56, y0 = up ? top + 4 : bottom - 4, y1 = up ? y0 + d : y0 - d; await s.ph.drag(x, y0, x, y1, 12, 14, true);
    const b = await settle(s, 350); return show(s, b, Math.abs(a.y - b.y) < 4 && face(a) === face(b) ? "It doesn't scroll any further that way." : a.layer !== b.layer ? whatChanged(a, b, []) : "");
  }
  if (cmd === "enter" || cmd === "hide") {
    const a = await see(s), h0 = s.ph.log.handed.length; if (!a.typing) return "The keyboard isn't up."; s.typedN++;
    if (cmd === "enter") await page.keyboard.press("Enter"); else await page.evaluate(() => document.activeElement && document.activeElement.blur());
    const b = await settle(s); return show(s, b, whatChanged(a, b, s.ph.log.handed.slice(h0)));
  }
  if (!["tap", "type", "clear", "set", "swipe"].includes(cmd)) return `There's no command "${cmd}".\n${HELP}`;
  if (!line) return `There's no line ${args[0] || "(no number given)"} on the screen. Numbers go from 1 to ${s.last ? s.last.lines.length : 0}. Say "look" to see them again.`;
  // The screen may have moved since the last look (a note that went away): the very same thing, wherever it is now.
  const a = await see(s); let i = await page.evaluate(n => { const e = (window.__shown || [])[n]; return e && e.isConnected ? window.__eyes.indexOf(e) : -1; }, n);
  if (i < 0) { const nth = s.last.lines.slice(0, n).filter(l => l.text === line.text).length; i = a.lines.map((l, j) => l.text === line.text ? j : -1).filter(j => j >= 0)[nth] ?? -1; }
  if (i < 0) return show(s, a, `Line ${args[0]} isn't on the screen any more. Here's what is.`);
  const at = await page.evaluate(aim, i), h0 = s.ph.log.handed.length; if (!at) return show(s, a, `You can't get a finger on line ${args[0]}: something is in the way, or it's nearly off the screen.`);
  const boxy = /^(INPUT|TEXTAREA)$/.test(at.tag) && !/^(checkbox|radio|button|submit|file)$/.test(at.type), dated = /^(date|time|month|datetime-local)$/.test(at.type);
  if (cmd === "tap") {
    s.taps++; const inBox = await page.evaluate(i => document.activeElement === window.__eyes[i], i); await s.ph.tap(at.x, at.y); const b = await settle(s);
    const c = whatChanged(a, b, s.ph.log.handed.slice(h0), i), same = c === "nothing changed"; if (same && !dated && !inBox) s.nothing++;
    return show(s, b, dated ? `That's a ${at.type} box: your phone's ${at.type} wheel comes up. Use "set ${n + 1} ${at.type === "time" ? "HH:MM" : "YYYY-MM-DD"}" to turn it.` : same && inBox ? "you're already typing in that box" : c);
  }
  if (cmd === "swipe") {
    if (!/^(left|right)$/.test(args[1])) return "swipe <n> left or swipe <n> right"; s.taps++;
    const w = at.right - at.left, l = at.left + w * .15, r = at.right - w * .15, from = args[1] === "left" ? r : l, to = args[1] === "left" ? Math.min(l, r - 120) : Math.max(r, l + 120);
    await s.ph.drag(from, at.y, Math.max(4, Math.min(a.W - 4, to)), at.y, 10, 12); const b = await settle(s, 420), c = whatChanged(a, b, s.ph.log.handed.slice(h0), i); if (c === "nothing changed") s.nothing++; return show(s, b, c);
  }
  if (cmd === "set") {
    if (!dated) return at.tag === "SELECT" ? "That's a list to pick from: tap it." : 'That isn\'t a date or time box. Use "type".';
    let v = args.slice(1).join(" ").trim(); if (at.type === "time") { const m = /^(\d{1,2}):(\d{2})\s*([ap])?/i.exec(v); if (!m) return "Give the time as HH:MM (24-hour), like 19:30"; v = String((+m[1] % (m[3] ? 12 : 24)) + (m[3] && /p/i.test(m[3]) ? 12 : 0)).padStart(2, "0") + ":" + m[2]; } else if (!/^\d{4}-\d{2}(-\d{2})?$/.test(v)) return "Give the date as YYYY-MM-DD";
    s.taps++; await page.evaluate(([i, v]) => { const e = window.__eyes[i]; e.focus(); Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, "value").set.call(e, v); e.dispatchEvent(new Event("input", { bubbles: true })); e.dispatchEvent(new Event("change", { bubbles: true })); if (e.isConnected) e.blur(); }, [i, v]);
    const b = await settle(s); return show(s, b, whatChanged(a, b, s.ph.log.handed.slice(h0), i));
  }
  // type and clear
  if (dated) return `That's a ${at.type} box: use set ${n + 1} ${at.type === "time" ? "HH:MM" : "YYYY-MM-DD"}`; if (!boxy) return "You can't type there: it isn't a text box.";
  const text = args.slice(1).join(" "); if (cmd === "type" && !text) return "Say what to type: type <n> <words>";
  s.typedN++; if (cmd === "type") s.typedC += text.length;
  if (!await page.evaluate(i => document.activeElement === window.__eyes[i], i)) { await s.ph.tap(at.x, at.y); await sleep(200); }
  if (!await page.evaluate(() => { const e = document.activeElement; return e && e.matches("input,textarea"); })) return show(s, await settle(s), "The keyboard didn't come up.");
  if (cmd === "clear") { await page.keyboard.press("Control+A"); await page.keyboard.press("Backspace"); }
  else { await page.keyboard.press("Control+End"); await page.keyboard.press("End"); await page.keyboard.type(text, { delay: 4 }); }
  const b = await settle(s, 150), box = b.lines.find(l => / {2}\(you're typing here\)$/.test(l.text));
  return show(s, b, cmd === "clear" ? "The box is empty now." : box ? `The box now reads: ${box.text.replace(/ {2}\(you're typing here\)$/, "")}` : whatChanged(a, b, []));
}
async function doCmd({ session, cmd, args = [] }) {
  const s = sessions.get(session); if (!s) return { text: `There's no session called ${session}.`, ended: true };
  const job = s.line.then(async () => {
    if (s.result) return { text: "This session is over. Write your report now.", ended: true };
    const before = s.last, free = ["say", "answer", "done", "giveup"].includes(cmd); if (!free) s.commands++;
    const h0 = s.ph.log.handed.length, e0 = s.ph.log.errors.length; let text;
    try { text = await run(s, cmd, args.map(String)); } catch (e) { text = "The phone didn't answer to that. Say \"look\" and try again."; s.ph.log.errors.push(`the test phone, ${cmd} ${args.join(" ")}: ${String(e.message || e).split("\n")[0]}`); }
    appendFileSync(s.logFile, JSON.stringify({ at: new Date().toISOString(), t: Math.round((Date.now() - s.t0) / 1000), cmd, args, on: before && before.lines[parseInt(args[0], 10) - 1] && /^(tap|type|clear|set|swipe)$/.test(cmd) ? before.lines[parseInt(args[0], 10) - 1].text : undefined, before: before && before.sig, after: s.last && s.last.sig, words: s.last ? visWords(s.last) : 0, said: text.split("\n\n")[0].slice(0, 400), shot: free ? undefined : s.shots[s.shots.length - 1], handed: s.ph.log.handed.slice(h0), errors: s.ph.log.errors.slice(e0) }) + "\n");
    if (!s.result && s.commands >= MAXC) { await finish(s, "cap", `Not finished: used all ${MAXC} commands`); text += "\n\nThat's as long as this session lasts. It's over. Write your report now."; }
    else if (!s.result && s.commands === MAXC - 10) text += "\n\n(10 commands left.)";
    return { text, ended: !!s.result };
  });
  s.line = job.catch(() => {}); return job;
}

const server = createServer(async (req, res) => {
  let body = ""; for await (const c of req) body += c;
  const send = (code, o) => { res.writeHead(code, { "content-type": "application/json" }); res.end(JSON.stringify(o)); };
  try {
    const b = body ? JSON.parse(body) : {};
    if (req.url === "/open") return send(200, await open(b));
    if (req.url === "/do") return send(200, await doCmd(b));
    if (req.url === "/close") { const s = sessions.get(b.session); if (!s) return send(404, { error: "no such session" }); await s.line; await finish(s, "closed", "Not finished: the session was closed"); return send(200, s.result); }
    if (req.url === "/status") return send(200, { ok: true, runs: RUNS, jobs: jobsFile, pairs: Object.keys(PAIRS), copies: [...sites.keys()], sessions: [...sessions.values()].map(s => ({ session: s.id, copy: s.copy, pair: s.pairId, commands: s.commands, seconds: Math.round((Date.now() - s.t0) / 1000), ended: s.result ? s.result.ended : "" })) });
    send(404, { error: "POST /open, /do, /close or GET /status" });
  } catch (e) { send(500, { error: String(e.message || e) }); }
});
process.on("unhandledRejection", e => console.error("unhandled:", e && e.message || e));
for (const k of ["SIGINT", "SIGTERM"]) process.on(k, async () => { await stopBrowser(); process.exit(0); });
await getBrowser();
server.listen(PORT, "127.0.0.1", () => console.log(`The test phone is ready on ${PORT}. Runs: ${RUNS}. Jobs: ${jobsFile} (${Object.keys(PAIRS).length} pairs)`));
