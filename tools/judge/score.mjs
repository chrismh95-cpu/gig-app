// node tools/judge/score.mjs <runs dir> [--json]   Every copy and pair, runs averaged (lowest to highest in brackets when they differ).
import { readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";
const dir = process.argv[2]; if (!dir) { console.error("score.mjs <runs dir> [--json]"); process.exit(1); }
const runs = readdirSync(dir).filter(f => f.endsWith(".result.json")).map(f => JSON.parse(readFileSync(join(dir, f), "utf8"))).filter(r => r.ended !== "closed");
const M = { taps: r => r.taps, typed: r => r.typed.chars, screens: r => r.screens, words: r => r.words, nothing: r => r.nothingChanged, scrolls: r => r.scrolls, seconds: r => r.seconds };
const mean = a => a.reduce((x, y) => x + y, 0) / a.length, round = n => Math.round(n * 10) / 10;
const stat = (l, f) => { const v = l.map(f); return { mean: round(mean(v)), min: Math.min(...v), max: Math.max(...v) }; };
const group = (l, key) => l.reduce((m, r) => ((m[key(r)] ||= []).push(r), m), {});
const order = (a, b) => a.localeCompare(b, "en", { numeric: true });
// finished: true counts as yes; null = the check couldn't tell (a referee reads the log against the pair's criterion).
const line = l => ({ runs: l.length, finished: l.filter(r => r.finished === true).length, unsure: l.filter(r => r.finished == null).length, exact: l.filter(r => r.exact === true).length, exactOf: l.filter(r => r.exact != null).length, ...Object.fromEntries(Object.entries(M).map(([k, f]) => [k, stat(l, f)])), errors: l.reduce((a, r) => a + r.errors.length, 0), blocked: l.reduce((a, r) => a + r.blockedRequests.length, 0) });
const out = { pairs: [], totals: [] };
for (const [copy, l] of Object.entries(group(runs, r => r.copy)).sort((a, b) => order(a[0], b[0]))) {
  const pairs = Object.entries(group(l, r => r.pair)).sort((a, b) => order(a[0], b[0])).map(([pair, p]) => ({ copy, pair, ...line(p), notes: p.filter(r => r.finished !== true || r.exact === false).map(r => r.detail) }));
  out.pairs.push(...pairs);
  // Totals add up the average of each pair, so a pair that ran twice doesn't count twice.
  const sum = k => round(pairs.reduce((a, p) => a + p[k].mean, 0));
  out.totals.push({ copy, pairs: pairs.length, runs: l.length, finishedShare: round(pairs.reduce((a, p) => a + p.finished / p.runs, 0)), ...Object.fromEntries(Object.keys(M).map(k => [k, sum(k)])), errors: pairs.reduce((a, p) => a + p.errors, 0), blocked: pairs.reduce((a, p) => a + p.blocked, 0) });
}
if (process.argv.includes("--json")) { console.log(JSON.stringify(out, null, 2)); process.exit(0); }
const s = x => x.min === x.max ? `${x.mean}` : `${x.mean} (${x.min}-${x.max})`;
console.log("| Copy | Pair | Runs | Finished | Exact | Taps | Typed | Screens | Words | Nothing changed | Seconds | Errors |\n|---|---|---|---|---|---|---|---|---|---|---|---|");
out.pairs.forEach(p => console.log(`| ${p.copy} | ${p.pair} | ${p.runs} | ${p.finished}/${p.runs}${p.unsure ? ` (${p.unsure} to referee)` : ""} | ${p.exactOf ? `${p.exact}/${p.exactOf}` : "-"} | ${s(p.taps)} | ${s(p.typed)} | ${s(p.screens)} | ${s(p.words)} | ${s(p.nothing)} | ${s(p.seconds)} | ${p.errors + p.blocked || "-"} |`));
console.log("\nTotals (the average of each pair, added up)\n\n| Copy | Pairs | Runs | Finished | Taps | Typed | Screens | Words | Nothing changed | Seconds | Errors | Blocked requests |\n|---|---|---|---|---|---|---|---|---|---|---|---|");
out.totals.forEach(t => console.log(`| ${t.copy} | ${t.pairs} | ${t.runs} | ${t.finishedShare} of ${t.pairs} | ${t.taps} | ${t.typed} | ${t.screens} | ${t.words} | ${t.nothing} | ${t.seconds} | ${t.errors} | ${t.blocked} |`));
const bad = out.pairs.filter(p => p.notes.length); if (bad.length) console.log("\nNot finished, or not exact\n\n" + bad.map(p => p.notes.map(n => `- ${p.copy} ${p.pair}: ${n}`).join("\n")).join("\n"));
