import { defineConfig } from "vitest/config";
// `npm run test:touch`: real touch events against the built app (dist/) at iPhone size. Run `npm run build` first.
export default defineConfig({ test: { include: ["tests/touch/*.test.ts"], testTimeout: 60_000, hookTimeout: 60_000, fileParallelism: false,
  // GitHub's computers are slower and less even than a phone: one retry there, none here.
  retry: process.env.CI ? 1 : 0 } });
