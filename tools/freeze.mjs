// npm run freeze: keeps today's version for good at …/gig-app/preview/v<version>/, as a link to send someone.
// The copy never changes: later versions of the app don't touch it. To take one away, delete its folder in public/preview.
import { cpSync, existsSync, readdirSync, readFileSync } from "node:fs";
const v = "v" + /VERSION = "([\d.]+)"/.exec(readFileSync("src/app/base.js", "utf8"))[1], to = "public/preview/" + v;
if (existsSync(to) && !process.argv.includes("--redo")) throw new Error(`${to} is already there. A preview someone may have open shouldn't change (--redo if nobody has it yet).`);
for (const f of readdirSync("dist")) if (f !== "preview") cpSync("dist/" + f, `${to}/${f}`, { recursive: true });
console.log(`Frozen: https://chrismh95-cpu.github.io/gig-app/preview/${v}/`);
