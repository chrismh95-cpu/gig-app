// Everything the main script (still one classic script in index.html) uses as a global.
// The build bundles this file, puts it ahead of the main script and declares each export as a global.
export * from "./logic/index.ts";
export * from "./data/index.ts";
export * from "./sync/index.js";
