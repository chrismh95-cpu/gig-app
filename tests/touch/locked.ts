// A locked copy of the app being tested, made inside dist/ (never public/): the same two files a published preview has.
import { cpSync, mkdirSync, readFileSync, rmSync } from "node:fs";
const V = "v" + /VERSION = "([\d.]+)"/.exec(readFileSync("src/app/base.js", "utf8"))![1];
export const LOCKED = { v: V, path: `preview/${V}/`, make() { mkdirSync(`dist/preview/${V}`, { recursive: true }); ["index.html", "sw.js"].forEach(f => cpSync("dist/" + f, `dist/preview/${V}/${f}`)); }, drop() { rmSync(`dist/preview/${V}`, { recursive: true, force: true }); } };
