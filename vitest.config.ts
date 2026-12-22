import { defineConfig } from "vitest/config";
// `npm test`: the rules (fast, no browser). The gesture tests have their own config (vitest.touch.config.ts).
export default defineConfig({ test: { include: ["tests/*.test.ts"] } });
