import { defineConfig } from "vitest/config";
// `npm test`: the rules (fast, no browser). The gesture tests have their own config (vitest.touch.config.ts).
// The server's own packages aren't installed for these, so its AI library is swapped for a small stand-in.
export default defineConfig({ resolve: { alias: { "@anthropic-ai/sdk": new URL("./tests/fake-ai.ts", import.meta.url).pathname } }, test: { include: ["tests/*.test.ts"] } });
