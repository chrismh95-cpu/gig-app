import { defineConfig, build } from "vite";
import { readFileSync, readdirSync } from "node:fs";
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

// The screens and shared UI are plain script parts (src/app, src/ui, src/screens), not modules yet: they share
// globals and the HTML they draw calls functions by name (onclick="..."). The build glues them together, in the
// order listed in src/app/order.json, into the one script the page has always had. Order matters only for code
// that runs as the page loads (touch listeners: feel, then sheets, then swipe; start.js last).
function mainScript() {
  return {
    name: "main-script",
    transformIndexHtml() {
      const files = JSON.parse(readFileSync("src/app/order.json", "utf8"));
      // A part that isn't in the list would silently never load: stop the build instead.
      const onDisk = ["app", "ui", "screens"].flatMap(d => readdirSync("src/" + d, { recursive: true }).filter(f => String(f).endsWith(".js")).map(f => d + "/" + String(f).replaceAll("\\", "/")));
      const lost = onDisk.filter(f => !files.includes(f));
      if (lost.length) throw new Error("Not listed in src/app/order.json: " + lost.join(", "));
      // The effortless run: every .js under src/rivals loads on its own, in name order, just before the app starts.
      const rivals = readdirSync("src/rivals", { recursive: true }).map(f => "rivals/" + String(f).replaceAll("\\", "/")).filter(f => f.endsWith(".js")).sort();
      const last = files.pop(); files.push(...rivals, last);
      const code = '"use strict";\n' + files.map(f => readFileSync("src/" + f, "utf8").replace(/\n?$/, "\n")).join("");
      if (code.includes("</script")) throw new Error("main script contains </script");
      return [{ tag: "script", children: "\n" + code, injectTo: "body" }];
    },
  };
}

export default defineConfig({
  base: "./", // the app lives at /gig-app/, so every address stays relative
  // Everything in public/ (service worker, manifest, icons) is copied next to index.html unchanged.
  build: { outDir: "dist", emptyOutDir: true, cssMinify: false },
  // Phones still get one index.html: the build puts the styles back inside it.
  plugins: [partsAsGlobals(), mainScript(), viteSingleFile({ removeViteModuleLoader: true }), {
    // The version number lives in two places. Stop the build if they disagree,
    // or phones would keep the old copy.
    name: "check-version",
    buildStart() {
      const app = /VERSION = "([\d.]+)"/.exec(readFileSync("src/app/base.js", "utf8"))?.[1];
      const sw = /VERSION = "v([\d.]+)"/.exec(readFileSync("public/sw.js", "utf8"))?.[1];
      if (!app || app !== sw) throw new Error(`VERSION mismatch: src/app/base.js has ${app}, public/sw.js has ${sw}`);
    },
  }],
});
