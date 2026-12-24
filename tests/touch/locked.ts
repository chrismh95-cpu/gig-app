// A locked copy of the build, made at test time inside dist/ (never in public/), the way `npm run freeze` makes one.
// demo = also give Home, Gigs list and Adding a gig a few made-up versions, whatever this build really has, so the A · B bars and
// the Dev page's groups can be tested. Its folder gets a number of its own (.9, or .8 without the made-up versions, and this run's number), so a real locked copy is never written over, and tests
// running side by side never delete each other's (they did until v0.61: a page came back empty and looked like the app hanging).
import { cpSync, mkdirSync, readFileSync, rmSync, writeFileSync } from "node:fs";
const V = /VERSION = "([\d.]+)"/.exec(readFileSync("src/app/base.js", "utf8"))![1];
const DEMO = `
Object.keys(VAREAS).forEach(a => { VLINEUP[a] = ["0"]; });
{ const same = k => { const f = VIEWS[k]; return () => f(); };
piece("x", "home", { label: "Tonight first", note: "Opens on tonight's gig; everything else sits under it.", views: { home: same("home") } });
piece("y", "home", { label: "One question", note: "Asks what you came for.", views: { home: same("home") } });
piece("x", "gigs", { label: "One long list", note: "Every gig in one list.", views: { gigs: same("gigs") } });
piece("x", "add", { label: "Paste the text", note: "Paste what they sent you." }); piece("y", "add", { label: "One box", note: "Type it as a sentence." });
Object.assign(VLINEUP, { home: ["x", "y", "0"], gigs: ["0", "x"], add: ["x", "y", "0"] }); }
`;
const made = new Set<string>(), RUN = `${process.pid}${Math.floor(Math.random() * 1000)}`;   // digits only: PREVIEW reads the number out of the address
// Call it when the tests are done: what was made here must never be published with the rest of dist/.
export function dropCopies() { made.forEach(f => rmSync(f, { recursive: true, force: true })); made.clear(); }
process.on("exit", dropCopies);
export function lockedCopy(demo = false) {
  const v = "v" + V + (demo ? ".9" : ".8") + RUN, to = "dist/preview/" + v;
  made.add(to); mkdirSync(to, { recursive: true }); cpSync("dist/sw.js", to + "/sw.js");
  let h = readFileSync("dist/index.html", "utf8");
  if (demo) { const at = "// Starts the app: one-time fixes"; if (!h.includes(at)) throw new Error("start.js no longer begins the way locked.ts expects"); h = h.replace(at, () => DEMO + at); }
  writeFileSync(to + "/index.html", h); return v;
}
// The plain one for the made-up calendar, jobs and mix tests. Never the frozen copy in public/preview: since v0.61 that's the friends' one, with no Dev page.
export const LOCKED = { v: `v${V}.8${RUN}`, path: `preview/v${V}.8${RUN}/`, make() { lockedCopy(); }, drop: dropCopies };
