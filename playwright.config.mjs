import { defineConfig } from "@playwright/test";

const baseURL = "http://127.0.0.1:4317";

export default defineConfig({
  testDir: "./tests/browser",
  outputDir: ".next/browser-test-results",
  workers: 1,
  timeout: 60_000,
  use: {
    baseURL,
    viewport: { width: 1600, height: 1000 },
    channel: process.env.PLAYWRIGHT_CHROMIUM_CHANNEL || undefined,
  },
  webServer: {
    command: "node tests/browser/server.mjs",
    url: `${baseURL}/login`,
    timeout: 60_000,
    reuseExistingServer: false,
  },
});
