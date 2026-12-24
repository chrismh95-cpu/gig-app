// npm run freeze: keeps today's version for good at …/gig-app/preview/v<version>/, as a link to send someone.
// The copy never changes: later versions of the app don't touch it. To take one away, delete its folder in public/preview.
import { cpSync, existsSync, readdirSync, readFileSync, writeFileSync } from "node:fs";
const v = "v" + /VERSION = "([\d.]+)"/.exec(readFileSync("src/app/base.js", "utf8"))[1], to = "public/preview/" + v;
if (existsSync(to) && !process.argv.includes("--redo")) throw new Error(`${to} is already there. A preview someone may have open shouldn't change (--redo if nobody has it yet).`);
for (const f of readdirSync("dist")) if (f !== "preview") cpSync("dist/" + f, `${to}/${f}`, { recursive: true });
// A preview's Home Screen icon says "Gig Preview", so it's never taken for the real app (which keeps real data and backs it up).
for (const [f, a, b] of [["index.html", 'apple-mobile-web-app-title" content="Gig App"', 'apple-mobile-web-app-title" content="Gig Preview"'], ["manifest.webmanifest", /"(name|short_name)": "Gig App"/g, '"$1": "Gig Preview"']]) {
  const p = `${to}/${f}`, s = readFileSync(p, "utf8"), n = s.replace(a, b); if (n === s) throw new Error(`${p}: the app's name wasn't where the freeze step looks for it`); writeFileSync(p, n);
}
// A copy for friends is the app and nothing else: no A · B · C bars, no Dev page (--dev keeps them, for trying versions out).
if (!process.argv.includes("--dev")) { const p = `${to}/index.html`; let s = readFileSync(p, "utf8");
  for (const [a, b] of [["const vBarsOn = () => !!PREVIEW &&", "const vBarsOn = () => false &&"], ["const DV_ON = !!PREVIEW &&", "const DV_ON = false &&"],
    [`<p class="hint" style="margin:14px 4px">There's a made-up calendar to play with too, but only for the made-up people (More, Dev page, Try it as). It never mixes with your own gigs.</p>`, ""]]) { if (s.split(a).length !== 2) throw new Error(`${p}: "${a}" wasn't where the freeze step looks for it`); s = s.replace(a, () => b); } writeFileSync(p, s); }
console.log(`Frozen: https://chrismh95-cpu.github.io/gig-app/preview/${v}/`);
