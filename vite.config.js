import { defineConfig, build } from "vite";
import { readFileSync } from "node:fs";
import { viteSingleFile } from "vite-plugin-singlefile";

// src/logic, src/data and src/sync are written as modules (so they can be tested), but the main script is still one classic
// script that expects everything to be a global. Until the screens move out too, the build bundles the
// parts into one block, puts it ahead of the main script and hands every export over as a global.
function partsAsGlobals() {
  return {
    name: "parts-as-globals",
    async transformIndexHtml() {
      const out = await build({
        configFile: false, logLevel: "silent",
        build: { write: false, minify: false, lib: { entry: "src/globals.js", formats: ["iife"], name: "GigParts" } },
      });
      const chunk = [out].flat()[0].output[0];
      const names = chunk.exports.filter(n => n !== "D" && n !== "SYNC");
      const code = chunk.code +
        `\nObject.defineProperty(globalThis, "D", { get: GigParts.getData, set: GigParts.setData, configurable: true });` +
        `\nObject.defineProperty(globalThis, "SYNC", { get: GigParts.getSync, set: GigParts.setSync, configurable: true });` +
        `\nconst { ${names.join(", ")} } = GigParts;\n`;
      if (code.includes("</script")) throw new Error("parts bundle contains </script");
      return [{ tag: "script", children: code, injectTo: "head" }];
    },
  };
}

export default defineConfig({
  base: "./", // the app lives at /gig-app/, so every address stays relative
  // Everything in public/ (service worker, manifest, icons) is copied next to index.html unchanged.
  build: { outDir: "dist", emptyOutDir: true, cssMinify: false },
  // Phones still get one index.html: the build puts the styles back inside it.
  plugins: [partsAsGlobals(), viteSingleFile({ removeViteModuleLoader: true }), {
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
