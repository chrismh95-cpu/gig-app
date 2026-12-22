import { defineConfig } from "vite";
import { readFileSync } from "node:fs";
import { viteSingleFile } from "vite-plugin-singlefile";

export default defineConfig({
  base: "./", // the app lives at /gig-app/, so every address stays relative
  // Everything in public/ (service worker, manifest, icons) is copied next to index.html unchanged.
  build: { outDir: "dist", emptyOutDir: true, cssMinify: false },
  // Phones still get one index.html: the build puts the styles back inside it.
  plugins: [viteSingleFile({ removeViteModuleLoader: true }), {
    // The version number lives in two places. Stop the build if they disagree,
    // or phones would keep the old copy.
    name: "check-version",
    buildStart() {
      const app = /VERSION = "([\d.]+)"/.exec(readFileSync("index.html", "utf8"))?.[1];
      const sw = /VERSION = "v([\d.]+)"/.exec(readFileSync("public/sw.js", "utf8"))?.[1];
      if (!app || app !== sw) throw new Error(`VERSION mismatch: index.html has ${app}, public/sw.js has ${sw}`);
    },
  }],
});
