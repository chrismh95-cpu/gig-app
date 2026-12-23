// npm run names: every script part shares one set of names. A second function with the same name silently replaces
// the first; a second const stops the app from opening. This fails on either, and on a part that doesn't parse.
import { readFileSync, readdirSync } from "node:fs";
import vm from "node:vm";
const order = JSON.parse(readFileSync("src/app/order.json", "utf8"));
const rivals = readdirSync("src/rivals", { recursive: true }).map(f => "rivals/" + String(f).replaceAll("\\", "/")).filter(f => f.endsWith(".js")).sort();
const files = [...order.slice(0, -1), ...rivals, order[order.length - 1]];
const KNOWN = new Set(["impShown"]);   // defined twice in screens/more/import.js since before the split (the second wins)
const seen = new Map(), bad = [];
const note = (name, file, kind) => {
  const was = seen.get(name);
  if (was && !(KNOWN.has(name) && was.file === file)) bad.push(`${name}: ${was.kind} in ${was.file}, and ${kind} in ${file}`);
  seen.set(name, { file, kind });
};
let all = "";
for (const f of files) {
  const src = readFileSync("src/" + f, "utf8"); all += src + "\n";
  try { new vm.Script(src, { filename: f }); } catch (e) { bad.push(`${f} doesn't parse: ${e.message}`); }
  for (const m of src.matchAll(/^(?:async\s+)?function\s*\*?\s*([A-Za-z_$][\w$]*)/gm)) note(m[1], f, "function");
  for (const m of src.matchAll(/^(?:const|let|var|class)\s+([^=;\n]+?)\s*(?:=|;|$|\{)/gm)) {
    const lhs = m[1].trim();
    const names = /^[{[]/.test(lhs) ? lhs.replace(/[{}[\]]/g, "").split(",").map(x => x.split(":").pop().trim()).filter(Boolean) : lhs.split(",").map(x => x.trim().split(/\s|=/)[0]);
    names.forEach(n => /^[A-Za-z_$][\w$]*$/.test(n) && note(n, f, "const"));
  }
  // const a = 1, b = 2 on one line: the names after the first
  for (const m of src.matchAll(/^(?:const|let|var)\s+[^\n]*$/gm)) for (const n of m[0].matchAll(/,\s*([A-Za-z_$][\w$]*)\s*=(?!=|>)/g)) { /* best effort: nested commas give false names, so only report clashes with functions */ const was = seen.get(n[1]); if (was && was.kind === "function" && was.file !== f) bad.push(`${n[1]}: function in ${was.file}, and const in ${f}`); }
}
try { new vm.Script('"use strict";\n' + all, { filename: "the whole script" }); } catch (e) { bad.push("The glued script doesn't parse: " + e.message); }
// Names the logic, data and sync modules hand over as globals (the build declares them as consts).
const exp = new Set();
for (const d of ["logic", "data", "sync"]) for (const f of readdirSync("src/" + d)) for (const m of readFileSync(`src/${d}/${f}`, "utf8").matchAll(/^export\s+(?:async\s+)?(?:const|let|function\*?|class)\s+([A-Za-z_$][\w$]*)/gm)) exp.add(m[1]);
for (const [n, at] of seen) if (exp.has(n) && n !== "D" && n !== "SYNC") bad.push(`${n}: a global from src/logic, src/data or src/sync, declared again in ${at.file}`);
if (bad.length) { console.error("Names defined twice:\n  " + [...new Set(bad)].join("\n  ")); process.exit(1); }
console.log(`names: ${seen.size} top-level names in ${files.length} parts, none defined twice`);
