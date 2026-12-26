import { defineConfig } from "@playwright/test";
// EDGE_IP pins the site to one address when the local DNS answer is unreachable. Hostname and TLS checks stay the same.
const pin = process.env.EDGE_IP ? [`--host-resolver-rules=MAP ${new URL(process.env.BASE_URL!).hostname} ${process.env.EDGE_IP}`] : [];
export default defineConfig({
  testDir: "./tests", testMatch: "*.spec.ts", fullyParallel: true, workers: 4, retries: 0, timeout: 75_000, expect: { timeout: 30_000 },
  outputDir: "/tmp/proofready-pw", reporter: [["list"], ["json", { outputFile: "/tmp/proofready-claims.json" }]],
  use: { baseURL: process.env.BASE_URL ?? "http://localhost:3000", browserName: "chromium", launchOptions: { args: pin } },
});
