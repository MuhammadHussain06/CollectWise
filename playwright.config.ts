import { defineConfig, devices } from "@playwright/test";

const PORT = 3100;

export const DASHBOARD_PASSWORD = "e2e-dashboard-password";
export const COLLECTOR_PIN = "246810";

export default defineConfig({
  testDir: "e2e",
  // Tests share one database, so they run in order.
  fullyParallel: false,
  workers: 1,
  forbidOnly: !!process.env.CI,
  retries: 0,
  reporter: process.env.CI ? [["github"], ["html", { open: "never" }]] : "list",
  use: {
    baseURL: `http://localhost:${PORT}`,
    trace: "retain-on-failure",
  },
  projects: [{ name: "chromium", use: { ...devices["Desktop Chrome"], channel: process.env.PW_CHANNEL } }],
  webServer: {
    command: `npm run start -- -p ${PORT}`,
    url: `http://localhost:${PORT}`,
    reuseExistingServer: !process.env.CI,
    env: {
      SUPABASE_URL: process.env.SUPABASE_URL ?? "http://127.0.0.1:54321",
      SUPABASE_SERVICE_ROLE_KEY: process.env.SUPABASE_SERVICE_ROLE_KEY ?? "",
      DASHBOARD_PASSWORD,
      COLLECTOR_PIN,
      TEXTBEE_WEBHOOK_SECRET: "e2e-webhook-secret-20chars",
      CRON_SECRET: "e2e-cron-secret",
    },
  },
});
