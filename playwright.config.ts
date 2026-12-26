import { defineConfig } from "@playwright/test";
export default defineConfig({
  testDir: "./tests", testMatch: "*.spec.ts", fullyParallel: true, workers: 4, retries: 0, timeout: 75_000, expect: { timeout: 30_000 },
  outputDir: "/tmp/proofready-pw", reporter: [["list"], ["json", { outputFile: "/tmp/proofready-claims.json" }]],
  use: { baseURL: process.env.BASE_URL ?? "http://localhost:3000", browserName: "chromium" },
});
