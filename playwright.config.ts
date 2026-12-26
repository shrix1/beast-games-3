import { defineConfig, devices } from "@playwright/test";

// Runs against the built site and the real Worker. Build first: pnpm build
export default defineConfig({
  testDir: "tests/e2e",
  fullyParallel: true,
  workers: 5,
  timeout: 20_000,
  reporter: "list",
  use: { baseURL: "http://localhost:8790", channel: "chrome", trace: "retain-on-failure" },
  projects: [
    { name: "desktop", use: { ...devices["Desktop Chrome"], channel: "chrome", viewport: { width: 1440, height: 900 } } },
    { name: "phone", use: { ...devices["Pixel 7"], channel: "chrome" }, grepInvert: /@api/ },
  ],
  webServer: [
    { command: "rm -rf .data/test && PORT=8790 FAKE_PORT=8791 KEEP=.data/test scripts/serve.sh --fake", url: "http://localhost:8790/robots.txt", timeout: 40_000 },
    // the same with the bot check switched on
    { command: "rm -rf .data/check && CHECK=1 PORT=8792 FAKE_PORT=8793 KEEP=.data/check scripts/serve.sh --fake", url: "http://localhost:8792/robots.txt", timeout: 40_000 },
  ],
});
