// For whoever runs the tests, never for a tester: opens a session and prints the filled-in instructions for it.
// node tools/judge/open.mjs <copy letter> <pair> [--json]   → --json prints { session, prompt }
import { readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
const here = dirname(fileURLToPath(import.meta.url)), [copy, pair] = process.argv.slice(2), port = process.env.JUDGE_PORT || 4777;
const o = await (await fetch(`http://127.0.0.1:${port}/open`, { method: "POST", body: JSON.stringify({ copy, pair }) })).json();
if (o.error) { console.error(o.error); process.exit(1); }
const remote = `${port === 4777 ? "" : `JUDGE_PORT=${port} `}node ${join(here, "remote.mjs")}`;
const fill = { WHO: o.who, JOB: o.brief, SESSION: o.session, REMOTE: remote };
const prompt = readFileSync(join(here, "TESTER.md"), "utf8").replace(/\{\{(\w+)\}\}/g, (m, k) => fill[k] ?? m);
console.log(process.argv.includes("--json") ? JSON.stringify({ session: o.session, copy, pair, prompt }) : prompt);
