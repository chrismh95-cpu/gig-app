import { defineConfig } from "vite";
import { copyFileSync, readFileSync } from "node:fs";

// Files that must sit next to index.html on the live site, unchanged.
// (They stay at the top of the repo for now; later they move to public/.)
const STATIC = ["sw.js", "manifest.webmanifest", "apple-touch-icon.png", "icon-192.png", "icon-512.png", ".nojekyll"];

export default defineConfig({
  base: "./", // the app lives at /gig-app/, so every address stays relative
  publicDir: false,
  build: { outDir: "dist", emptyOutDir: true, cssMinify: false },
  plugins: [{
    // The version number lives in two places. Stop the build if they disagree,
    // or phones would keep the old copy.
    name: "check-version",
    buildStart() {
      const app = /VERSION = "([\d.]+)"/.exec(readFileSync("index.html", "utf8"))?.[1];
      const sw = /VERSION = "v([\d.]+)"/.exec(readFileSync("sw.js", "utf8"))?.[1];
      if (!app || app !== sw) throw new Error(`VERSION mismatch: index.html has ${app}, sw.js has ${sw}`);
    },
  }, {
    name: "copy-static",
    closeBundle() { for (const f of STATIC) copyFileSync(f, "dist/" + f); },
  }],
});
