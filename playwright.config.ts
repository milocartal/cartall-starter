import { defineConfig, devices } from "@playwright/test";

const port = Number(process.env.PLAYWRIGHT_PORT ?? 3000);
const baseURL = `http://localhost:${port}`;
const useProductionBuild = process.env.PLAYWRIGHT_USE_BUILD === "true";

export default defineConfig({
  testDir: "./tests/e2e",
  fullyParallel: true,
  retries: process.env.CI ? 2 : 0,
  reporter: process.env.CI ? "github" : "list",
  use: {
    baseURL,
    trace: "on-first-retry"
  },
  projects: [{ name: "chromium", use: { ...devices["Desktop Chrome"] } }],
  webServer: {
    command: useProductionBuild
      ? `pnpm start --port ${port}`
      : `pnpm dev --port ${port}`,
    url: `${baseURL}/api/health`,
    env: {
      ...process.env,
      // The spawned test server only trusts its loopback proxy. Journeys can
      // use distinct documentation-only client IPs without relaxing runtime
      // rate limits outside the test process.
      AUTH_TRUSTED_PROXY_IPS:
        process.env.AUTH_TRUSTED_PROXY_IPS ?? "127.0.0.1,::1"
    },
    reuseExistingServer: !process.env.CI,
    timeout: 120_000
  }
});
